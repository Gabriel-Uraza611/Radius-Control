# Radius Control Tuluá — Planeamiento de Base de Datos y Backend

> Documento de planeación técnica. Fuente de verdad del contrato: `frontend/src/types/index.ts`
> y los endpoints listados en `frontend/src/api/*.ts`. El backend se construye para cumplir ese contrato.

---

## 0. Requisitos que guían el diseño

| # | Requisito | Origen | Impacto en el diseño |
|---|---|---|---|
| R1 | **La alerta debe llegar al panel del operador en < 3 s** desde que el ciudadano pulsa "Enviar". | Requisito principal | La alerta se crea **sin archivos**; los adjuntos suben después y en paralelo. Nada lento (geocodificación, archivos, notificaciones externas) va en el camino crítico. |
| R2 | El ciudadano **se autentica**: nombre completo, cédula, correo, teléfono y contraseña. | Equipo | Tabla `users` con datos de identificación; registro + login con JWT. |
| R3 | **Un solo rol de operador** (sala de monitoreo C4) que gestiona todo. | Equipo | Dos roles en total: `CITIZEN` y `OPERATOR`. Sin permisos por cuadrante. |
| R4 | Adjuntos limitados: **máx. 2 fotos, 1 video < 1 min y 1 audio < 1 min**. | Equipo | Validación en frontend y backend; compresión de fotos en el cliente. |
| R5 | **Agrupación de reportes del mismo hecho:** reportes del **mismo tipo** en la **misma cuadra** (≤ 100 m) y en una ventana de 20 min se tratan como un solo **incidente**. Cada reporte conserva **su propio radicado**. | Equipo | Tabla `incidents`; cada alerta apunta a un incidente. El estado vive en el incidente y se propaga a todos sus radicados (si uno se atiende, se atienden todos y se notifica a cada ciudadano). Tipos distintos en la misma cuadra son incidentes distintos. |
| R6 | Despliegue con `docker compose up`. | Guía MVP | Servicios `db`, `backend`, `frontend`, `mailpit` + volumen para archivos. |
| R7 | **Estados solo hacia adelante:** `RECIBIDA → EN_REVISION → ATENDIDA`. No se devuelve ni se salta un estado. | Equipo | Validación en el servicio de estados; en el panel solo se habilita el siguiente estado. |
| R8 | **Verificación del correo** del ciudadano antes de poder reportar. | Equipo | Código de 6 dígitos enviado por correo; tabla `email_verifications`. |
| R9 | **Solo servicios externos gratuitos.** | Equipo | Mapas: teselas de OpenStreetMap. Direcciones: Nominatim. Correo: Mailpit (desarrollo) y SMTP gratuito de Gmail o Brevo (demostración). |

### Stack (se mantiene el actual)

| Capa | Decisión |
|---|---|
| Backend | Kotlin 2.x · Java 21 · Spring Boot 3.3 · Maven · **monolito modular** |
| Base de datos | PostgreSQL 16 + **PostGIS** · migraciones con **Flyway** |
| Seguridad | Spring Security + JWT (BCrypt para contraseñas) |
| Tiempo real | Spring WebSocket + STOMP (broker simple en memoria) |
| Archivos | Disco local en un volumen Docker, detrás de una interfaz `FileStorage` (se puede cambiar a MinIO/S3 sin tocar el resto) |
| Pruebas | JUnit 5 + Testcontainers (PostGIS real) |

---

## 1. Estrategia para cumplir los 3 segundos (R1)

### 1.1 Flujo de envío en dos fases

```
Ciudadano                         Backend                               Operador (panel)
   │  POST /api/alerts (JSON ~1 KB) │                                         │
   │──────────────────────────────▶│ 1. Validar + JWT                        │
   │                               │ 2. INSERT alerta (radicado RC-xxx)      │
   │                               │ 3. Cuadrante con ST_Contains (PostGIS)  │
   │                               │ 4. COMMIT                               │
   │                               │ 5. STOMP /topic/alerts  ───────────────▶│  ¡Alerta visible!
   │◀──────────── 201 Alert ───────│                                         │  (objetivo < 1 s)
   │  Pantalla de confirmación      │                                         │
   │                                │                                         │
   │  POST /api/alerts/{id}/attachments (1 archivo por petición, en paralelo) │
   │──────────────────────────────▶│ guardar archivo → ALERT_UPDATED ───────▶│  aparecen evidencias
```

