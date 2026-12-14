# Guion de la demo de punta a punta

**Duración:** 6 minutos. **URL:** https://radius-control-web.onrender.com

**Quién maneja qué:** Juan Manuel narra y maneja la ventana A (ciudadana, vista de celular); Kevin maneja la ventana B (operador, vista de escritorio) y responde las preguntas de backend.

**Flujo que se demuestra (criterio 1):** el ciudadano ingresa datos → el backend los procesa (cuadrante, agrupación por cuadra) → se guardan en PostgreSQL/PostGIS → el operador los ve en tiempo real y gestiona el caso → el ciudadano ve el cambio de estado. Todo sobre el entorno desplegado.

## Preparación (30 minutos antes)

| # | Tarea | Por qué |
|---|---|---|
| 1 | Abrir `https://radius-control-api.onrender.com/actuator/health` hasta que responda `{"status":"UP"}` | El plan gratuito duerme los servicios; el primer arranque tarda hasta un par de minutos (RN-01) |
| 2 | Ventana A (normal): la aplicación en vista de celular (F12 → modo dispositivo) con `laura.gomez@example.com` / `Ciudadano123` | La ciudadana reporta desde el celular |
| 3 | Ventana B (incógnito): la aplicación en pantalla completa con `operador@radiuscontrol.local` | El operador ve el panel de despacho |
| 4 | Tener en el escritorio una foto para adjuntar | Evidencia del reporte |
| 5 | Dejar abiertos el PR #8 y la última ejecución en verde de GitHub Actions | Evidencia de QA si preguntan |
| 6 | Tener listo el plan B (al final) y el video de respaldo | RN-01, RN-02 |
| 7 | Cerrar notificaciones y subir el zoom del navegador al 125 % | Legibilidad en el proyector |

## Guion

| Paso | Ventana | Acción | Qué decir | Resultado esperado |
|---|---|---|---|---|
| 1 | B | Mostrar el panel del operador | «Esta es la sala de monitoreo, desplegada en Render. Ya tiene casos del día: recibidos, en revisión y atendidos. Este robo en La Victoria agrupa 3 reportes de la misma cuadra.» | Indicadores del turno, cola con «3 reportes del mismo hecho» |
| 2 | A | Mostrar el inicio de sesión y entrar como Laura | «La ciudadana se autentica con correo o cédula. Su cuenta se registró con cédula, celular y consentimiento de datos, y verificó su correo con un código.» | Pantalla «Reportar situación de riesgo» |
| 3 | A | Paso 1: elegir *Accidente vial* y urgencia *Alta* → Continuar | «Primero dice qué pasa y qué tan grave es.» | Paso 2 |
| 4 | A | Paso 2: mover el mapa a una calle del centro, escribir «Choque entre moto y carro, hay un herido» y adjuntar la foto | «La ubicación sale del GPS o se ajusta moviendo el mapa; la dirección la busca el sistema. La foto se reduce en el celular antes de enviarla.» | Dirección y sector visibles; foto en la lista |
| 5 | A | Paso 3: revisar y pulsar **Enviar alerta de emergencia** | «La alerta se envía primero, sin la foto, para que llegue en menos de 3 segundos; la foto sube después.» | Confirmación con radicado RC-xxx, cuadrante y tiempo estimado; la evidencia aparece «Recibida por la central» |
| 6 | B | Solo señalar la ventana | «Sin recargar, la central ya la tiene: llegó por WebSocket, resaltada y con aviso. El backend registra cuánto tardó: en pruebas, menos de 100 ms.» | Aviso «Nueva alerta RC-xxx», el contador de alertas activas sube |
| 7 | B | Abrir el caso: datos de Laura, ubicación, cuadrante, foto | «El operador ve quién reporta y puede devolverle la llamada; la cédula aparece oculta. La foto se abre con un enlace firmado que vence en 10 minutos.» | Expediente completo con la evidencia |
| 8 | B | Abrir el robo de La Victoria (3 reportes) | «Tres personas reportaron el mismo robo en la misma cuadra: el sistema los agrupó en un solo caso. Cada una conserva su radicado.» | Lista de los 3 radicados con nombre y teléfono |
| 9 | B | En el accidente nuevo: **Despachar unidad de cuadrante** | «El operador despacha; el caso pasa a En revisión.» | Estado «En revisión» |
| 10 | A | Señalar la confirmación de Laura | «La ciudadana ve el cambio en vivo.» | Estado «En revisión» en la ventana A |
| 11 | B | Señalar que «Recibida» está deshabilitado y pasar a **Atendida** | «El estado solo avanza; no se puede saltar ni retroceder, y queda registrado quién lo cambió.» | Estado «Atendida» en las dos ventanas |
| 12 | A | Abrir **Historial** | «Laura tiene el seguimiento de todos sus reportes.» | Lista de radicados con su estado |
| 13 | — | Mostrar GitHub Actions del PR #8 | «Cada cambio pasa por pruebas con PostGIS real, compilación y una prueba de humo con Docker; Render solo despliega si la CI pasa.» | Ejecución en verde |

