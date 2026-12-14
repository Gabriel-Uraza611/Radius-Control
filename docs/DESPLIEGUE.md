# Despliegue en Render

Radius Control se despliega en [Render](https://render.com) con el archivo `render.yaml` de la raíz del repositorio (un *Blueprint*). Render construye en la nube los mismos Dockerfile que usan `docker compose` y la CI, así que no hace falta Docker en tu equipo.

```
Navegador ──https──▶ radius-control-web   (nginx: sirve el frontend y reenvía /api y /ws)
                          │ https (URL pública del backend)
                          ▼
                     radius-control-api   (Spring Boot)
                          │ red privada de Render
                          ▼
                     radius-control-db    (PostgreSQL 16 + PostGIS)
```

Todo usa el plan gratuito y la región `virginia` (la más cercana a Colombia entre las que ofrece Render). Los tres recursos deben quedar en la misma región.

## 1. Antes de empezar

- **Rama.** Render despliega `main`.
- **Acceso al repositorio.** El repositorio es de la cuenta `JuanPerez27`. Render solo ve los repositorios donde su app de GitHub está instalada, y en una cuenta personal solo el dueño puede instalarla: se instala desde [github.com/apps/render/installations/new](https://github.com/apps/render/installations/new) con acceso solo a `Radius-Control`. Con eso, cada cambio fusionado en `main` se despliega solo.

## 2. Crear el Blueprint

1. Entra a [dashboard.render.com](https://dashboard.render.com) (puedes iniciar sesión con GitHub).
2. **New → Blueprint** y pulsa **Connect** junto al repositorio `Radius-Control`.
3. Escribe un nombre (por ejemplo `radius-control`), elige la rama `main` y deja **Blueprint Path** en `render.yaml`.
4. Render pide las dos variables que no están en el archivo. Escríbelas **sin barra final**:

   | Servicio | Variable | Valor |
   |---|---|---|
   | `radius-control-api` | `CORS_ALLOWED_ORIGINS` | `https://radius-control-web.onrender.com` |
   | `radius-control-web` | `BACKEND_URL` | `https://radius-control-api.onrender.com` |

   El resto se configura solo: `DATABASE_URL` sale de la base de datos y `JWT_SECRET` lo genera Render.
5. Revisa la lista de recursos y pulsa **Deploy Blueprint**. La primera vez tarda varios minutos: Render crea la base de datos y compila el backend (Maven) y el frontend (Vite).
6. **Confirma las URL reales.** Si el nombre ya estaba ocupado, Render agrega un sufijo (por ejemplo `radius-control-web-ab12.onrender.com`). En ese caso, corrige `CORS_ALLOWED_ORIGINS` en `radius-control-api` y `BACKEND_URL` en `radius-control-web` desde la pestaña **Environment** de cada servicio, y vuelve a desplegar ambos. Los cambios posteriores del Blueprint no tocan estas dos variables: se editan siempre desde el dashboard.

## 3. Verificar

1. Abre `https://radius-control-api.onrender.com/actuator/health` y espera a ver `{"status":"UP"}`.
2. Abre `https://radius-control-web.onrender.com`, regístrate, inicia sesión y crea una alerta haciendo clic en el mapa.
3. **Tiempo real:** abre la aplicación en otro navegador (o en una ventana de incógnito) con otro usuario. La alerta creada en uno debe aparecer en el otro sin recargar.
4. **Duplicados:** con el segundo usuario, reporta la misma categoría a menos de 150 m. El marcador debe pasar a mostrar 2 reportes.

## 4. Despliegue continuo (CI/CD)

Con la opción A o C, los servicios usan `autoDeployTrigger: checksPass`: cada cambio en la rama enlazada se despliega solo si la CI de GitHub Actions termina en verde. Si la CI falla, Render no despliega; desde el dashboard se puede lanzar un despliegue manual (**Manual Deploy**).

## 5. Límites del plan gratuito y la demo

- **Los servicios se duermen** tras 15 minutos sin tráfico (peticiones HTTP o mensajes de WebSocket). Despertar toma alrededor de un minuto, y el backend necesita además arrancar Java con 0,1 CPU, así que puede tardar un par de minutos más.
- **Antes de la sustentación** (5–10 minutos antes): abre `/actuator/health` del backend hasta ver `UP` y luego abre el frontend. Deja una pestaña de la aplicación abierta: los mensajes del WebSocket cuentan como tráfico y mantienen despiertos ambos servicios.
- **Horas gratis:** 750 horas de instancia al mes por workspace; un servicio dormido no consume horas.
- **Base de datos gratuita:** 1 GB, sin copias de seguridad y solo una por workspace. **Expira 30 días después de crearla**; después hay 14 días de gracia para pasarla a un plan de pago y luego Render la borra. Conviene crearla cerca de la fecha de la sustentación o usar otra base (sección 7).
- Los planes de pago no se duermen, por si se quiere evitar el arranque en frío durante la semana de la demo.

## 6. Problemas comunes

Los registros de cada servicio están en su pestaña **Logs**.

| Síntoma | Causa probable | Solución |
|---|---|---|
| El backend no arranca: `JWT secret must be at least 32 characters` | Se borró `JWT_SECRET` | Volver a crearla con un valor aleatorio de 32 caracteres o más |
| El backend no conecta a la base de datos | `DATABASE_URL` vacía o la base en otra región | Revisar la variable en **Environment**; la base y el backend deben estar en `virginia` |
| La migración falla en `CREATE EXTENSION postgis` | Permisos o extensión no disponible | Agregar tu IP en **Access Control** de la base, conectarte con el comando **PSQL** de su página, ejecutar `CREATE EXTENSION IF NOT EXISTS postgis;` y redesplegar el backend |
| 403 al iniciar sesión o el WebSocket no conecta | `CORS_ALLOWED_ORIGINS` no coincide con la URL del frontend | Debe ser exactamente `https://...onrender.com`, sin barra final |
| 502 o 504 en `/api` | Backend dormido o arrancando, o `BACKEND_URL` incorrecta | Esperar y recargar; en los Logs del frontend aparece `proxying /api and /ws to ...` con la URL usada |
| El frontend no arranca: `BACKEND_URL must start with http:// or https://` o `must not include a path` | `BACKEND_URL` mal escrita | Usar solo `https://<servicio>.onrender.com` |

## 7. Usar otra base de datos (Neon o Supabase)

El backend acepta cualquier PostgreSQL con PostGIS en la variable `DATABASE_URL`, con el formato `postgresql://usuario:clave@host:puerto/base?sslmode=require` (es el que entregan Neon y Supabase). Si la clave tiene caracteres especiales, deben ir codificados (por ejemplo `@` como `%40`).

1. Crea el proyecto en Neon o Supabase y copia la cadena de conexión (con `sslmode=require`).
2. En `render.yaml`, quita la sección `databases` y cambia el bloque `fromDatabase` de `DATABASE_URL` por `sync: false`.
3. Crea el Blueprint (o sincronízalo) y pega la cadena cuando Render la pida.

## 8. Ejecución local

No cambia: `docker compose up --build` con el `.env` basado en `.env.example`. El frontend recibe `BACKEND_URL=http://backend:8080` desde `docker-compose.yml`.

## 9. Pasar el despliegue a la versión mejorada

La versión mejorada (ciudadano con verificación de correo, panel del operador, agrupación por cuadra y evidencias) cambia el esquema de la base de datos. Se despliega con el mismo Blueprint, en este orden:

1. **Vaciar la base de datos vieja (una sola vez).** La base de Render tiene las tablas de la versión anterior y Flyway no acepta las migraciones nuevas sobre ellas. Solo contiene datos de prueba. En la página de `radius-control-db`, agrega tu IP en **Access Control**, conéctate con el comando **PSQL** y ejecuta:

   ```sql
   DROP SCHEMA public CASCADE;
   CREATE SCHEMA public;
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```

2. **Variables nuevas del backend** (`radius-control-api` → **Environment**). Las que el Blueprint marca con `sync: false` se escriben a mano:

   | Variable | Valor |
   |---|---|
   | `OPERATOR_PASSWORD` | Contraseña de la cuenta `operador@radiuscontrol.local` (mínimo 8 caracteres) |
   | `MAIL_HOST` | `smtp.gmail.com` |
   | `MAIL_USERNAME` | La cuenta de Gmail que enviará los códigos |
   | `MAIL_PASSWORD` | Una **contraseña de aplicación** de esa cuenta (Cuenta de Google → Seguridad → Contraseñas de aplicaciones), no la contraseña normal |
   | `MAIL_FROM` | Opcional, p. ej. `Radius Control <cuenta@gmail.com>` |

   Sin correo configurado la aplicación funciona, pero los usuarios nuevos no reciben el código de verificación. Las cuentas de demostración ya vienen verificadas (`docs/DEMO_VERSION_MEJORADA.md`).

3. **Fusionar el PR en `main`.** Con `autoDeployTrigger: checksPass`, Render despliega en cuanto la CI termina en verde. Si la CI ya pasó y no despliega, usa **Manual Deploy** en los dos servicios.

4. **Verificar:** `/actuator/health` responde `UP`; en la aplicación, inicia sesión como `laura.gomez@example.com` / `Ciudadano123` (ciudadana) y como el operador.

5. **Cuadrantes.** La migración V7 se aplica sola al arrancar. Los 5 cuadrantes vienen *aproximados*; cuando la Policía entregue los límites oficiales, el operador los carga en **Mapa de Cuadrantes** (`/operador/cuadrantes`): pega las coordenadas (una por línea, `latitud, longitud`) o el GeoJSON oficial, marca «límites oficiales» y guarda. Las alertas nuevas se asignan con la forma nueva sin redesplegar. Ojo: el paso 1 (vaciar la base) también borra los cuadrantes cargados.

**Límites de esta versión en el plan gratuito:** las evidencias (fotos, video, audio) se guardan en el disco temporal del servicio, así que se pierden en cada redespliegue o reinicio. Los datos de demostración se crean al primer arranque con la base vacía y sus horas son relativas a ese momento; para refrescarlos antes de la sustentación, repite el paso 1 y redespliega el backend.
