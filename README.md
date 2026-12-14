# Radius Control

Plataforma de alertas ciudadanas de seguridad para Tuluá. Los ciudadanos reportan incidentes haciendo clic en un mapa, los reportes llegan **en tiempo real** a todos los usuarios conectados y los reportes repetidos del mismo hecho se **agrupan automáticamente** en un solo incidente.

[![CI](https://github.com/JuanPerez27/Radius-Control/actions/workflows/ci.yml/badge.svg)](https://github.com/JuanPerez27/Radius-Control/actions/workflows/ci.yml)

**Demo desplegada:** https://radius-control-web.onrender.com (plan gratuito: la primera carga puede tardar hasta un minuto).

## Funcionalidades

- Registro e inicio de sesión con JWT; contraseñas cifradas con BCrypt.
- Mapa de Tuluá (Leaflet + OpenStreetMap) con los incidentes de las últimas 24 horas.
- Reporte de incidentes por categoría: robo, agresión, sospechoso, vandalismo u otro.
- Difusión en tiempo real por WebSocket (STOMP) a todos los usuarios conectados.
- Detección de duplicados: misma categoría, a menos de 150 m y dentro de 30 minutos se suman al mismo incidente; un usuario no puede reportar dos veces el mismo.
- Privacidad (Ley 1581): el mapa nunca muestra quién reportó.

## Arquitectura

```mermaid
flowchart LR
  U[Navegador<br/>React + Leaflet] -- HTTPS --> W[Frontend<br/>nginx]
  W -- /api REST --> A[Backend<br/>Spring Boot]
  W -- /ws STOMP --> A
  A -- JPA + Flyway --> D[(PostgreSQL 16<br/>PostGIS)]
```

| Capa | Tecnología |
|---|---|
| Backend | Kotlin 2, Spring Boot 3.3, Java 21, Maven; monolito modular (`auth`, `user`, `alert`, `realtime`, `shared`) |
| Seguridad | Spring Security + JWT |
| Tiempo real | Spring WebSocket + STOMP (broker en memoria) |
| Base de datos | PostgreSQL 16 con PostGIS; migraciones con Flyway |
| Frontend | React + TypeScript + Vite, Leaflet, `@stomp/stompjs` |
| Infraestructura | Docker, Docker Compose, GitHub Actions, Render |

### API

| Método | Ruta | Autenticación | Descripción |
|---|---|---|---|
| POST | `/api/auth/register` | No | Crea un usuario y devuelve el token |
| POST | `/api/auth/login` | No | Devuelve el token |
| GET | `/api/auth/me` | Sí | Usuario actual |
| POST | `/api/alerts` | Sí | Reporta un incidente; `merged: true` si se sumó a uno existente |
| GET | `/api/incidents/active` | Sí | Incidentes de las últimas 24 horas |
| STOMP | `/ws` → `/topic/incidents` | Sí (token en la conexión) | Eventos `CREATED` y `UPDATED` |

## Ejecutar en local

**Requisito:** Docker con Docker Compose.

```bash
cp .env.example .env          # y poner un JWT_SECRET de al menos 32 caracteres
docker compose up --build
```

Abrir http://localhost.

### Desarrollo sin Docker para el frontend

```bash
cd frontend
npm ci
npm run dev                   # http://localhost:5173, con proxy hacia el backend en :8080
```

Con `VITE_USE_MOCK=true` en `frontend/.env` el frontend funciona sin backend, con datos simulados.

## Pruebas

```bash
cd backend
./mvnw verify
```

29 pruebas: 16 unitarias y 13 de integración contra PostgreSQL + PostGIS real con Testcontainers (requieren Docker; sin Docker se omiten). La CI ejecuta además la compilación del frontend y una prueba de humo de todo el sistema con Docker Compose en cada pull request. Detalle en [`docs/QA.md`](docs/QA.md).

## Despliegue

Render con el Blueprint [`render.yaml`](render.yaml): base de datos, backend y frontend en el plan gratuito; solo se despliega lo que pasa la CI. Paso a paso en [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md).

## Documentación del proyecto

| Documento | Contenido |
|---|---|
| [`docs/QA.md`](docs/QA.md) | Pruebas, CI, defectos corregidos y deuda técnica |
| [`docs/RIESGOS.md`](docs/RIESGOS.md) | Matriz de riesgos |
| [`docs/PLANIFICACION.md`](docs/PLANIFICACION.md) | WBS, PERT-CPM, cambios de alcance y avance real |
| [`docs/Metricas_Sprint3.xlsx`](docs/Metricas_Sprint3.xlsx) | Velocidad, burndown y cumplimiento por integrante |
| [`docs/DEMO.md`](docs/DEMO.md) | Guion de la demo de punta a punta |
| [`docs/PRESENTACION.md`](docs/PRESENTACION.md) | Estructura de la sustentación |
| [`RADIUS_CONTROL_MVP_GUIA.md`](RADIUS_CONTROL_MVP_GUIA.md) | Guía original de construcción del MVP |

## Equipo

| Integrante | Rol | GitHub |
|---|---|---|
| Kevin Castillo Pérez | Backend / GIS | [@TrxDP](https://github.com/TrxDP) |
| Juan Manuel Pérez | Frontend / UX, integración y documentación | [@JuanPerez27](https://github.com/JuanPerez27) |
| Gabriel Uraza (sprints 1 y 2) | Líder, arquitectura y QA | [@Gabriel-Uraza611](https://github.com/Gabriel-Uraza611) |

La mayoría de los commits de la cuenta `Gabriel-Uraza611` los hizo Kevin: la cuenta quedó vinculada en su computador.
