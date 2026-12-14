# Estructura de la sustentación — Sprint 3

**Tiempo:** 20 minutos más preguntas. Los minutos siguen el peso de cada criterio de la rúbrica. La presentación está en `docs/Presentacion_Sprint3.pptx` (17 diapositivas; las notas de cada una dicen quién la presenta). **Pendiente:** actualizar en el `.pptx` las diapositivas 2, 4, 6, 7, 8, 9, 15 y 16 con el contenido de esta tabla.

**Reparto:** Juan Manuel Pérez presenta producto, demo, métricas y cierre; Kevin Castillo Pérez presenta arquitectura, calidad y gestión.

| # | Diapositiva | Contenido | Fuente | Criterio | Min | Presenta |
|---|---|---|---|---|---|---|
| 1 | Portada | Radius Control: alertas ciudadanas en tiempo real para Tuluá; integrantes y roles | Hoja Equipo | — | 0,5 | Juan Manuel |
| 2 | Problema y solución | En Tuluá reportar depende de una llamada y el ciudadano no sabe qué pasó; Radius Control: reporte en 3 pasos con ubicación y evidencia, radicado, sala de monitoreo en tiempo real y agrupación por cuadra | `docs/PLANIFICACION.md` §8 | — | 1 | Juan Manuel |
| 3 | Sprint Goal del Sprint 3 | «Integrar, probar y desplegar el MVP en la nube para demostrarlo de punta a punta»; criterios de aceptación | Hoja Sprints | General | 1 | Juan Manuel |
| 4 | Arquitectura | Monolito modular (auth, alertas, incidentes, adjuntos, despacho, tiempo real), PostgreSQL + PostGIS (cuadrantes y agrupación), STOMP, nginx, Render; envío en dos fases para los 3 s | `docs/PLAN_BACKEND_Y_BD.md` | 2 | 1,5 | Kevin |
| 5 | **Demo en vivo** | Guion completo | `docs/DEMO.md` | 1 | 6 | Juan Manuel (Kevin maneja la ventana B) |
| 6 | Calidad | 14 pruebas automáticas (integración con PostGIS real + unitarias), prueba de punta a punta por nginx, CI en tres etapas, despliegue solo si pasa la CI | `docs/QA.md` §1–2 | 2 | 1 | Kevin |
| 7 | Defectos y deuda técnica | 16 defectos corregidos: 9 de la integración del MVP y 7 de la versión mejorada (uno lo detuvo la CI antes de llegar a `main`); deuda priorizada | `docs/QA.md` §3 y §5 | 2 | 1 | Kevin |
| 8 | Flujo de trabajo en Git | Ramas, PR #1 a #8 con CI, commits por cuenta y trazabilidad historia–PR | `docs/QA.md` §4; hoja Historias | 2 y 3 | 0,5 | Kevin |
| 9 | Velocidad histórica | Comprometido frente a completado: 34/29, 26/18, 76/76; promedio 41 pts. El salto del Sprint 3 se explica por la versión mejorada (HU-19 a HU-25, 42 pts), que recuperó el alcance del Acta | Hoja Sprints | 3 | 1 | Juan Manuel |
| 10 | Burndown del Sprint 3 | Ideal frente a real; la curva queda plana hasta el 14-dic porque la integración y la versión mejorada se subieron al final: cuello de botella y lección (ramas cortas, subida diaria) | Hoja Burndown S3 | 3 | 1 | Juan Manuel |
| 11 | Cumplimiento individual | Asignado, completado, cumplimiento y evidencia en Git por integrante | Hoja Integrantes | 3 | 1 | Juan Manuel |
| 12 | Desviaciones individuales | Causa y medida de cada desviación | Hoja Integrantes, columna Q | 3 | 0,5 | Juan Manuel |
| 13 | WBS | EDT 1.1–1.6 con 26 actividades y línea base | `docs/PLANIFICACION.md` §2 | 4 | 1 | Kevin |
| 14 | Red PERT y ruta crítica | 14 actividades críticas, 60 días, 5 días de colchón | `docs/PLANIFICACION.md` §3–5 | 4 | 1 | Kevin |
| 15 | Plan frente a real | Hitos planificados y reales, holgura consumida, cambios de alcance (reducción tras el Sprint 2 y recuperación del alcance del Acta en el Sprint 3) | `docs/PLANIFICACION.md` §7–8 | 4 | 1 | Kevin |
| 16 | Riesgos | Cierre de R.01–R.21 (R.03, R.08 y R.10 mitigados en el producto) y riesgos nuevos RN-01 a RN-14 | `docs/RIESGOS.md` | 4 | 0,5 | Kevin |
| 17 | Cierre | Lecciones aprendidas y siguientes pasos; preguntas | — | 5 | 0,5 | Juan Manuel |
| | | | | | **20** | |

## Reglas para el equipo

- **Cada integrante presenta al menos una sección** y debe poder responder preguntas técnicas de cualquier módulo (criterio 5 y riesgo RN-06). Preguntas de backend, pruebas y despliegue: Kevin; de frontend, métricas y documentación: Juan Manuel.
- **La demo va en el minuto 5–6**, no al final: si algo falla, queda tiempo para el plan B.
- **Una idea por diapositiva**, con la gráfica o la tabla como protagonista; el detalle queda en los documentos del repositorio.
- **Ensayo completo con cronómetro** al menos una vez, con la demo en el entorno desplegado.
