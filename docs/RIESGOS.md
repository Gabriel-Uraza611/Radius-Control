# Matriz de riesgos — Sprint 3

**Escala:** probabilidad (P) e impacto (I) de 1 (bajo) a 3 (alto). Nivel = P × I: 1–2 bajo, 3–4 medio, 6–9 alto.

**Estados:** abierto, mitigado (la acción ya redujo el nivel), transferido (lo asume un tercero) o cerrado (ya no puede ocurrir).

## 1. Riesgos de los sprints anteriores

> Completar con la matriz de los sprints 1 y 2: el estado actual de cada riesgo y la evidencia de cómo se trató.

| ID | Riesgo | P | I | Nivel | Acción tomada | Estado | Evidencia |
|---|---|---|---|---|---|---|---|
| R-01 | | | | | | | |
| R-02 | | | | | | | |

## 2. Riesgos nuevos de la etapa de estabilización

| ID | Riesgo | Causa | P | I | Nivel | Mitigación | Estado |
|---|---|---|---|---|---|---|---|
| RN-01 | **Caída del servicio en la nube durante la demo** | Plan gratuito de Render: los servicios se duermen tras 15 min sin tráfico y la base de datos caduca a los 30 días | 3 | 3 | 9 alto | Abrir la aplicación 10 min antes y dejar una pestaña abierta; crear la base de datos cerca de la sustentación; plan B: `docker compose up` local o base en Neon | Abierto |
| RN-02 | **Falla en vivo durante la demo** | Error no detectado o paso olvidado | 2 | 3 | 6 alto | CI con prueba de humo en cada PR; guion de demo ensayado; video de respaldo | Mitigado |
| RN-03 | **Acceso al repositorio para desplegar** | Render solo puede conectarse a un repositorio personal si el dueño instala su app | 2 | 3 | 6 alto | El dueño instala la app de Render; alternativas: enlace de despliegue público o fork (`docs/DESPLIEGUE.md`) | Abierto |
| RN-04 | **Exposición de datos personales (Ley 1581)** | Revelar quién reporta un incidente o filtrar credenciales | 1 | 3 | 3 medio | Los incidentes no incluyen datos del usuario (lo verifica `AlertFlowTest`); contraseñas con BCrypt; `JWT_SECRET` generado por Render; `.env` fuera del repositorio | Mitigado |
| RN-05 | **Latencia en la integración en tiempo real** | WebSocket a través de nginx y https; arranque en frío del backend | 2 | 2 | 4 medio | Tiempos de espera de 180 s (API) y 3600 s (WebSocket); reconexión automática del cliente STOMP cada 3 s | Mitigado |
| RN-06 | **Conocimiento concentrado en pocos integrantes** | La mayoría de commits son de pocas cuentas | 3 | 2 | 6 alto | Reparto de la sustentación por módulos; revisión cruzada de PRs; sesión de explicación de la arquitectura | Abierto |
| RN-07 | **Reportes falsos o spam** | No hay límite de peticiones por usuario | 2 | 2 | 4 medio | Un usuario no puede sumar dos veces al mismo incidente (`UNIQUE`); falta límite por minuto (DT-1 en `docs/QA.md`) | Abierto |
| RN-08 | **Deuda técnica acumulada** | Funcionalidades priorizadas sobre pruebas y refactorización | 2 | 2 | 4 medio | Registro y priorización de la deuda (`docs/QA.md`, sección 5); 27 pruebas automáticas en la CI | Mitigado |
| RN-09 | **Regresiones al integrar cambios** | Cambios directos en `main` sin pruebas | 2 | 2 | 4 medio | CI obligatoria en cada PR; falta proteger `main` (DT-3) | Mitigado |
| RN-10 | **Secretos publicados en el repositorio** | Subir `.env` o claves por error | 1 | 3 | 3 medio | `.env` en `.gitignore`; `.env.example` sin secretos; el backend no arranca sin un `JWT_SECRET` válido | Mitigado |

## 3. Resumen

| Nivel | Abiertos | Mitigados |
|---|---|---|
| Alto | RN-01, RN-03, RN-06 | RN-02 |
| Medio | RN-07 | RN-04, RN-05, RN-08, RN-09, RN-10 |

Los tres riesgos altos que siguen abiertos dependen de acciones del equipo antes de la sustentación: desplegar con acceso al repositorio, calentar el servicio antes de la demo y repartir la presentación por módulos.
