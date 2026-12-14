# Estructura de la sustentación — Sprint 3

**Tiempo:** 20 minutos más preguntas. Los minutos siguen el peso de cada criterio de la rúbrica. La presentación está en `docs/Presentacion_Sprint3.pptx` (23 diapositivas, visual: pantallazos de la aplicación funcionando y gráficas nativas editables; cada diapositiva lleva arriba a la derecha el criterio de la rúbrica que cubre y en las notas dice quién la presenta y qué decir).

**Reparto:** presentan los dos integrantes del Sprint 3 (Gabriel Uraza salió del equipo al terminar el Sprint 2). Juan Manuel Pérez presenta producto, demo, métricas y cierre; Kevin Castillo Pérez presenta arquitectura, calidad y gestión. Qué decir en cada diapositiva y los cambios de turno: `docs/GUION_SUSTENTACION.md`.

| # | Diapositiva | Qué muestra | Fuente | Criterio | Min | Presenta |
|---|---|---|---|---|---|---|
| 1 | Portada | Nombre, equipo y roles; pantallazos del panel y del celular; enlace a la app desplegada | Hoja Equipo | — | 0,5 | Juan Manuel |
| 2 | Del problema a la solución | Hoy (llamada, ubicación de palabra, sin seguimiento) frente a Radius Control (3 pasos, < 3 s, radicado) | `docs/PLANIFICACION.md` §8 | — | 1 | Juan Manuel |
| 3 | Sprint Goal del Sprint 3 | Objetivo y 4 criterios de aceptación: integrado, probado, desplegado, demostrable | Hoja Sprints | General | 1 | Juan Manuel |
| 4 | Arquitectura | Diagrama: clientes → nginx/React → Spring Boot (7 módulos) → PostgreSQL + PostGIS; WebSocket en vivo; PR → CI → Docker → Render | `docs/PLAN_BACKEND_Y_BD.md` | 2 | 1,5 | Kevin |
| 5 | **Demo de punta a punta** | Divisor con las cuentas de demo; demo en vivo | `docs/DEMO.md` | 1 | 6 | Juan Manuel (Kevin maneja la ventana del operador) |
| 6 | El ciudadano reporta en 3 pasos | 4 pantallazos del celular: tipo y urgencia, ubicación y evidencia, revisión, radicado | Aplicación | 1 | (respaldo) | Juan Manuel |
| 7 | El operador lo ve en tiempo real | Pantallazo del panel con 4 zonas numeradas | Aplicación | 1 | (respaldo) | Juan Manuel |
| 8 | El ciudadano ve el estado en vivo | Despacho del operador → estado e historial en el celular; Recibida → En revisión → Atendida | Aplicación | 1 | (respaldo) | Juan Manuel |
| 9 | La alerta llega en menos de 3 s | ≈ 90 ms al servidor y 168 ms a la confirmación (pruebas locales) frente a 3 000 ms; envío en dos fases | `docs/QA.md` §1 | 1 | 0,5 | Kevin |
| 10 | Un mismo hecho, un solo caso | Agrupación por cuadra (mismo tipo, ≤ 100 m, ≤ 20 min) con el expediente de 3 reportes | `docs/PLANIFICACION.md` §8 | 1 | 0,5 | Kevin |
| 11 | Cuadrantes listos para los límites oficiales | Pantalla Mapa de Cuadrantes; plan B del riesgo R.03 | `docs/DESPLIEGUE.md` §9 | 1 y 4 | 0,5 | Kevin |
| 12 | Calidad | 14 pruebas, CI en 3 etapas, prueba de punta a punta 7/7; pantallazo de GitHub Actions | `docs/QA.md` §1–2 | 2 | 1 | Kevin |
| 13 | Defectos y deuda técnica | 16 defectos (9 + 7), 2 detenidos por la CI; deuda por prioridad (1 alta, 5 media, 4 baja) | `docs/QA.md` §3 y §5 | 2 | 1 | Kevin |
| 14 | Flujo de trabajo en Git | Rama → PR → CI → merge → despliegue; PR #1 a #8; commits por cuenta | `docs/QA.md` §4; hoja Equipo | 2 y 3 | 0,5 | Kevin |
| 15 | Velocidad del equipo | Comprometido frente a completado: 34/29, 26/18, 76/76; promedio 41 | Hoja Sprints | 3 | 1 | Juan Manuel |
| 16 | Burndown del Sprint 3 | Ideal frente a real; curva plana hasta el 14-dic y la lección | Hoja Burndown S3 | 3 | 1 | Juan Manuel |
| 17 | Cumplimiento por integrante | Cumplimiento y evidencia en Git por integrante; puntos completados / asignados | Hoja Integrantes | 3 | 1 | Juan Manuel |
| 18 | Desviaciones y qué hicimos | Causa y medida por integrante | Hoja Integrantes | 3 | 0,5 | Juan Manuel |
| 19 | WBS | 6 entregables y 26 actividades | `docs/PLANIFICACION.md` §2 | 4 | 1 | Kevin |
| 20 | Red PERT y ruta crítica | Red completa; 14 críticas, 60 días, 5 de colchón | `docs/PLANIFICACION.md` §3–5 | 4 | 1 | Kevin |
| 21 | Plan frente a lo real | Hitos plan/real con su estado; cambios de alcance | `docs/PLANIFICACION.md` §7–8 | 4 | 1 | Kevin |
| 22 | Riesgos | Matriz de RN-01 a RN-14 y balance de R.01–R.21 (4 cerrados, 11 mitigados, 3 materializados, 3 abiertos) | `docs/RIESGOS.md` | 4 | 0,5 | Kevin |
| 23 | Cierre | Lecciones, siguientes pasos y preguntas | — | 5 | 0,5 | Juan Manuel |
| | | | | | **20** | |

Las diapositivas 6 a 8 son el respaldo de la demo: si la demo en vivo funciona, se pasan en segundos; si la nube falla, se narra el recorrido sobre ellas.

## Reglas para el equipo

- **Cada integrante presenta al menos una sección** y debe poder responder preguntas técnicas de cualquier módulo (criterio 5 y riesgo RN-06). Preguntas de backend, pruebas y despliegue: Kevin; de frontend, métricas y documentación: Juan Manuel.
- **La demo va en el minuto 5–6**, no al final: si algo falla, queda tiempo para el plan B.
- **Una idea por diapositiva**, con la gráfica o la tabla como protagonista; el detalle queda en los documentos del repositorio.
- **Ensayo completo con cronómetro** al menos una vez, con la demo en el entorno desplegado.
