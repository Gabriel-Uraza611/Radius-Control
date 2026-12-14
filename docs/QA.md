# Aseguramiento de calidad — Sprint 3

## 1. Pruebas automatizadas

| Suite | Tipo | Qué valida | Pruebas |
|---|---|---|---|
| `GeoUtilsTest` | Unitaria | Distancia Haversine y caja de búsqueda | 4 |
| `IncidentMatcherTest` | Unitaria | Detección de duplicados: radio de 150 m, ventana de 30 min, misma categoría, gana el más cercano | 5 |
| `DatabaseUrlEnvironmentPostProcessorTest` | Unitaria | Conversión de `DATABASE_URL` (Render, Neon, Supabase) sin exponer la contraseña | 5 |
| `CorsConfigTest` | Unitaria | Se acepta el origen configurado del frontend y se rechaza cualquier otro | 2 |
| `AuthFlowTest` | Integración | Registro, login y `/me`; 401 sin token o con token falso; 409 con email repetido; 400 con datos inválidos | 6 |
| `AlertFlowTest` | Integración | Dos reportes cercanos se agrupan en un incidente; uno lejano u otra categoría crean otro; el mismo usuario no reporta dos veces (409); el listado no expone a quien reporta (Ley 1581); 401 sin token; 400 con coordenadas inválidas | 7 |
| **Total** | | | **29** |

Las pruebas de integración levantan la aplicación completa contra PostgreSQL + PostGIS real (imagen `postgis/postgis:16-3.4`, la misma de `docker-compose.yml`) con Testcontainers, así que validan migraciones, mapeos JPA y seguridad tal como corren en producción.

## 2. Integración continua (GitHub Actions)

Archivo: `.github/workflows/ci.yml`. Corre en cada pull request y en cada push a `main`.

| Trabajo | Qué hace |
|---|---|
| Backend | Compila y ejecuta las 29 pruebas con Java 21 (`./mvnw -B verify`) |
| Frontend | Verifica tipos y compila (`npm ci`, `npm run build`) |
| Docker | Construye las imágenes, levanta todo con `docker compose` y hace una prueba de humo: salud del backend, carga del frontend y registro de un usuario a través de nginx |

**Resultados:**

| PR | Ejecución | Resultado |
|---|---|---|
| #1 Correcciones, pruebas, Docker y CI | [49257287179](https://github.com/JuanPerez27/Radius-Control/actions/runs/49257287179) | 3 de 3 trabajos en verde; 22 pruebas, 0 fallos, 0 saltadas |
| #2 Despliegue en Render | [49261495785](https://github.com/JuanPerez27/Radius-Control/actions/runs/49261495785) | 3 de 3 trabajos en verde |
| #4 Despliegue y documentación a `main` | [49374041364](https://github.com/JuanPerez27/Radius-Control/actions/runs/49374041364) | 3 de 3 trabajos en verde |
| #5 Corrección de CORS | [49379593620](https://github.com/JuanPerez27/Radius-Control/actions/runs/49379593620) | 3 de 3 trabajos en verde; 29 pruebas |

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

## 4. Control de versiones

- Trabajo en ramas `feature/*` integradas por pull request; cada PR ejecuta la CI.
- Mensajes de commit con el formato `módulo: descripción`.
- **Pendiente:** proteger `main` (exigir PR, CI en verde y una aprobación). Lo configura el dueño del repositorio (`JuanPerez27`) en *Settings → Branches*.

## 5. Deuda técnica

| # | Deuda | Riesgo | Prioridad | Plan |
|---|---|---|---|---|
| DT-1 | Sin límite de peticiones en `POST /api/alerts` | Spam de reportes falsos | Alta | Límite por usuario y minuto |
| DT-2 | Sin pruebas automáticas del frontend ni E2E en navegador | Regresiones de interfaz | Media | Vitest para componentes y Playwright para el flujo completo |
| DT-3 | `main` sin protección de rama | Cambios sin revisión ni CI | Media | Regla de protección (sección 4) |
| DT-4 | Plan gratuito de Render: arranque en frío y base de datos que caduca a los 30 días | Demo lenta o caída | Media | Calentar antes de la demo; plan de pago o Neon para producción |
| DT-5 | JWT en `localStorage`, sin renovación | Robo de sesión por XSS; cierre de sesión a los 60 min | Media | Cookie `HttpOnly` y token de renovación |
| DT-6 | PostGIS instalado pero sin usar: la distancia se calcula en la aplicación | Consultas menos eficientes a gran escala | Baja | `geometry` + `ST_DWithin` al implementar cuadrantes |
| DT-7 | Broker STOMP en memoria | No escala a varias instancias del backend | Baja | Broker externo (RabbitMQ) si se escala |
| DT-8 | Los incidentes viejos no se borran, solo se filtran por 24 h | Crecimiento de la base de datos | Baja | Tarea programada de limpieza |
| DT-9 | `StompAuthInterceptor` escribe el usuario en el contexto de seguridad del hilo | Posible fuga de contexto entre mensajes | Baja | Usar solo el usuario del mensaje STOMP |
| DT-10 | Código de simulación (`mockServer`) dentro del frontend | Código muerto en producción | Baja | Mantenerlo solo para demos sin backend o retirarlo |
