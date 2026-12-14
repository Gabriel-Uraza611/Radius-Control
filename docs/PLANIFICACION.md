# Planificación: WBS y PERT-CPM

Esta versión corrige la red de la etapa de planificación. La anterior encadenaba casi todas las actividades una tras otra (76 días con 20 de 24 actividades críticas), aunque backend y frontend tenían responsables distintos y podían avanzar al mismo tiempo. Aquí los tiempos de producción se ajustan al calendario real de los tres sprints y la red muestra el trabajo en paralelo.

## 1. Supuestos

- **Calendario:** días hábiles (lunes a viernes) contados desde el lunes 14 de septiembre de 2026 (día 0).
- **Sprints:** Sprint 1 del día 0 al 25 (revisión el 19 de octubre), Sprint 2 del día 25 al 40 (revisión el 9 de noviembre) y Sprint 3 del día 40 al 65 (revisión el 14 de diciembre).
- **Equipo:**
  - Gabriel Uraza: gestión, arquitectura y validación hasta el Sprint 2.
  - Kevin Castillo: backend.
  - Juan Manuel Pérez: frontend y UX.
  - Desde el Sprint 3 el equipo son Kevin y Juan Manuel; ninguna actividad de Gabriel termina después del día 40.
- **Recursos:** ninguna persona tiene dos actividades al mismo tiempo en la red.

## 2. WBS / EDT

```mermaid
flowchart TD
  P["1. Radius Control"]
  P --> I["1.1 Inicio"]
  P --> D["1.2 Diseño"]
  P --> B["1.3 Backend"]
  P --> F["1.4 Frontend"]
  P --> Q["1.5 Integración y calidad"]
  P --> E["1.6 Despliegue y cierre"]
  I --> I1["1.1.1 Matriz de stakeholders"]
  I --> I2["1.1.2 Acta de constitución"]
  I --> I3["1.1.3 Requisitos y backlog del MVP"]
  I --> I4["1.1.4 Estimación, PERT y riesgos"]
  D --> D1["1.2.1 Arquitectura y modelo de datos"]
  D --> D2["1.2.2 Diseño UI/UX"]
  D --> D3["1.2.3 Contrato de la API"]
  D --> D4["1.2.4 Validación con usuarios"]
  B --> B1["1.3.1 Base del backend, Docker y BD"]
  B --> B2["1.3.2 Usuarios y autenticación JWT"]
  B --> B3["1.3.3 Alertas y detección de duplicados"]
  B --> B4["1.3.4 Tiempo real (WebSocket/STOMP)"]
  B --> B5["1.3.5 Errores y seguridad"]
  F --> F1["1.4.1 Base del frontend y datos simulados"]
  F --> F2["1.4.2 Login y registro"]
  F --> F3["1.4.3 Mapa de Tuluá (Leaflet)"]
  F --> F4["1.4.4 Crear alerta"]
  F --> F5["1.4.5 Cliente en tiempo real"]
  Q --> Q1["1.5.1 Integración frontend–backend"]
  Q --> Q2["1.5.2 Pruebas unitarias y de integración"]
  Q --> Q3["1.5.3 Corrección de defectos"]
  Q --> Q4["1.5.4 Integración continua (CI)"]
  E --> E1["1.6.1 Configuración para la nube"]
  E --> E2["1.6.2 Despliegue en la nube"]
  E --> E3["1.6.3 Documentación técnica y de gestión"]
  E --> E4["1.6.4 Demo y sustentación"]
```

## 3. Actividades, duraciones y cálculo CPM

Duración (d) en días hábiles. ES/EF: inicio y fin más tempranos. LS/LF: inicio y fin más tardíos. H = LS − ES (holgura).

