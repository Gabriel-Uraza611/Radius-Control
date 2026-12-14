# Planificación — WBS y PERT-CPM (versión preliminar)

> **Fuentes:** la línea base de duraciones sale de la guía del MVP (`RADIUS_CONTROL_MVP_GUIA.md`, fases B0–B6 y F0–F5); las fechas y responsables reales salen del historial de Git. Falta completar con datos del equipo: fechas de cada sprint, puntos de historia y estimaciones optimista/pesimista (sección 6).

## 1. WBS / EDT

```mermaid
flowchart TD
  P["1. Radius Control"]
  P --> G["1.1 Gestión del proyecto"]
  P --> B["1.2 Backend"]
  P --> F["1.3 Frontend"]
  P --> Q["1.4 Calidad"]
  P --> D["1.5 Despliegue"]
  P --> C["1.6 Cierre"]
  G --> G1["1.1.1 Planificación de sprints"]
  G --> G2["1.1.2 Seguimiento: burndown y velocidad"]
  G --> G3["1.1.3 Gestión de riesgos"]
  B --> B1["1.2.1 Base y persistencia (B0–B1)"]
  B --> B2["1.2.2 Autenticación JWT (B2)"]
  B --> B3["1.2.3 Alertas e incidentes con detección de duplicados (B3)"]
  B --> B4["1.2.4 Tiempo real STOMP (B4)"]
  B --> B5["1.2.5 Manejo de errores y seguridad (B5)"]
  B --> B6["1.2.6 Imagen Docker (B6)"]
  F --> F1["1.3.1 Base del proyecto (F0)"]
  F --> F2["1.3.2 Login y registro (F1)"]
  F --> F3["1.3.3 Mapa (F2)"]
  F --> F4["1.3.4 Crear alerta (F3)"]
  F --> F5["1.3.5 Tiempo real (F4)"]
  F --> F6["1.3.6 Docker e integración (F5)"]
  Q --> Q1["1.4.1 Pruebas unitarias e integración"]
  Q --> Q2["1.4.2 Corrección de defectos de integración"]
  Q --> Q3["1.4.3 Integración continua"]
  D --> D1["1.5.1 Docker Compose"]
  D --> D2["1.5.2 Configuración para Render"]
  D --> D3["1.5.3 Despliegue en Render"]
  C --> C1["1.6.1 Demo de punta a punta"]
  C --> C2["1.6.2 Documentación"]
  C --> C3["1.6.3 Sustentación"]
```

## 2. Actividades, dependencias y avance real

