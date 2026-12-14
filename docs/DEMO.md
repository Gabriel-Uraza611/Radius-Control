# Guion de la demo de punta a punta

**Duración:** 5 a 6 minutos. **URL:** https://radius-control-web.onrender.com

**Quién maneja qué:** Juan Manuel narra y maneja la ventana A (Ana); Kevin maneja la ventana B (Luis) y responde las preguntas de backend.

## Preparación (30 minutos antes)

| # | Tarea | Por qué |
|---|---|---|
| 1 | Abrir `https://radius-control-api.onrender.com/actuator/health` hasta que responda `{"status":"UP"}` | El plan gratuito duerme los servicios; el primer arranque tarda hasta un minuto |
| 2 | Abrir la aplicación en dos ventanas lado a lado: una normal (A, Juan Manuel) y una de incógnito (B, Kevin) | La prueba de tiempo real necesita dos usuarios |
| 3 | Tener creados dos usuarios: `ana@demo.co` y `luis@demo.co` | Ahorra tiempo; el registro se muestra con un tercer usuario |
| 4 | Dejar la pestaña de GitHub Actions abierta en la última ejecución en verde | Evidencia de QA si preguntan |
| 5 | Tener listo el plan B (al final) y el video de respaldo | Riesgo RN-01 |
| 6 | Cerrar notificaciones y subir el zoom del navegador al 125 % | Legibilidad en el proyector |

## Guion

| Paso | Ventana | Acción | Qué decir | Resultado esperado |
|---|---|---|---|---|
| 1 | A | Abrir la URL desplegada | «Esta es la aplicación desplegada en la nube, no en un equipo local: Render, con PostgreSQL, backend en Spring Boot y frontend servido por nginx.» | Pantalla de inicio de sesión |
| 2 | A | Registrar un usuario nuevo con un email inválido | «Las validaciones del backend rechazan datos mal formados.» | Mensaje de error, sin registrar |
| 3 | A | Registrar `demo+<hora>@demo.co` con contraseña válida | «Al registrarse recibe un token JWT; la contraseña se guarda cifrada con BCrypt.» | Entra al mapa de Tuluá |
| 4 | A | Cerrar sesión e iniciar sesión con `ana@demo.co` | «Inicio de sesión con el usuario de la demo.» | Mapa con los incidentes activos |
| 5 | B | Iniciar sesión con `luis@demo.co` en la ventana de incógnito | «Ahora tenemos dos ciudadanos conectados a la vez.» | Mismo mapa en ambas ventanas |
| 6 | A | Clic en una calle del centro → categoría *Robo* → «Me robaron el celular» → Enviar | «Ana reporta un robo haciendo clic en el mapa.» | Marcador nuevo en A |
| 7 | B | Solo señalar la ventana | «Sin recargar, Luis ya lo ve: el aviso viaja por WebSocket con STOMP a todos los usuarios conectados.» | El mismo marcador aparece en B |
| 8 | B | Clic a pocos metros del marcador → *Robo* → «Vi al ladrón huir en moto» → Enviar | «Luis reporta el mismo hecho a menos de 150 metros y dentro de 30 minutos.» | Aviso «Se sumó a un reporte existente» |
| 9 | A y B | Abrir el marcador | «El sistema detectó el duplicado y lo agrupó en un solo incidente con dos reportes, para no saturar a las autoridades con alertas repetidas.» | «2 reportes» en las dos ventanas |
| 10 | B | Reportar de nuevo el mismo incidente | «Un mismo ciudadano no puede inflar el conteo.» | Error: ya reportaste este incidente |
| 11 | A | Clic en otra zona → *Vandalismo* → Enviar | «Otra categoría u otro lugar crea un incidente distinto.» | Marcador nuevo, de otro color, en ambas ventanas |
| 12 | A | Recargar la página | «Los datos persisten en PostgreSQL; el mapa muestra los incidentes de las últimas 24 horas.» | Los marcadores siguen ahí |
| 13 | — | Mostrar GitHub Actions | «Cada cambio pasa por 29 pruebas automáticas, compilación y una prueba de humo con Docker; Render solo despliega si la CI pasa.» | Ejecución en verde |

**Mensaje de cierre:** «El flujo completo funciona en un entorno real: registro, reporte geolocalizado, difusión en tiempo real y agrupación de duplicados, cumpliendo la Ley 1581 porque el mapa nunca muestra quién reportó.»

## Si algo falla

| Falla | Qué hacer |
|---|---|
| La página tarda en cargar | Es el arranque en frío; decir «el plan gratuito duerme el servicio» y esperar. Por eso se calienta antes |
| El marcador no aparece en la otra ventana | Recargar la ventana B: el incidente está guardado y aparece. Explicar que el cliente se reconecta solo |
| Render caído | **Plan B:** `docker compose up --build` en un equipo con Docker y abrir `http://localhost` (mismo guion) |
| Sin internet o sin equipo con Docker | **Plan C:** video de respaldo grabado con este mismo guion |

## Preguntas probables del jurado

| Pregunta | Respuesta corta |
|---|---|
| ¿Cómo detectan duplicados? | Misma categoría, a menos de 150 m (distancia Haversine) y en los últimos 30 min; si hay varios, gana el más cercano |
| ¿Por qué WebSocket y no consultar cada X segundos? | Menos latencia y menos carga: el servidor empuja el aviso una sola vez a todos |
| ¿Cómo protegen los datos personales? | Contraseñas con BCrypt, JWT firmado, los incidentes no exponen al usuario, secretos fuera del repositorio |
| ¿Qué pasa si el backend se cae? | El cliente STOMP se reconecta cada 3 s; los datos están en PostgreSQL |
| ¿Dónde está la vista de la policía o del operador? | No está en el MVP: el panel del operador quedó fuera por alcance (`docs/PLANIFICACION.md`, cambios de alcance). Hoy todos los usuarios conectados reciben en tiempo real el incidente ya agrupado, así que una patrulla vería un robo con 10 reportes y no 10 alertas. El siguiente paso es un rol de operador con su propia vista para atender y cerrar incidentes; el backend ya está separado en módulos para agregarlo |
| ¿Cómo escalaría? | Broker externo (RabbitMQ) para varias instancias y consultas espaciales con PostGIS (ver deuda técnica en `docs/QA.md`) |
| ¿Qué pruebas tienen? | 16 unitarias y 13 de integración contra PostgreSQL real con Testcontainers, en cada PR |