- **Fase 1 (crítica):** solo JSON. El backend hace un `INSERT` y una consulta espacial indexada y emite el evento **después del commit** (`@TransactionalEventListener(phase = AFTER_COMMIT)`). Presupuesto: < 300 ms en el servidor.
- **Fase 2 (no crítica):** cada archivo se sube por separado. Si falla una subida, la alerta ya existe; el ciudadano puede reintentar.

### 1.2 Lo que **no** va en el camino crítico

| Tarea | Dónde ocurre |
|---|---|
| Geocodificación inversa (dirección) | En el **paso 2** del formulario (`GET /api/geo/reverse`); el cliente envía la dirección ya resuelta. |
| Subida de adjuntos | Fase 2, en paralelo. |
| Notificar a Celsia / Bomberos | Acción manual del operador. |
| Estadísticas del panel | El panel las recarga al recibir el evento (consulta agregada indexada). |

### 1.3 Límites de adjuntos (R4)

| Tipo | Cantidad máx. | Duración | Tamaño máx. (servidor) | Tratamiento en el cliente |
|---|---|---|---|---|
| Foto (`image/jpeg`, `png`, `webp`, `heic`) | **2** | — | 2 MB (ya comprimida) | Redimensionar a 1600 px y recomprimir a JPEG 0.8 (≈ 300–600 KB) con `<canvas>` |
| Video (`video/mp4`, `webm`, `quicktime`) | **1** | **≤ 60 s** | 30 MB | Validar la duración antes de subir |
| Audio (`audio/mpeg`, `mp4`, `webm`, `ogg`, `wav`) | **1** | **≤ 60 s** | 5 MB | Validar la duración antes de subir |

- El backend valida **tipo real** (magic bytes con Apache Tika), tamaño y cantidad por alerta. No confía en la extensión.
- `spring.servlet.multipart.max-file-size=30MB`, `max-request-size=31MB`.

### 1.4 Cómo se mide (evidencia para la materia)

- El cliente envía `clientSentAt` (ISO) en `POST /api/alerts`; el panel registra cuándo recibe el evento STOMP.
- Métrica **tiempo de notificación** = `recibido_en_panel − clientSentAt`. Se guarda en `alerts.client_sent_at` y se expone en un log/endpoint de métricas.
- Prueba automatizada: test de integración que crea una alerta y verifica que el suscriptor STOMP la recibe en < 1 s; prueba de carga con **k6** (p. ej. 50 alertas/min) verificando p95 < 3 s.

---

## 2. Modelo de base de datos

### 2.1 Diagrama entidad-relación

```mermaid
erDiagram
    users ||--o{ alerts : "crea (citizen)"
    users ||--o{ email_verifications : "verifica correo"
    incidents ||--|{ alerts : "agrupa reportes"
    alerts ||--o{ attachments : "tiene"
    incidents ||--o{ incident_status_history : "cambia de estado"
    incidents ||--o{ dispatches : "se despacha"
    incidents ||--o{ entity_notifications : "notifica"
    incidents ||--o{ log_entries : "bitácora"
    quadrants ||--o{ incidents : "jurisdicción"
    users ||--o{ incident_status_history : "operador"
    users ||--o{ dispatches : "operador"
    users ||--o{ log_entries : "operador"

    users {
        uuid id PK
        varchar role "CITIZEN | OPERATOR"
        varchar full_name
        varchar document_number UK "cédula"
        varchar email UK
        varchar phone
        varchar password_hash
        boolean active
        timestamptz email_verified_at
        timestamptz data_consent_at "Ley 1581/2012"
        timestamptz created_at
        timestamptz last_login_at
    }
    email_verifications {
        bigint id PK
        uuid user_id FK
        varchar purpose "VERIFY_EMAIL | RESET_PASSWORD"
        varchar code_hash
        int attempts
        timestamptz expires_at
        timestamptz consumed_at
        timestamptz created_at
    }
    incidents {
        bigint id PK
        varchar type
        varchar urgency "la más alta de sus reportes"
        varchar status "fuente de verdad del estado"
        geography center "Point 4326"
        varchar quadrant_id FK
        int report_count
        bigint primary_alert_id "primer radicado"
        timestamptz first_reported_at
        timestamptz last_reported_at
        timestamptz attended_at
    }
    quadrants {
        varchar id PK "C1..C5"
        int number
        varchar name
        varchar zone
        varchar station
        geometry area "MultiPolygon 4326"
        int eta_min_minutes
        int eta_max_minutes
    }
    alerts {
        bigint id PK
        varchar radicado UK "RC-105"
        uuid citizen_id FK
        bigint incident_id FK
        varchar type
        varchar urgency
        varchar status "copia del estado del incidente"
        varchar title
        varchar description "max 200"
        geography location "Point 4326"
        varchar address
        varchar neighborhood
        varchar reference
        varchar location_source "GPS | MAPA"
        numeric accuracy_m
        varchar quadrant_id FK
        int eta_min
        int eta_max
        varchar assignment
        timestamptz client_sent_at
        timestamptz created_at
        timestamptz updated_at
    }
    attachments {
        uuid id PK
        bigint alert_id FK
        varchar kind "IMAGEN | VIDEO | AUDIO"
        varchar original_name
        varchar content_type
        bigint size_bytes
        numeric duration_sec
        varchar storage_key
        timestamptz created_at
    }
    incident_status_history {
        bigint id PK
        bigint incident_id FK
        varchar from_status
        varchar to_status
        uuid operator_id FK
        timestamptz changed_at
    }
    dispatches {
        bigint id PK
        bigint incident_id FK
        varchar quadrant_id FK
        uuid operator_id FK
        timestamptz dispatched_at
        varchar note
    }
    entity_notifications {
        bigint id PK
        bigint incident_id FK
        varchar entity "CELSIA | BOMBEROS"
        uuid operator_id FK
        timestamptz created_at
    }
    log_entries {
        bigint id PK
        bigint incident_id FK
        uuid operator_id FK
        text note
        timestamptz created_at
    }
    geocode_cache {
        varchar cell_key PK "lat/lng redondeado"
        varchar address
        varchar landmark
        varchar neighborhood
        timestamptz cached_at
    }
```