**Mensaje de cierre:** «El flujo completo funciona en un entorno real: el ciudadano reporta con ubicación y evidencia, la central lo recibe al instante, los reportes repetidos se agrupan, el operador gestiona el caso y el ciudadano ve cada cambio. Los datos personales están protegidos según la Ley 1581.»

## Si algo falla

| Falla | Qué hacer |
|---|---|
| La página tarda en cargar | Es el arranque en frío; decir «el plan gratuito duerme el servicio» y esperar. Por eso se calienta antes |
| La alerta no aparece en la ventana B | Recargar la ventana B: la alerta está guardada y aparece en la cola. El cliente se reconecta solo |
| La foto no sube | Seguir sin ella: la alerta ya llegó, que es lo crítico (por eso se envía primero) |
| Render caído | **Plan B:** `docker compose up --build` en un equipo con Docker y abrir `http://localhost` (mismo guion, mismas cuentas; ver `docs/DEMO_VERSION_MEJORADA.md`) |
| Sin internet o sin equipo con Docker | **Plan C:** video de respaldo grabado con este mismo guion |

## Preguntas probables del jurado

| Pregunta | Respuesta corta |
|---|---|
| ¿Cómo garantizan los 3 segundos? | La alerta viaja sola (≈ 1 KB de JSON) en una transacción corta y se avisa por WebSocket después del commit; las evidencias suben después. Medido con la hora de envío del cliente: menos de 100 ms en pruebas |
| ¿Cómo agrupan reportes repetidos? | Mismo tipo, a menos de 100 m (una cuadra, con PostGIS) y con reporte en los últimos 20 min. Cada ciudadano conserva su radicado y el estado se propaga a todos. Si el sistema se equivoca, el operador separa el reporte |
| ¿Cómo asignan el cuadrante? | Polígonos de los 5 cuadrantes en PostGIS (`ST_Contains`). Son aproximados: los oficiales dependen de la Policía (riesgo R.03, plan B aplicado) |
| ¿Cómo protegen los datos personales? | Consentimiento en el registro, contraseñas con BCrypt, JWT con rol, cada ciudadano solo ve lo suyo, cédula oculta en el panel, evidencias con enlaces firmados y secretos fuera del repositorio |
| ¿Cómo evitan reportes falsos? | Solo reporta quien verificó su correo; registro con cédula; aviso legal antes de enviar. Falta un límite de alertas por minuto (deuda DT-1) |
| ¿Qué pasa con las patrullas? | Las unidades en campo quedaron fuera del alcance: requieren integración con la Policía. El operador registra el despacho y gestiona la unidad por fuera |
| ¿Qué pruebas tienen? | 14 automáticas, en cada PR: integración de punta a punta con PostGIS real (Testcontainers) y unitarias, más la prueba de humo con Docker |
| ¿Cómo escalaría? | Broker externo (RabbitMQ) para varias instancias, almacenamiento de evidencias en S3/MinIO y polígonos oficiales de la Policía (ver deuda técnica en `docs/QA.md`) |
