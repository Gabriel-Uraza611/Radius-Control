# Aseguramiento de calidad — Sprint 3

## 1. Pruebas automatizadas

Suites de la versión mejorada (PR #8). Las de la versión MVP (`GeoUtilsTest`, `IncidentMatcherTest`, `AuthFlowTest` y `AlertFlowTest`, 22 pruebas) se retiraron junto con el código que validaban.

| Suite | Tipo | Qué valida | Pruebas |
|---|---|---|---|
| `DatabaseSchemaTest` | Integración | Las 6 migraciones de Flyway se aplican; un punto se asigna al cuadrante correcto con PostGIS; se crea el operador inicial; la base rechaza un ciudadano sin cédula, celular o consentimiento; el estado de un incidente no puede retroceder ni saltarse un paso; el radicado tiene formato `RC-` | 6 |
| `ApiFlowTest` | Integración (punta a punta sobre la API) | Login por correo y por cédula; 401 con credenciales malas; un ciudadano sin correo verificado no puede reportar (403); dos reportes del mismo tipo en la misma cuadra quedan en un incidente con radicados distintos y otro tipo crea otro incidente; un ciudadano no ve radicados ajenos ni el panel (404/403); subida de una evidencia; la cola del operador muestra un elemento por incidente; estados solo hacia adelante (409 al saltar o retroceder) y propagación del estado a todos los radicados; estadísticas del turno | 1 (flujo completo con 27 verificaciones) |
| `DatabaseUrlEnvironmentPostProcessorTest` | Unitaria | Conversión de `DATABASE_URL` (Render, Neon, Supabase) sin exponer la contraseña | 5 |
| `CorsConfigTest` | Unitaria | Se acepta el origen configurado del frontend y se rechaza cualquier otro | 2 |
| **Total** | | | **14** |

Las pruebas de integración levantan la aplicación completa contra PostgreSQL + PostGIS real (imagen `postgis/postgis:16-3.4`, la misma de `docker-compose.yml`) con Testcontainers, y cargan los datos de demostración. Validan migraciones, consultas espaciales y seguridad tal como corren en producción. Si el equipo no tiene Docker se omiten; en la CI siempre corren.

**Prueba de punta a punta del stack completo** (`docker compose`, todo a través de nginx): registro → código de 6 dígitos recibido en Mailpit → verificación → alerta → evidencia de 3 MB → el operador ve la alerta en su cola → la evidencia se descarga con su enlace firmado. Resultado: 7 de 7 pasos correctos.

**Medición del requisito de 3 s:** el frontend envía la hora de envío (`clientSentAt`) y el backend registra cuánto tardó cada alerta. En pruebas locales: 16 a 91 ms desde el envío hasta el registro, y 168 ms hasta ver la confirmación en el navegador.

## 2. Integración continua (GitHub Actions)

Archivo: `.github/workflows/ci.yml`. Corre en cada pull request y en cada push a `main`.

| Trabajo | Qué hace |
|---|---|
| Backend | Compila y ejecuta las pruebas con Java 21 (`./mvnw -B verify`) |
| Frontend | Verifica tipos y compila (`npm ci`, `npm run build`) |
| Docker | Construye las imágenes, levanta todo con `docker compose` y hace una prueba de humo: salud del backend, carga del frontend y registro de un ciudadano (cédula, celular y consentimiento) a través de nginx |

**Resultados:**

| PR | Ejecución | Resultado |
|---|---|---|
| #1 Correcciones, pruebas, Docker y CI | [49257287179](https://github.com/JuanPerez27/Radius-Control/actions/runs/49257287179) | 3 de 3 trabajos en verde; 22 pruebas, 0 fallos, 0 saltadas |
| #2 Despliegue en Render | [49261495785](https://github.com/JuanPerez27/Radius-Control/actions/runs/49261495785) | 3 de 3 trabajos en verde |
| #4 Despliegue y documentación a `main` | [49374041364](https://github.com/JuanPerez27/Radius-Control/actions/runs/49374041364) | 3 de 3 trabajos en verde |
| #5 Corrección de CORS | [49379593620](https://github.com/JuanPerez27/Radius-Control/actions/runs/49379593620) | 3 de 3 trabajos en verde; 29 pruebas (versión MVP) |
| #8 Versión mejorada (primera ejecución) | [49411370924](https://github.com/JuanPerez27/Radius-Control/actions/runs/49411370924) | Backend en verde; **frontend en rojo**: faltaba `uploadStore.ts` en el commit (defecto 13 de la sección 3). La CI evitó que llegara a `main` |
| #8 Versión mejorada (segunda ejecución) | [49413753393](https://github.com/JuanPerez27/Radius-Control/actions/runs/49413753393) | Backend y frontend en verde; **prueba de humo en rojo**: el registro de ciudadanos respondía 409 (defecto 16) |
| #8 Versión mejorada (tras las correcciones) | [49414859277](https://github.com/JuanPerez27/Radius-Control/actions/runs/49414859277) | 3 de 3 trabajos en verde; 14 pruebas, 0 fallos, 0 saltadas |

**Despliegue continuo:** en Render los servicios usan `autoDeployTrigger: checksPass`, así que solo se despliega lo que pasa la CI (ver `docs/DESPLIEGUE.md`).

## 3. Defectos encontrados y corregidos en el Sprint 3

Hasta el Sprint 2 el frontend funcionaba con datos simulados. Al integrarlo con el backend real, escribir las pruebas y desplegar aparecieron estos defectos:

| # | Defecto | Impacto | Corrección |
|---|---|---|---|
| 1 | El listado de incidentes estaba en `/api/alerts/incidents/active` y el frontend lo pedía en `/api/incidents/active` | El mapa real no cargaba incidentes | Ruta según el contrato de la API |
| 2 | El endpoint `/ws` estaba registrado dos veces (SockJS y nativo) | Tiempo real poco fiable | Un solo endpoint nativo con validación del JWT |
| 3 | `/api/auth/me` era público | Respondía 400 en vez de 401 sin token | Solo registro y login son públicos |
| 4 | Sin token se respondía 403 | El frontend no cerraba la sesión vencida | 401 para peticiones anónimas |
| 5 | Las validaciones de los DTO en Kotlin no se aplicaban | Se aceptaban emails inválidos y coordenadas fuera de rango | Anotaciones con `@field:` |
| 6 | Un JSON inválido respondía 500 | Error interno ante datos mal formados | 400 con mensaje claro |
| 7 | Sin `.env`, el frontend usaba datos simulados | Ocultaba los errores de integración | Simulación solo con `VITE_USE_MOCK=true` |
| 8 | La imagen del backend necesitaba un JAR compilado en el equipo | `docker compose up --build` fallaba desde un clon limpio | Dockerfile multi-etapa |
| 9 | En `CorsConfig`, dentro de `apply { }`, `allowedOrigins` apuntaba a la propiedad nula de `CorsConfiguration` | En Render el backend rechazaba todo origen (`403 Invalid CORS request`); en local no se notaba porque nginx sirve todo desde el mismo origen | Referencia explícita a la lista configurada y prueba `CorsConfigTest` (PR #5) |

**Defectos de la integración de la versión mejorada (PR #8):**

| # | Defecto | Impacto | Corrección |
|---|---|---|---|
| 10 | nginx acepta por defecto peticiones de hasta 1 MB | Cualquier foto o video mayor a 1 MB fallaba con 413 al pasar por nginx | `client_max_body_size 32m` en `/api/` |
| 11 | El contenedor del backend corre con un usuario sin privilegios que no podía escribir en el volumen de adjuntos | Las evidencias no se guardaban en Docker | Carpeta `/data/uploads` creada con ese usuario como dueño en el `Dockerfile` |
| 12 | Spring lee `application.properties` en ISO-8859-1 | El remitente del correo ("Tuluá") llegaba con caracteres dañados | Escape Unicode (`\u00e1`) en la propiedad |
| 13 | La regla `uploads/` del `.gitignore` también ignoraba el código `frontend/src/uploads/` | El frontend no compilaba desde un clon limpio (detectado por la CI) | Reglas ancladas a la raíz (`/uploads/`, `/backend/uploads/`) |
| 14 | Testcontainers 1.20 usa una API de Docker que Docker 29 ya no acepta | Las pruebas de integración no arrancaban en equipos con Docker reciente | Testcontainers 1.21.4 |
| 15 | La prueba de humo de la CI registraba usuarios con el formato de la versión MVP | La CI habría fallado con el registro nuevo | Payload con cédula, celular y consentimiento |
| 16 | El usuario nuevo se guardaba con JPA sin escribirse en la base antes de insertar su código de verificación por JDBC | **El registro de ciudadanos fallaba con 409** (llave foránea). Las pruebas no lo cubrían porque usaban cuentas demo; lo detectaron la prueba de punta a punta local y la prueba de humo de la CI | `saveAndFlush` en el registro y en los datos demo; `ApiFlowTest` ahora registra un ciudadano nuevo, repetido (409) e inválido (400) |

## 4. Control de versiones

- Trabajo en ramas `feature/*`, `fix/*`, `docs/*` y `feat/*` integradas por pull request; cada PR ejecuta la CI.
- La versión mejorada entró por el PR #8 (`feat/frontend-rediseno`), con un merge que conserva la infraestructura del equipo (CI, Render, nginx) y reemplaza el código de la versión MVP.
- Mensajes de commit con el formato `módulo: descripción`.
- **Pendiente:** proteger `main` (exigir PR, CI en verde y una aprobación). Lo configura el dueño del repositorio (`JuanPerez27`) en *Settings → Branches*.

## 5. Deuda técnica

| # | Deuda | Riesgo | Prioridad | Plan |
|---|---|---|---|---|
| DT-1 | Sin límite de alertas por usuario y minuto (sí hay verificación de correo y límite de intentos de login) | Spam de reportes falsos | Alta | Límite por usuario y minuto en `POST /api/alerts` |
| DT-2 | Sin pruebas automáticas del frontend ni E2E en navegador | Regresiones de interfaz | Media | Vitest para componentes y Playwright para el flujo completo |
| DT-3 | `main` sin protección de rama | Cambios sin revisión ni CI | Media | Regla de protección (sección 4) |
| DT-4 | Plan gratuito de Render: arranque en frío, base de datos que caduca a los 30 días y disco temporal (se pierden las evidencias al reiniciar) | Demo lenta o caída; evidencias perdidas | Media | Calentar antes de la demo; almacenamiento S3/MinIO (la interfaz `FileStorage` ya lo permite) |
| DT-5 | JWT en `localStorage`, sin renovación (vence a las 12 h) | Robo de sesión por XSS | Media | Cookie `HttpOnly` y token de renovación |
| DT-6 | Polígonos de cuadrantes aproximados, dibujados por el equipo | Asignación imprecisa en los bordes | Media | Reemplazarlos por los oficiales de la Policía con una migración nueva |
| DT-7 | Broker STOMP en memoria | No escala a varias instancias del backend | Baja | Broker externo (RabbitMQ) si se escala |
| DT-8 | Geocodificación con Nominatim (gratuito, 1 petición por segundo) | Direcciones lentas con muchos usuarios | Baja | Caché por celda (ya existe) y servidor propio de Nominatim si se escala |
| DT-9 | Código de simulación (`mockStore`) dentro del frontend | Código muerto en producción | Baja | Mantenerlo solo para demos sin backend o retirarlo |
| DT-10 | Unidades en campo y CAD 123 fuera del alcance | El operador gestiona el despacho por fuera | Baja | Integración con la Policía en una fase futura |

Deudas de la versión MVP resueltas en la versión mejorada: PostGIS ya se usa para cuadrantes, agrupación y mapa de calor (antes DT-6), y el interceptor STOMP ya no escribe en el contexto de seguridad del hilo (antes DT-9).