### 2.2 Decisiones clave del modelo

| Decisión | Por qué |
|---|---|
| `alerts.id BIGINT` interno + `radicado` visible (`'RC-' || nextval('alert_radicado_seq')`) | El número de radicado es corto y legible para el ciudadano, sin exponer ids internos. |
| `location geography(Point, 4326)` con índice **GIST** | Distancias en metros exactas (`ST_DWithin`) para la agrupación de reportes por cuadra y el mapa de calor. |
| `quadrants.area geometry(MultiPolygon, 4326)` | El cuadrante se calcula con `ST_Contains(area, punto)`; si cae fuera, se usa el más cercano. |
| Estados y tipos como `VARCHAR` + `CHECK` | Es más simple de migrar que los `ENUM` de Postgres y se mapea directo a los `enum` de Kotlin. |
| `incidents` separado de `alerts` (R5) | Cada reporte (`alerts`) conserva su radicado y su ciudadano; el **incidente** agrupa los reportes del mismo hecho y es la **fuente de verdad del estado**. Despachos, notificaciones y bitácora cuelgan del incidente, así una sola acción del operador cubre a todos los reportantes. |
| `alerts.status` como copia | Se actualiza en la misma transacción que el incidente; así el ciudadano consulta su radicado sin `JOIN` y el historial queda simple. |
| `incident_status_history` | Auditoría de quién cambió qué y cuándo, y base para los indicadores (tiempo de atención). |
| `email_verifications` | Guarda solo el **hash** del código de 6 dígitos, con expiración e intentos. Sirve también para recuperar la contraseña. |
| Sin tablas de roles/permisos | R3: con una columna `role` basta. |
| `geocode_cache` | Evita llamar a Nominatim repetidamente por el mismo sector (celda de ~11 m). |

### 2.3 Fuera del alcance: unidades en campo

Por decisión del equipo **no** se modelan patrullas ni ambulancias. Efectos:

- Se eliminan `field_units` y la relación `dispatches → field_units`. `dispatches` queda como registro de que el operador despachó: `(id, incident_id, quadrant_id, operator_id, note, dispatched_at)`.
- `GET /api/dispatch/map` devuelve `units: []`; el mapa del panel muestra alertas y calor.
- Indicadores: "En ruta / atendidas" = incidentes `EN_REVISION` + `ATENDIDA` del turno; "Unidades en servicio" se oculta.
- `PATCH /api/units/{id}` no se implementa.

### 2.4 Índices