| ID | Actividad | Predecesoras | Duración base (guía) | Fecha real (Git) | Responsable (Git) | Estado |
|---|---|---|---|---|---|---|
| A | B0 Esqueleto, Docker y base de datos | — | 20 min | 19-oct | Gabriel | Terminada |
| B | B1 Usuarios y migración | A | 20 min | 19-oct | Gabriel | Terminada |
| C | B2 Autenticación JWT | B | 40 min | 22-oct | Gabriel | Terminada |
| D | B3 Alertas y detección de duplicados | C | 50 min | 22-oct | Gabriel | Terminada |
| E | B4 Tiempo real | D | 40 min | 22-oct | Gabriel | Terminada |
| F | B5 Errores, seguridad y pruebas | E | 20 min | 22-oct; pruebas el 14-dic | Gabriel; JuanPerez27 | Terminada en el Sprint 3 |
| G | B6 Imagen Docker del backend | F | 15 min | 22-oct; corregida el 14-dic | Gabriel; JuanPerez27 | Terminada en el Sprint 3 |
| H | F0 Base del frontend | — | 15 min | 19-oct | TrxDP | Terminada |
| I | F1 Login y registro | H | 30 min | 19-oct | TrxDP | Terminada |
| J | F2 Mapa | I | 25 min | 19-oct | TrxDP | Terminada |
| K | F3 Crear alerta | J | 30 min | 19-oct | TrxDP | Terminada |
| L | F4 Tiempo real | K | 30 min | 19-oct | TrxDP | Terminada |
| M | F5 Integración frontend–backend y Docker | G, L | 30 min | 14-dic | JuanPerez27 | Terminada en el Sprint 3 |
| N | Pruebas y corrección de defectos | M | — | 14-dic (PR #1) | JuanPerez27 | Terminada |
| O | Integración continua | N | — | 14-dic (PR #1) | JuanPerez27 | Terminada |
| P | Configuración para Render | O | — | 14-dic (PR #2) | JuanPerez27 | Terminada |
| X | Acceso del repositorio en Render | — | — | — | Dueño del repositorio | Pendiente |
| Q | Despliegue en Render | P, X | — | — | Por definir | Pendiente |
| S | Documentos de gestión (métricas, riesgos, PERT) | Datos del equipo | — | En curso | Por definir | En curso |
| R | Demo de punta a punta y sustentación | Q, S | — | — | Equipo | Pendiente |

El frontend se construyó el 19-oct contra un servidor simulado (`mockServer`), así que no dependía del backend hasta la integración (M).

## 3. Red PERT y ruta crítica

```mermaid
flowchart LR
  A[A B0 20] --> B[B B1 20] --> C[C B2 40] --> D[D B3 50] --> E[E B4 40] --> F[F B5 20] --> G[G B6 15] --> M[M F5 30]
  H[H F0 15] --> I[I F1 30] --> J[J F2 25] --> K[K F3 30] --> L[L F4 30] --> M
  M --> N[N Pruebas] --> O[O CI] --> P[P Config. Render] --> Q[Q Despliegue]
  X[X Acceso al repo] --> Q
  Q --> R[R Demo y sustentación]
  S[S Documentos de gestión] --> R
  classDef critica fill:#fde2e2,stroke:#c0392b,stroke-width:2px
  class A,B,C,D,E,F,G,M,N,O,P,Q,R critica
```

**Cálculo con la línea base de la guía (minutos):**

| Camino | Duración | Holgura |
|---|---|---|
| A → B → C → D → E → F → G → M (backend) | 20 + 20 + 40 + 50 + 40 + 20 + 15 + 30 = **235** | 0: **ruta crítica** |
| H → I → J → K → L → M (frontend) | 15 + 30 + 25 + 30 + 30 + 30 = 160 | 75 min |

- **Ruta crítica del producto:** todo el backend, de B0 a B6, más la integración F5. Un retraso en cualquier fase del backend retrasa la integración; el frontend tenía 75 minutos de holgura.
- **Holgura consumida:** las fases B5 (pruebas) y B6 (Docker) quedaron incompletas en octubre y la integración real (M) no se hizo hasta el 14-dic. Ese retraso consumió la holgura del proyecto y empujó al Sprint 3 la corrección de 8 defectos de integración (`docs/QA.md`, sección 3).
- **Ruta crítica actual (cierre):** P → Q → R. El despliegue (Q) depende además del acceso al repositorio (X), que hoy es la restricción principal para la demo.

## 4. Cambios de alcance después del Sprint 2

> Confirmar con el equipo y completar la justificación.

| Cambio | Tipo | Justificación |
|---|---|---|
| Mapa con Leaflet (OpenStreetMap) en vez de Google Maps | Ajuste | Sin API key ni costos por uso; misma funcionalidad para el MVP |
| Pruebas automatizadas, CI/CD y despliegue en la nube | Ampliación | Requisito de la rúbrica del Sprint 3 (calidad y despliegue) |
| Corrección de 8 defectos de integración | Reprogramación | Detectados al conectar el frontend con el backend real (ver `docs/QA.md`) |
| Cuadrantes policiales, panel de operador, mapa de calor, evidencia multimedia, notificaciones push | Fuera de alcance (sin cambio) | Definidos como posteriores al MVP en la guía |

## 5. Avance real frente al planificado

| Hito | Plan | Real | Estado |
|---|---|---|---|
| Backend funcional (B0–B4) | Sprint __ | 22-oct | Cumplido |
| Frontend funcional con datos simulados (F0–F4) | Sprint __ | 19-oct | Cumplido |
| Integración frontend–backend real (F5) | Sprint __ | 14-dic | Cumplido con retraso |
| Pruebas automatizadas y CI | Sprint 3 | 14-dic | Cumplido |
| Despliegue en entorno accesible | Sprint 3 | Pendiente | En riesgo (RN-03) |
| Demo de punta a punta en la nube | Sprint 3 | Pendiente | Pendiente |

## 6. Datos pendientes del equipo

- Fechas de inicio y fin de cada sprint, para ubicar los hitos de la sección 5.
- Estimaciones optimista, probable y pesimista por actividad, para calcular la duración PERT: (o + 4m + p) / 6.
- Horas planificadas y reales, si se quiere calcular el valor ganado (PV, EV, AC).
