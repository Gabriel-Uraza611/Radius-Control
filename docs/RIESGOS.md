# Matriz de riesgos — Sprint 3

**Escala:** probabilidad (P) e impacto (I) de 1 (bajo) a 3 (alto). Nivel = P × I: 1–2 bajo, 3–4 medio, 6–9 alto.

**Estados:** abierto, mitigado (la acción ya redujo el nivel), transferido (lo asume un tercero) o cerrado (ya no puede ocurrir).

## 1. Riesgos de los sprints anteriores

Cierre de la matriz de la etapa de planificación (escala original de 1 a 5; nivel = P × I, máximo 25).

| ID | Riesgo | Nivel inicial | Qué pasó y acción tomada | Estado | Evidencia |
|---|---|---|---|---|---|
| R.01 | Duraciones inconsistentes (12, 16 y 20 semanas) | 16 alto | Se replanificó sobre el calendario real de 65 días hábiles y 3 sprints | Cerrado | `docs/PLANIFICACION.md` |
| R.02 | Margen reducido y fases sin colchón | 16 alto | Ocurrió: la integración consumió los 5 días de colchón; la red nueva hace visibles las holguras | Materializado y controlado | `docs/PLANIFICACION.md`, secciones 5 y 7 |
| R.03 | Polígonos GeoJSON de cuadrantes no disponibles | 20 crítico | Se aplicó el plan B: 5 cuadrantes aproximados dibujados por el equipo como polígonos PostGIS; cada alerta se asigna por ubicación. Los oficiales siguen pendientes de la Policía | Mitigado (plan B) | `V3__quadrants.sql`, `DatabaseSchemaTest` |
| R.04 | Polígonos con errores o solapes | 15 alto | Los 5 polígonos cubren el casco urbano sin solaparse; una prueba verifica el cuadrante de puntos conocidos; si un punto cae fuera, se asigna el cuadrante más cercano | Mitigado | `DatabaseSchemaTest` |
| R.05 | Precisión del GPS | 16 alto | La ubicación se toma del GPS y el ciudadano puede corregirla moviendo el mapa; se guarda la precisión reportada y el operador ve si fue validada por GPS | Mitigado | Paso 2 del reporte; expediente del operador |
| R.06 | Latencia de WebSockets mayor a 3 s | 20 crítico | Envío en dos fases (alerta solo JSON y evidencias después) y evento STOMP tras el commit; en pruebas locales la alerta llega al panel en ≈ 90 ms (medido con `clientSentAt`) | Mitigado | `ApiFlowTest`, log del backend, RN-05 |
| R.07 | Fallas de conexión a internet | 12 alto | Reconexión automática del cliente en tiempo real | Mitigado | RN-05 |
| R.08 | Envío multimedia en más de 30 s | 12 alto | Las evidencias suben después de la alerta, en paralelo; las fotos se reducen en el celular (≈ 20–600 KB); límite de 2 fotos, 1 video y 1 audio de 60 s | Mitigado | Pantalla de confirmación (progreso de subida) |
| R.09 | Permisos de cámara, ubicación o micrófono | 12 alto | Si el ciudadano niega el GPS, se le pide mover el mapa; las evidencias se eligen con el selector del sistema; Render sirve con HTTPS, requisito del GPS en el navegador | Mitigado | Paso 2 del reporte, `render.yaml` |
| R.10 | Inconsistencia del panel y el mapa de calor | 9 moderado | Cola, indicadores y mapa de calor salen de las mismas tablas y se recargan con cada evento en tiempo real; el estado vive en el incidente y se copia a sus radicados en la misma transacción | Mitigado | `ApiFlowTest` (cola agrupada y propagación de estado) |
| R.11 | Defectos que superan el tiempo de ajuste | 16 alto | Ocurrió: 8 defectos de integración y 1 del despliegue; se corrigieron en el Sprint 3 con pruebas que los cubren | Materializado y controlado | `docs/QA.md`, sección 3 |
| R.12 | Meta de usabilidad del 95 % no alcanzada | 9 moderado | La validación con usuarios (HU-11) no se cerró en el Sprint 2 | Abierto | Hoja Historias del Excel |
| R.13 | Pruebas de carga sin condiciones definidas | 9 moderado | Se reemplazaron por pruebas automatizadas en la CI y por la medición de latencia de cada alerta (`clientSentAt`) | Cerrado | `docs/QA.md`, sección 1 |
| R.14 | Acceso no autorizado a datos de ciudadanos | 15 alto | JWT con rol, contraseñas con BCrypt, límite de intentos de login, el ciudadano solo ve sus radicados y las evidencias se abren con enlaces firmados que vencen en 10 min | Mitigado | `ApiFlowTest`, RN-04 |
| R.15 | Datos personales y Ley 1581 | 12 alto | Consentimiento explícito en el registro, cédula enmascarada en el panel y mismas medidas que R.14 | Mitigado | Pantalla de registro, RN-04 |
| R.16 | Menor dedicación del equipo | 12 alto | Ocurrió: Gabriel salió al terminar el Sprint 2; Kevin y Juan Manuel asumieron sus tareas de QA | Materializado y controlado | `docs/PLANIFICACION.md`, sección 1 |
| R.17 | Dependencia de un solo integrante en backend | 12 alto | Sigue: el backend lo concentra Kevin | Abierto | RN-06 |
| R.18 | Costos de infraestructura | 9 moderado | Despliegue en el plan gratuito de Render | Mitigado | `render.yaml` |
| R.19 | Servicios de terceros no disponibles | 6 moderado | Depende ahora de Render | Abierto | RN-01 |
| R.20 | Plataforma móvil o web | 8 moderado | Se definió web responsive | Cerrado | `README.md` |
| R.21 | Expectativa de despacho real (CAD 123) | 6 moderado | El operador registra el despacho y gestiona las unidades por fuera; no hay integración con la línea 123 | Cerrado | `docs/PLANIFICACION.md`, sección 8 |