```sql
CREATE INDEX idx_alerts_location   ON alerts USING GIST (location);
CREATE INDEX idx_alerts_status_created ON alerts (status, created_at DESC);
CREATE INDEX idx_alerts_quadrant_created ON alerts (quadrant_id, created_at DESC);
CREATE INDEX idx_alerts_citizen    ON alerts (citizen_id, created_at DESC);
CREATE INDEX idx_alerts_incident   ON alerts (incident_id);
CREATE INDEX idx_incidents_center  ON incidents USING GIST (center);
CREATE INDEX idx_incidents_open    ON incidents (type, last_reported_at) WHERE status <> 'ATENDIDA';
CREATE INDEX idx_incidents_status  ON incidents (status, last_reported_at DESC);
CREATE INDEX idx_quadrants_area    ON quadrants USING GIST (area);
CREATE INDEX idx_attachments_alert ON attachments (alert_id);
```

### 2.5 Migraciones Flyway (se reemplaza el esquema del MVP anterior)

| Archivo | Contenido |
|---|---|
| `V1__extensions.sql` | `postgis`, `pgcrypto` |
| `V2__users.sql` | `users` + `CHECK (role IN ('CITIZEN','OPERATOR'))`, unicidad de cédula y correo |
| `V3__quadrants.sql` | `quadrants` + **seed** de los 5 cuadrantes de Tuluá con sus polígonos |
| `V4__alerts.sql` | secuencia de radicado, `incidents`, `alerts`, `attachments`, `incident_status_history` |
| `V5__dispatch.sql` | `dispatches`, `entity_notifications`, `log_entries` |
| `V6__geocode_cache_and_verifications.sql` | `geocode_cache`, `email_verifications` |
| _(sin V7)_ | El operador inicial lo crea `OperatorSeeder` al arrancar, con `OPERATOR_EMAIL` / `OPERATOR_PASSWORD` del `.env`. Así la contraseña nunca queda en una migración. |

> Los polígonos de los cuadrantes se dibujan una vez (geojson.io sobre el mapa de Tuluá) y se cargan como GeoJSON en `V3`.

---

## 3. Autenticación y seguridad

### 3.1 Registro del ciudadano

`POST /api/auth/register`

```json
{
  "fullName": "Laura Gómez Ríos",
  "documentNumber": "1116234567",
  "email": "laura@correo.com",
  "phone": "3001234567",
  "password": "********",
  "acceptsDataPolicy": true
}
```

| Campo | Validación |
|---|---|
| `fullName` | 3–120 caracteres |
| `documentNumber` | Solo dígitos, 6–10, **único** |
| `email` | Formato válido, **único**, guardado en minúsculas |
| `phone` | Celular colombiano: 10 dígitos que empiezan por 3 |
| `password` | Mín. 8 caracteres, con letras y números → BCrypt |
| `acceptsDataPolicy` | Obligatorio `true` (Ley 1581 de 2012, tratamiento de datos) → `data_consent_at` |

### 3.2 Login (ciudadano y operador)

`POST /api/auth/login` → `{ "identifier": "correo o cédula", "password": "..." }` → `{ token, user }`

- El JWT lleva `sub` (id), `role` y `exp`. Duración sugerida: 12 h (cubre un turno del operador).
- Los operadores **no se registran**: se crean por migración o por un comando de administración.
- Límite de intentos de login (p. ej. 5 por minuto por IP) para evitar fuerza bruta.

### 3.3 Verificación del correo (R8) y recuperación de contraseña

```
Registro ──▶ usuario creado (email_verified_at = null) ──▶ correo con código de 6 dígitos
   └─▶ POST /api/auth/verify-email { email, code } ──▶ email_verified_at = now() ──▶ { token, user }
```

| Regla | Valor |
|---|---|
| Código | 6 dígitos aleatorios (`SecureRandom`); se guarda solo su hash |
| Vigencia | 15 minutos |
| Intentos | Máximo 5 por código; luego hay que pedir uno nuevo |
| Reenvío | `POST /api/auth/resend-code`, con espera de 60 s y máximo 5 por hora |
| Sin verificar | Puede iniciar sesión, pero `POST /api/alerts` responde `403 EMAIL_NOT_VERIFIED` y el frontend lo lleva a la pantalla de verificación |
| Envío del correo | Asíncrono (`@Async`): no retrasa la respuesta del registro |
| Recuperar contraseña | `POST /api/auth/forgot-password { email }` → código por correo → `POST /api/auth/reset-password { email, code, newPassword }`. Misma tabla con `purpose = RESET_PASSWORD`. Siempre responde 200 para no revelar si el correo existe. |

**Proveedor de correo (gratuito, R9):**