| WBS | Actividad | d | Predecesoras | Responsable | ES | EF | LS | LF | H | Sprint | Fechas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1.1.1 | Matriz de stakeholders | 5 | — | Gabriel, Juan Manuel | 0 | 5 | 0 | 5 | **0** | S1 | 14-sep a 18-sep |
| 1.1.2 | Acta de constitución | 3 | 1.1.1 | Gabriel | 5 | 8 | 7 | 10 | 2 | S1 | 21-sep a 23-sep |
| 1.1.3 | Requisitos y backlog del MVP | 5 | 1.1.1 | Kevin, Juan Manuel | 5 | 10 | 5 | 10 | **0** | S1 | 21-sep a 25-sep |
| 1.1.4 | Estimación, PERT y riesgos | 4 | 1.1.2, 1.1.3 | Gabriel | 10 | 14 | 13 | 17 | 3 | S1 | 28-sep a 1-oct |
| 1.2.1 | Arquitectura y modelo de datos | 4 | 1.1.2, 1.1.3 | Kevin | 10 | 14 | 11 | 15 | 1 | S1 | 28-sep a 1-oct |
| 1.2.2 | Diseño UI/UX | 5 | 1.1.2, 1.1.3 | Juan Manuel | 10 | 15 | 10 | 15 | **0** | S1 | 28-sep a 2-oct |
| 1.2.3 | Contrato de la API | 2 | 1.2.1, 1.2.2 | Kevin, Juan Manuel | 15 | 17 | 15 | 17 | **0** | S1 | 5-oct a 6-oct |
| 1.2.4 | Validación con usuarios (Design Thinking) | 4 | 1.4.4 | Gabriel | 29 | 33 | 30 | 34 | 1 | S2 | 23-oct a 28-oct |
| 1.3.1 | Base del backend, Docker y BD | 2 | 1.2.1 | Gabriel | 14 | 16 | 15 | 17 | 1 | S1 | 2-oct a 5-oct |
| 1.3.2 | Usuarios y autenticación JWT | 4 | 1.1.4, 1.2.3, 1.3.1 | Kevin, Gabriel | 17 | 21 | 17 | 21 | **0** | S1 | 7-oct a 12-oct |
| 1.3.3 | Alertas y detección de duplicados | 6 | 1.3.2 | Kevin | 21 | 27 | 21 | 27 | **0** | S1 | 13-oct a 20-oct |
| 1.3.4 | Tiempo real (WebSocket/STOMP) | 4 | 1.3.3 | Kevin | 27 | 31 | 27 | 31 | **0** | S2 | 21-oct a 26-oct |
| 1.3.5 | Errores y seguridad | 3 | 1.3.4 | Kevin | 31 | 34 | 31 | 34 | **0** | S2 | 27-oct a 29-oct |
| 1.4.1 | Base del frontend y datos simulados | 3 | 1.1.4, 1.2.3 | Juan Manuel | 17 | 20 | 18 | 21 | 1 | S1 | 7-oct a 9-oct |
| 1.4.2 | Login y registro | 3 | 1.4.1 | Juan Manuel | 20 | 23 | 21 | 24 | 1 | S1 | 12-oct a 14-oct |
| 1.4.3 | Mapa de Tuluá (Leaflet) | 3 | 1.4.2 | Juan Manuel | 23 | 26 | 24 | 27 | 1 | S1 | 15-oct a 19-oct |
| 1.4.4 | Crear alerta | 3 | 1.4.3 | Juan Manuel | 26 | 29 | 27 | 30 | 1 | S2 | 20-oct a 22-oct |
| 1.4.5 | Cliente en tiempo real | 3 | 1.4.4 | Juan Manuel | 29 | 32 | 31 | 34 | 2 | S2 | 23-oct a 27-oct |
| 1.5.1 | Integración frontend–backend | 5 | 1.2.4, 1.3.5, 1.4.5 | Kevin, Juan Manuel | 34 | 39 | 34 | 39 | **0** | S2 | 30-oct a 5-nov |
| 1.5.2 | Pruebas unitarias y de integración | 6 | 1.5.1 | Kevin | 39 | 45 | 39 | 45 | **0** | S2 | 6-nov a 13-nov |
| 1.5.3 | Corrección de defectos | 4 | 1.5.2 | Kevin | 45 | 49 | 45 | 49 | **0** | S3 | 16-nov a 19-nov |
| 1.5.4 | Integración continua (CI) | 3 | 1.5.2 | Juan Manuel | 45 | 48 | 46 | 49 | 1 | S3 | 16-nov a 18-nov |
| 1.6.1 | Configuración para la nube | 4 | 1.5.3, 1.5.4 | Kevin | 49 | 53 | 49 | 53 | **0** | S3 | 20-nov a 25-nov |
| 1.6.2 | Despliegue en la nube | 3 | 1.6.1 | Kevin | 53 | 56 | 53 | 56 | **0** | S3 | 26-nov a 30-nov |
| 1.6.3 | Documentación técnica y de gestión | 6 | 1.5.4 | Juan Manuel | 48 | 54 | 50 | 56 | 2 | S3 | 19-nov a 26-nov |
| 1.6.4 | Demo y sustentación | 4 | 1.6.2, 1.6.3 | Kevin, Juan Manuel | 56 | 60 | 56 | 60 | **0** | S3 | 1-dic a 4-dic |