**Balance:** de 21 riesgos, 4 cerrados, 11 mitigados, 3 materializados y controlados (R.02, R.11 y R.16) y 3 abiertos (R.12, R.17 y R.19). Con la versión mejorada, R.03, R.08 y R.10 dejaron de estar «cerrados por salir del alcance» y quedaron mitigados con evidencia en el producto.

## 2. Riesgos nuevos de la etapa de estabilización

| ID | Riesgo | Causa | P | I | Nivel | Mitigación | Estado |
|---|---|---|---|---|---|---|---|
| RN-01 | **Caída del servicio en la nube durante la demo** | Plan gratuito de Render: los servicios se duermen tras 15 min sin tráfico y la base de datos caduca a los 30 días | 3 | 3 | 9 alto | Abrir la aplicación 10 min antes y dejar una pestaña abierta; crear la base de datos cerca de la sustentación; plan B: `docker compose up` local o base en Neon | Abierto |
| RN-02 | **Falla en vivo durante la demo** | Error no detectado o paso olvidado | 2 | 3 | 6 alto | CI con prueba de humo en cada PR; guion de demo ensayado; video de respaldo | Mitigado |
| RN-03 | **Acceso al repositorio para desplegar** | Render solo puede conectarse a un repositorio personal si el dueño instala su app | 2 | 3 | 6 alto | El repositorio se transfirió a la cuenta de Juan Manuel (`JuanPerez27`), que instaló la app de Render | Cerrado |
| RN-04 | **Exposición de datos personales (Ley 1581)** | Revelar quién reporta un incidente o filtrar credenciales | 1 | 3 | 3 medio | El ciudadano solo ve sus propios radicados y el panel muestra la cédula enmascarada (lo verifica `ApiFlowTest`); contraseñas con BCrypt; `JWT_SECRET` generado por Render; `.env` fuera del repositorio | Mitigado |
| RN-05 | **Latencia en la integración en tiempo real** | WebSocket a través de nginx y https; arranque en frío del backend | 2 | 2 | 4 medio | Tiempos de espera de 180 s (API) y 3600 s (WebSocket); reconexión automática del cliente STOMP cada 3 s | Mitigado |
| RN-06 | **Conocimiento concentrado en pocos integrantes** | Equipo de dos personas desde el Sprint 3; el backend lo concentra Kevin | 3 | 2 | 6 alto | Reparto de la sustentación por módulos; revisión cruzada de PRs; sesión de explicación de la arquitectura | Abierto |
| RN-07 | **Reportes falsos o spam** | No hay límite de peticiones por usuario | 2 | 2 | 4 medio | Solo reportan ciudadanos con correo verificado; login limitado a 5 intentos por minuto; el operador puede separar reportes mal agrupados. Falta un límite de alertas por minuto (DT-1 en `docs/QA.md`) | Abierto |
| RN-08 | **Deuda técnica acumulada** | Funcionalidades priorizadas sobre pruebas y refactorización | 2 | 2 | 4 medio | Registro y priorización de la deuda (`docs/QA.md`, sección 5); pruebas automáticas en la CI | Mitigado |
| RN-09 | **Regresiones al integrar cambios** | Cambios directos en `main` sin pruebas | 2 | 2 | 4 medio | CI obligatoria en cada PR; falta proteger `main` (DT-3) | Mitigado |
| RN-10 | **Secretos publicados en el repositorio** | Subir `.env` o claves por error | 1 | 3 | 3 medio | `.env` en `.gitignore`; `.env.example` sin secretos; el backend no arranca sin un `JWT_SECRET` válido | Mitigado |
| RN-11 | **Integración tardía de trabajo hecho en local** | La versión mejorada se desarrolló en local y se subió un mes después, el mismo día en que el equipo fusionó CI y despliegue | 3 | 3 | 9 alto | Ocurrió: se integró con un merge que conservó la infraestructura del equipo y reemplazó el código viejo; 14 pruebas en verde antes de subir (PR #8). En adelante, ramas cortas y subida diaria | Materializado y controlado |
| RN-12 | **Migración del esquema en la base de Render** | El esquema nuevo no es compatible con el de la versión anterior | 3 | 2 | 6 alto | Vaciar la base una sola vez antes de fusionar (solo tiene datos de prueba); los datos demo se recrean solos | Abierto hasta el despliegue |
| RN-13 | **Pérdida de evidencias en la nube** | El disco del plan gratuito de Render es temporal | 3 | 1 | 3 medio | Aceptado para la demo; las evidencias de ejemplo se regeneran; a futuro, almacenamiento S3/MinIO (la interfaz `FileStorage` ya lo permite) | Aceptado |
| RN-14 | **Correo de verificación sin configurar** | En la nube no hay Mailpit; sin SMTP los usuarios nuevos no reciben el código | 2 | 2 | 4 medio | SMTP de Gmail con contraseña de aplicación (`docs/DESPLIEGUE.md`, sección 9); las cuentas demo ya vienen verificadas | Abierto hasta el despliegue |

## 3. Resumen

| Nivel | Abiertos | Mitigados o cerrados |
|---|---|---|
| Alto | RN-01, RN-06, RN-12 | RN-02, RN-03, RN-11 |
| Medio | RN-07, RN-14 | RN-04, RN-05, RN-08, RN-09, RN-10, RN-13 (aceptado) |

Los riesgos altos que siguen abiertos se atienden antes de la sustentación: migrar la base de Render y fusionar el PR #8 (RN-12), calentar el servicio antes de la demo (RN-01) y repartir la presentación por módulos (RN-06).