| Entorno | Servicio | Costo |
|---|---|---|
| Desarrollo | **Mailpit** (contenedor en `docker-compose`, bandeja web en `localhost:8025`) | Gratis; los correos no salen a internet |
| Demostración | **SMTP de Gmail** con contraseña de aplicación (≈ 500 correos/día) o **Brevo** plan gratuito (300/día) | Gratis |

Solo cambian variables de entorno (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`); el código es el mismo.

### 3.4 Autorización por ruta

| Ruta | Rol |
|---|---|
| `/api/auth/register`, `/login`, `/verify-email`, `/resend-code`, `/forgot-password`, `/reset-password` | Público |
| `/api/alerts` (POST), `/api/alerts/mine`, `/api/alerts/{id}/attachments` (POST), `/api/geo/reverse` | `CITIZEN` |
| `/api/alerts/{id}` (GET) | `CITIZEN` dueño o reportante de esa alerta, o `OPERATOR` |
| `/api/dispatch/**`, `/api/quadrants`, `/api/alerts/{id}/status|dispatch|notify|log|unlink` | `OPERATOR` |
| WebSocket `/topic/alerts` | `OPERATOR` (validado en `StompAuthInterceptor` al suscribirse) |
| WebSocket `/user/queue/alerts` | El ciudadano dueño (recibe los cambios de estado de su alerta) |

### 3.5 Acceso a los archivos

- Los adjuntos **no** son públicos. En `Alert.attachments[].url` el backend devuelve una **URL firmada de corta duración** (`/api/files/{id}?exp=…&sig=HMAC`), válida 10 min.
- Así las etiquetas `<img>`, `<video>` y `<audio>` del panel funcionan sin cabecera `Authorization` y el enlace caduca solo.

---

## 4. Contrato de la API

> Todos los cuerpos son JSON salvo los adjuntos. Los nombres coinciden con `frontend/src/types/index.ts`.

### 4.1 Autenticación

| Método | Ruta | Cuerpo → Respuesta |
|---|---|---|
| POST | `/api/auth/register` | `RegisterRequest` → `201 { token, user }` |
| POST | `/api/auth/login` | `{ identifier, password }` → `{ token, user }` (`user.emailVerified`) |
| POST | `/api/auth/verify-email` | `{ email, code }` → `{ token, user }` |
| POST | `/api/auth/resend-code` | `{ email }` → `204` |
| POST | `/api/auth/forgot-password` | `{ email }` → `200` |
| POST | `/api/auth/reset-password` | `{ email, code, newPassword }` → `204` |
| GET | `/api/auth/me` | → `User` |

### 4.2 Ciudadano

| Método | Ruta | Cuerpo → Respuesta | Notas |
|---|---|---|---|
| GET | `/api/geo/reverse?lat=&lng=` | → `ReverseGeocodeResult` | Cuadrante con PostGIS; dirección con Nominatim + caché. Si Nominatim falla, se devuelven las coordenadas. |
| POST | `/api/alerts` | `CreateAlertRequest` (+ `clientSentAt`) → `201 Alert` | **Solo JSON.** Emite `ALERT_CREATED`. |
| POST | `/api/alerts/{id}/attachments` | `multipart` (`file`, `durationSec?`) → `201 AttachmentMeta` | Un archivo por petición. Emite `ALERT_UPDATED`. |
| GET | `/api/alerts/{id}` | → `Alert` | Pantalla de confirmación. |
| GET | `/api/alerts/mine` | → `Alert[]` | Para la pestaña Historial. |

### 4.3 Operador

| Método | Ruta | Cuerpo → Respuesta |
|---|---|---|
| GET | `/api/quadrants` | → `Quadrant[]` |
| GET | `/api/dispatch/stats?quadrant=&window=` | → `DispatchStats` |
| GET | `/api/dispatch/queue?quadrant=&window=` | → `Alert[]`: **un elemento por incidente** (su radicado principal) con `incidentId`, `reportCount` y `linkedAlerts`; no atendidos, más recientes primero |
| GET | `/api/dispatch/map?quadrant=&window=` | → `OperationalMapData` |
| PATCH | `/api/alerts/{id}/status` | `{ status }` → `Alert` |
| POST | `/api/alerts/{id}/dispatch` | `{ note? }` → `Alert` (registra el despacho del cuadrante; la unidad la gestiona el operador por fuera) |
| POST | `/api/alerts/{id}/notify` | `{ entity }` → `{ ok, message }` |
| POST | `/api/alerts/{id}/log` | `{ note }` → `{ ok, message }` |
| POST | `/api/alerts/{id}/unlink` | → `Alert` (separa un reporte mal agrupado y le crea su propio incidente) |
| GET | `/api/files/{id}?exp=&sig=` | → binario del archivo |

### 4.4 Tiempo real (STOMP sobre `/ws`)

| Destino | Quién | Mensaje |
|---|---|---|
| `/topic/alerts` | Operadores | `AlertEvent { type: 'ALERT_CREATED' \| 'ALERT_UPDATED', alert }` |
| `/user/queue/alerts` | Ciudadano dueño | El mismo `AlertEvent`, para que vea en vivo el cambio "Recibida → En revisión → Atendida" |

### 4.5 Reglas de negocio

| Regla | Detalle |
|---|---|
| Transiciones de estado (R7) | Solo hacia adelante y sin saltos: `RECIBIDA → EN_REVISION → ATENDIDA`. Cualquier otra transición responde `409 Conflict`. Cada cambio queda en `incident_status_history`. |
| Propagación del estado (R5) | Las acciones del operador llegan por el id de cualquier radicado, pero se aplican al **incidente**: en la misma transacción se actualizan todas sus alertas, y después del commit se emite `ALERT_UPDATED` al panel y a **cada ciudadano** reportante. |
| Despacho | Pasa el incidente a `EN_REVISION` si estaba `RECIBIDA`, y crea un registro en `dispatches`. |
| Atender | Al pasar a `ATENDIDA` se llena `attended_at` del incidente. |
| ETA | Rango configurado por cuadrante y urgencia (`ALTA` usa el rango base, `MEDIA` +50 %, `BAJA` +150 %). |
| Título | Por defecto es la etiqueta del tipo (p. ej. "Riesgo en vía"); el operador podrá editarlo después. |
| Agrupación en incidentes (R5) | Ver §4.6. |
| Ventanas de turno | `T1` 06–14, `T2` 14–22, `T3` 22–06, `24H`; se resuelven en zona `America/Bogota`. |
| Mapa de calor | Alertas de la ventana agrupadas con `ST_SnapToGrid` (~150 m) y peso por urgencia. |

---

### 4.6 Agrupación de reportes en incidentes (R5)

**Regla:** un reporte nuevo se une a un incidente existente solo si se cumplen **las tres** condiciones:

| Condición | Valor inicial (configurable en `application.yml`) |
|---|---|
| Mismo **tipo** de incidente | Robo con robo, accidente con accidente. Un robo y una emergencia médica en la misma cuadra son **dos incidentes**. |
| Misma **cuadra**: distancia al centro del incidente | **≤ 100 m** (`app.incident.radius-meters`) |
| Incidente **abierto** y reciente | Estado distinto de `ATENDIDA` y último reporte hace **≤ 20 min** (`app.incident.window-minutes`) |

**Algoritmo** (dentro de la misma transacción de `POST /api/alerts`; una consulta indexada, < 10 ms):

```sql
SELECT id FROM incidents
WHERE type = :type
  AND status <> 'ATENDIDA'
  AND last_reported_at >= now() - interval '20 minutes'
  AND ST_DWithin(center, :punto, 100)
ORDER BY ST_Distance(center, :punto)
LIMIT 1
FOR UPDATE;
```

- **Si hay coincidencia:** la alerta se crea con **su propio radicado**, se enlaza a ese incidente, se suma `report_count`, se actualiza `last_reported_at`, y si la urgencia nueva es mayor sube la del incidente. La alerta hereda el estado actual del incidente: si ya está "En revisión", el ciudadano lo ve de inmediato.
- **Si no hay:** se crea un incidente nuevo con `center` = ubicación del reporte. El centro **no se mueve** después, para que el área de la cuadra no se desplace.
- **Concurrencia:** dos reportes simultáneos del mismo hecho podrían crear dos incidentes. Se evita con `pg_advisory_xact_lock(hash(tipo, celda de ~100 m))` antes de la consulta.
- **Corrección manual:** si el operador ve que un reporte no corresponde (p. ej. dos robos distintos en la misma cuadra), usa **"Separar"** (`POST /api/alerts/{id}/unlink`) y ese reporte pasa a su propio incidente.
- **Después de atendido:** un reporte nuevo en esa cuadra crea un incidente nuevo (puede ser un hecho distinto).

**Qué ve cada uno:**

| Actor | Vista |
|---|---|
| Operador | La cola muestra **un elemento por incidente**: "RC-105 · Inseguridad · **3 reportes**". El expediente lista los radicados vinculados (RC-105, RC-107, RC-110) con nombre y teléfono de cada ciudadano. |
| Ciudadano | Su propio radicado. Cuando el operador cambia el estado del incidente, a **todos** los reportantes les llega el cambio en vivo ("En revisión" → "Atendida"). |

---

## 5. Arquitectura del backend (paquetes)

```
backend/src/main/kotlin/com/radiuscontrol/
├── shared/        config (Security, CORS, WebSocket, Jackson), error (ApiError, GlobalExceptionHandler), time (ShiftWindow)
├── auth/          AuthController, AuthService, JwtService, JwtAuthFilter, StompAuthInterceptor, LoginRateLimiter,
│                  EmailVerificationService, PasswordResetService
├── mail/          MailService (@Async, JavaMailSender + plantillas HTML)
├── user/          User, Role, UserRepository, UserService
├── geo/           Quadrant, QuadrantRepository (ST_Contains), ReverseGeocodeService, NominatimClient, GeocodeCache
├── alert/         Alert, AlertStatus, IncidentType, Urgency, AlertRepository, AlertService,
│                  AlertController (ciudadano), AlertMapper (entidad → DTO del front)
├── incident/     Incident, IncidentRepository, IncidentGrouper (§4.6), IncidentStatusService (transiciones + propagación)
├── attachment/    Attachment, AttachmentService, AttachmentController, FileStorage (interfaz),
│                  LocalFileStorage, SignedUrlService, MediaValidator (Tika + límites)
├── dispatch/      DispatchController, StatsService, QueueService, OperationalMapService,
│                  StatusService, NotificationService, LogService
└── realtime/      AlertEventPublisher (AFTER_COMMIT → /topic/alerts y /user/queue/alerts)
```

- Los módulos se comunican por servicios. El evento `AlertChanged` es un evento de Spring que `realtime` escucha después del commit.
- Los DTO del backend replican **exactamente** los tipos de `frontend/src/types/index.ts`. Un test de contrato serializa cada DTO y lo compara con un JSON de ejemplo.

---

## 6. Cambios necesarios en el frontend

Son pocos y se conectan a la capa `src/api` que ya existe.

| # | Cambio | Archivos |
|---|---|---|
| F1 | Pantallas de **registro e inicio de sesión del ciudadano** y **login del operador**; `AuthContext`, guardas de ruta por rol, cierre de sesión. | `pages/auth/*`, `auth/*`, `App.tsx` |
| F2 | Separar el envío en dos fases: `createAlert(json)` y luego `uploadAttachment(id, file)` en paralelo, con estado por archivo (subiendo / listo / error). | `api/alertsApi.ts`, `ReportPage.tsx`, `ConfirmationPage.tsx` |
| F3 | Límites de adjuntos (2 fotos, 1 video ≤ 60 s, 1 audio ≤ 60 s) y compresión de fotos en el cliente. | `StepLocation.tsx`, `utils/image.ts` |
| F4 | `Reporter` pasa de anónimo a datos del ciudadano: `{ fullName, phone, documentMasked }` (el panel muestra nombre y teléfono para devolver la llamada). Agregar a `Alert`: `incidentId`, `reportCount` y `linkedAlerts` (radicado, ciudadano, hora). La cola muestra "N reportes" y el expediente lista los radicados vinculados con botón "Separar". | `types/index.ts`, `AlertDossier.tsx`, `IncidentQueue.tsx` |
| F7 | El control de estado del expediente solo habilita el **siguiente** estado (R7). | `AlertDossier.tsx` |
| F8 | Pantalla **Verificar correo** (código de 6 dígitos, reenviar con espera de 60 s) y **Recuperar contraseña**. | `pages/auth/*` |
| F5 | Enviar `clientSentAt` y medir en el panel el tiempo de notificación. | `alertsApi.ts`, `DispatchPanelPage.tsx` |
| F6 | Pestaña **Historial** con `GET /api/alerts/mine` y estado en vivo por `/user/queue/alerts`. | `pages/citizen/HistoryPage.tsx` |

---

## 7. Plan de trabajo por fases

Cada fase tiene un criterio de aceptación; no se pasa a la siguiente sin cumplirlo.

| Fase | Entregable | Criterio de aceptación |
|---|---|---|
| **F0 · Base** | Limpiar los módulos viejos, migraciones `V1–V6`, `OperatorSeeder`, `docker-compose` con volumen `uploads`, Mailpit, seeds de cuadrantes y operador. | `docker compose up` arranca, Flyway migra sin errores y `/actuator/health` responde UP. |
| **F1 · Autenticación** | Registro, verificación de correo, login, recuperación de contraseña, JWT, roles y rate limit. Mailpit en `docker-compose`. Frontend: F1 y F8. | Un ciudadano se registra con cédula y correo únicos, recibe el código (visible en Mailpit), verifica, inicia sesión y no puede entrar a `/operador`; sin verificar no puede reportar. |
| **F2 · Alerta (camino crítico)** | `POST /alerts`, radicado, cuadrante PostGIS, ETA, evento STOMP, `GET /alerts/{id}`, `/geo/reverse`. Frontend: F2 (sin archivos) y F5. | Desde el formulario, la alerta aparece en el panel en **< 3 s (objetivo < 1 s)**, medido con `clientSentAt`. Test de integración en verde. |
| **F3 · Adjuntos** | Subida, validación (Tika + límites), almacenamiento local, URLs firmadas, evento `ALERT_UPDATED`. Frontend: F2 (archivos) y F3. | Con 2 fotos + video + audio, la alerta sigue llegando en < 3 s y las evidencias aparecen después; un tercer archivo de foto es rechazado con 422. |
| **F4 · Panel de despacho** | `stats`, `queue`, `map`, cambio de estado con historial, despacho, notificaciones y bitácora. Frontend: F4 (sin unidades en el mapa ni en los indicadores). | Con `VITE_USE_MOCK=false` el panel funciona igual que con los datos estáticos. |
| **F5 · Incidentes e historial** | `IncidentGrouper`, propagación de estado, `unlink`, `/alerts/mine`, `/user/queue/alerts`. Frontend: F4 (agrupación), F6 y F7. | Tres ciudadanos reportan un robo en la misma cuadra: obtienen RC distintos, el panel muestra **1 incidente con 3 reportes**; al marcarlo Atendido, los tres ven "Atendida" en vivo. Un reporte de ambulancia en la misma cuadra sigue siendo otro incidente. |
| **F6 · Calidad y cierre** | Pruebas unitarias e integración (Testcontainers), prueba de carga k6, test de contrato, README, colección de Postman. | Cobertura de los servicios ≥ 70 %, p95 de notificación < 3 s con 50 alertas/min, demo completa. |

---

## 8. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Red móvil lenta → el envío supera 3 s | Payload de ~1 KB sin archivos; reintento automático; botón de llamada al 123 siempre visible. |
| Nominatim lento o con límite de uso (1 req/s) | Se usa solo en el paso 2 (no en el envío), con caché y coordenadas como respaldo. |
| Archivos grandes llenan el disco | Límites estrictos, compresión en el cliente y política de retención (p. ej. 90 días). |
| Datos personales (cédula, teléfono) | Consentimiento explícito, contraseñas con BCrypt, HTTPS en despliegue, cédula enmascarada en las respuestas del panel salvo en el expediente. |
| Broker STOMP en memoria (una sola instancia) | Suficiente para el alcance; si se escala, cambiar a un broker externo (RabbitMQ STOMP relay). |
| Reportes falsos | Ciudadano autenticado con cédula; aviso legal en el paso 3; el operador puede cerrar con nota en la bitácora. |

---

## 9. Decisiones del equipo

| # | Tema | Decisión |
|---|---|---|
| 1 | Reportes del mismo hecho | Cada reporte tiene **su propio radicado**; los del mismo tipo en la misma cuadra se agrupan en un **incidente** y comparten estado (§4.6). |
| 2 | Retroceso de estado | **No.** Solo `RECIBIDA → EN_REVISION → ATENDIDA` (R7). |
| 3 | Servicios externos | **Solo gratuitos:** OpenStreetMap, Nominatim, Mailpit y Gmail SMTP o Brevo (R9). |
| 4 | Verificación | **Correo** con código de 6 dígitos (R8). |

| 5 | Umbrales de agrupación | **100 m y 20 min.** |
| 6 | Unidades en campo (patrullas, ambulancias) | **Fuera del alcance** por ahora: requiere trabajo conjunto con la Policía. El operador gestiona externamente a quién envía; el sistema solo registra que despachó (§2.3). |