Las actividades no críticas pueden retrasarse hasta su holgura sin mover la fecha de fin.

## 4. Red PERT

![Red PERT-CPM](img/pert_red.png)

La red se lee por carriles:

- **Backend (Kevin)** y **Frontend (Juan Manuel)** avanzan en paralelo desde el contrato de la API (1.2.3) hasta la integración (1.5.1). El frontend trabaja con datos simulados, así que no espera al backend.
- **Gestión (Gabriel)** corre en paralelo con el diseño durante el Sprint 1 y la validación con usuarios ocurre en el Sprint 2, mientras se termina el tiempo real.
- Después de las pruebas (1.5.2) el trabajo vuelve a dividirse: Kevin corrige defectos y prepara el despliegue mientras Juan Manuel monta la CI y la documentación.

## 5. Ruta crítica y holguras

- **Ruta crítica (14 de 26 actividades, 60 días):** 1.1.1 → 1.1.3 → 1.2.2 → 1.2.3 → 1.3.2 → 1.3.3 → 1.3.4 → 1.3.5 → 1.5.1 → 1.5.2 → 1.5.3 → 1.6.1 → 1.6.2 → 1.6.4.
- **Fin planificado:** día 60 (4-dic). La revisión del Sprint 3 es el día 65 (14-dic), así que el plan deja **5 días de colchón** de proyecto.
- **Caminos paralelos con holgura:**
  - Carril de frontend (1.4.1 a 1.4.5): 1 a 2 días.
  - Gestión (1.1.2 y 1.1.4): 2 y 3 días.
  - CI y documentación (1.5.4 y 1.6.3): 1 y 2 días.
- **Lectura:** la ruta crítica pasa por el backend porque su cadena (alertas, duplicados y tiempo real) es la más larga. Un retraso en Kevin mueve el fin del proyecto; un retraso de hasta un día en el frontend no.

## 6. Diagrama de Gantt

![Gantt con holguras](img/gantt.png)

Las barras rojas son la ruta crítica; la línea punteada después de cada barra gris o verde es su holgura hasta el fin más tardío (LF).

## 7. Plan frente a ejecución real

