# Estructura de la sustentación — Sprint 3

**Tiempo:** 20 minutos más preguntas. Los minutos siguen el peso de cada criterio de la rúbrica. La presentación está en `docs/Presentacion_Sprint3.pptx` (17 diapositivas; las notas de cada una dicen quién la presenta).

**Reparto:** Juan Manuel Pérez presenta producto, demo, métricas y cierre; Kevin Castillo Pérez presenta arquitectura, calidad y gestión.

| # | Diapositiva | Contenido | Fuente | Criterio | Min | Presenta |
|---|---|---|---|---|---|---|
| 1 | Portada | Radius Control: alertas ciudadanas en tiempo real para Tuluá; integrantes y roles | Hoja Equipo | — | 0,5 | Juan Manuel |
| 2 | Problema y solución | Reportes de seguridad dispersos y duplicados; mapa colaborativo con agrupación automática | Guía del MVP | — | 1 | Juan Manuel |
| 3 | Sprint Goal del Sprint 3 | «Integrar, probar y desplegar el MVP en la nube para demostrarlo de punta a punta»; criterios de aceptación | Hoja Sprints | General | 1 | Juan Manuel |
| 4 | Arquitectura | Monolito modular (auth, alertas, tiempo real), PostgreSQL, STOMP, nginx, Render | `README.md` | 2 | 1,5 | Kevin |
| 5 | **Demo en vivo** | Guion completo | `docs/DEMO.md` | 1 | 6 | Juan Manuel (Kevin maneja la ventana B) |
| 6 | Calidad | Pruebas automáticas, CI en tres etapas, despliegue solo si pasa la CI | `docs/QA.md` §1–2 | 2 | 1 | Kevin |
| 7 | Defectos y deuda técnica | 9 defectos corregidos (8 de integración y 1 del despliegue); deuda priorizada | `docs/QA.md` §3 y §5 | 2 | 1 | Kevin |
| 8 | Flujo de trabajo en Git | Ramas, PR #1 a #4 con CI, commits por cuenta y trazabilidad historia–PR | `docs/QA.md` §4; hoja Historias | 2 y 3 | 0,5 | Kevin |
| 9 | Velocidad histórica | Comprometido frente a completado: 34/29, 26/18, 34/34; promedio 27 pts | Hoja Sprints | 3 | 1 | Juan Manuel |
| 10 | Burndown del Sprint 3 | Ideal frente a real; integración al final como cuello de botella | Hoja Burndown S3 | 3 | 1 | Juan Manuel |
| 11 | Cumplimiento individual | Asignado, completado, cumplimiento y evidencia en Git por integrante | Hoja Integrantes | 3 | 1 | Juan Manuel |
| 12 | Desviaciones individuales | Causa y medida de cada desviación | Hoja Integrantes, columna Q | 3 | 0,5 | Juan Manuel |
| 13 | WBS | EDT 1.1–1.6 con 26 actividades y línea base | `docs/PLANIFICACION.md` §1 | 4 | 1 | Kevin |
| 14 | Red PERT y ruta crítica | 14 actividades críticas, 60 días, 5 días de colchón | `docs/PLANIFICACION.md` §2–3 | 4 | 1 | Kevin |
| 15 | Plan frente a real | Hitos planificados y reales, holgura consumida, cambios de alcance | `docs/PLANIFICACION.md` §4–5 | 4 | 1 | Kevin |
| 16 | Riesgos | Cierre de R.01–R.21 y riesgos nuevos RN-01 a RN-10 | `docs/RIESGOS.md` | 4 | 0,5 | Kevin |
| 17 | Cierre | Lecciones aprendidas y siguientes pasos; preguntas | — | 5 | 0,5 | Juan Manuel |
| | | | | | **20** | |

## Reglas para el equipo

- **Cada integrante presenta al menos una sección** y debe poder responder preguntas técnicas de cualquier módulo (criterio 5 y riesgo RN-06). Preguntas de backend, pruebas y despliegue: Kevin; de frontend, métricas y documentación: Juan Manuel.
- **La demo va en el minuto 5–6**, no al final: si algo falla, queda tiempo para el plan B.
- **Una idea por diapositiva**, con la gráfica o la tabla como protagonista; el detalle queda en los documentos del repositorio.
- **Ensayo completo con cronómetro** al menos una vez, con la demo en el entorno desplegado.