| Hito | Plan (día y fecha) | Real | Variación |
|---|---|---|---|
| Frontend con datos simulados (1.4.1 a 1.4.5) | día 32 (27-oct) | 19-oct | Adelantado |
| Backend funcional (1.3.1 a 1.3.5) | día 34 (29-oct) | 22-oct | Adelantado |
| Integración frontend–backend (1.5.1) | día 39 (5-nov) | Sprint 3 | Retrasada al Sprint 3 |
| Pruebas, corrección de defectos y CI (1.5.2 a 1.5.4) | día 49 (19-nov) | 14-dic (CI en GitHub Actions, 9 defectos corregidos en la primera integración) | Consumió el colchón de 5 días |
| Versión mejorada: flujo ciudadano en 3 pasos, panel del operador, cuadrantes, evidencias y mapa de calor (recupera el alcance del Acta) | No planificada en esta red (ver sección 8) | Desarrollada del 9 al 11-nov; integrada al repositorio el 14-dic (PR #8) | Ampliación dentro del Sprint 3 |
| Despliegue en la nube (1.6.2) | día 56 (30-nov) | Infraestructura lista (`render.yaml`, CI); la versión mejorada se despliega al fusionar el PR #8 | Dentro del límite del sprint |
| Demo y sustentación (1.6.4) | día 60 (4-dic) | 14-dic | Dentro del límite del sprint |

La construcción de backend y frontend terminó antes de lo planificado gracias al trabajo en paralelo. La integración, en cambio, se hizo en el Sprint 3: al conectar el frontend con el backend real aparecieron 8 defectos, y al desplegar en Render un noveno (ver `docs/QA.md`), y esa corrección consumió el colchón de 5 días.

En paralelo, durante el Sprint 3 Kevin reconstruyó el producto sobre un frontend rediseñado: backend nuevo con PostGIS, panel del operador y el flujo completo del ciudadano. Ese trabajo se hizo en local entre el 9 y el 11 de noviembre, pero se subió al repositorio el 14 de diciembre, de modo que el tablero y Git no lo mostraron durante casi un mes. Integrarlo exigió combinarlo con la CI, el Blueprint de Render y la documentación que el equipo había fusionado ese mismo día (PR #8). Lección: integrar en ramas cortas y subir cada día, aunque el trabajo no esté terminado.

Desde el Sprint 3 el equipo pasó de tres a dos personas, lo que concentró integración, pruebas y despliegue en Kevin y Juan Manuel.

## 8. Cambios de alcance frente al plan original

Tras el Sprint 2 el alcance se redujo para asegurar un MVP en tiempo real (primera tabla). En el Sprint 3, con el MVP integrado y probado, la versión mejorada recuperó la mayor parte de lo que el Acta pedía (segunda tabla).

**Ajustes tras el Sprint 2 (versión MVP):**

| Plan original | Entregado en el MVP | Tipo | Justificación |
|---|---|---|---|
| Modelo geoespacial con polígonos de cuadrantes policiales y cruce GPS–cuadrante | Mapa de Tuluá con Leaflet y ubicación por coordenadas | Reducción | Los polígonos (GeoJSON) eran el riesgo más alto del plan; el MVP se centró en el reporte y la alerta |
| Evidencia multimedia en el reporte | Reporte con categoría, descripción y ubicación | Reducción | Requería almacenamiento de archivos |
| Panel del operador y mapa de calor con actualización cada 60 s | Lista de incidentes activos de las últimas 24 horas en tiempo real | Reducción | Se priorizó la alerta en tiempo real para todos los usuarios |
| Pruebas de carga y latencia | Pruebas unitarias y de integración automatizadas | Ajuste | Las pruebas automatizadas protegen las reglas del negocio en cada cambio |
| — | Detección de reportes duplicados (misma categoría, 150 m, 30 min) | Ampliación | Evita alertas repetidas del mismo incidente |
| — | Integración continua (GitHub Actions) y despliegue con Docker en Render | Ampliación | Requisito de calidad y despliegue del Sprint 3 |

**Versión mejorada (Sprint 3, PR #8):**

| Requisito del Acta | Entregado | Tipo | Justificación |
|---|---|---|---|
| Autenticar ciudadanos y operadores | Dos roles. El ciudadano se registra con cédula, celular y consentimiento (Ley 1581), verifica el correo con un código y puede recuperar la contraseña; el operador tiene su propia vista | Recuperado y ampliado | Reportes trazables a una persona real; menos alertas falsas |
| Asignar el cuadrante automáticamente | 5 cuadrantes como polígonos PostGIS; cada alerta se asigna por ubicación | Recuperado (con plan B de R.03) | Los polígonos son **aproximados**, dibujados por el equipo, mientras la Policía no entregue los oficiales |
| Adjuntar evidencia (foto/audio) | Hasta 2 fotos, 1 video y 1 audio de 60 s por reporte; las fotos se comprimen en el celular | Recuperado | Se envían después de la alerta para no retrasarla (R.06, R.08) |
| Visualizar alertas en el panel en menos de 3 s | Panel del operador: indicadores del turno, cola, mapa con capa de calor y expediente; alerta en ≈ 90 ms en pruebas locales | Recuperado | Es el usuario que atiende las alertas; sin él el sistema no cierra el ciclo |
| Generar mapas de calor | Capa de calor en el mapa del panel, activable | Recuperado | Análisis por zonas para el operador |
| — | Estados Recibida → En revisión → Atendida (solo hacia adelante), radicado e historial del ciudadano | Ampliación | Seguimiento del caso para el ciudadano |
| Detección de duplicados (150 m, 30 min, mismo reporte) | Agrupación por cuadra: mismo tipo, ≤ 100 m y ≤ 20 min, **cada ciudadano conserva su radicado** y el estado se propaga a todos | Ajuste | Una cuadra es más precisa que 150 m; separar radicados permite avisar a cada reportante |
| — | Unidades en campo (patrullas y ambulancias en el mapa) | Excluido | Requiere integración con la Policía; el operador las gestiona por fuera |
| Integración con CAD 123 | No incluida | Excluido (restricción del Acta) | Sin acuerdo con la línea 123 |
