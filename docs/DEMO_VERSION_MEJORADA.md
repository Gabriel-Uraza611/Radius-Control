# Radius Control Tuluá — Guía de demostración

## 1. Levantar todo

```bash
cp .env.example .env        # completar JWT_SECRET y OPERATOR_PASSWORD (DEMO_DATA=true ya viene activo)
docker compose up --build -d
# El frontend queda en http://localhost (nginx). Para desarrollo: cd frontend && npm install && npm run dev
```

| Servicio | URL |
|---|---|
| Aplicación (frontend) | http://localhost (o http://localhost:5173 con npm run dev) |
| API (backend) | http://localhost:8080 |
| Bandeja de correo (Mailpit) | http://localhost:8025 |

Para **regenerar los datos de demostración** (las horas son relativas al primer arranque):

```bash
docker compose down -v && docker compose up -d
```

## 2. Cuentas

| Rol | Usuario (correo o cédula) | Contraseña | Notas |
|---|---|---|---|
| Operador (sala C4) | `operador@radiuscontrol.local` | la de `OPERATOR_PASSWORD` en `.env` | Entra a `/operador` |
| Ciudadana | `laura.gomez@example.com` · `1116234567` | `Ciudadano123` | 3 reportes, uno agrupado con otros |
| Ciudadano | `andres.mejia@example.com` · `1116345678` | `Ciudadano123` | |
| Ciudadana | `carolina.restrepo@example.com` · `1116456789` | `Ciudadano123` | |
| Ciudadano | `julian.velez@example.com` · `94371234` | `Ciudadano123` | |
| Ciudadana | `maria.ocampo@example.com` · `1116567890` | `Ciudadano123` | |
| Ciudadano **sin verificar** | `santiago.arango@example.com` · `1116678901` | `Ciudadano123` | Para mostrar la verificación por correo: "Reenviar código" y ver el código en Mailpit |

## 3. Qué hay cargado

11 incidentes y 15 radicados:

- **Recibidos:** cable caído en el Centro (2 reportes agrupados), robo en La Victoria (**3 reportes agrupados**), árbol caído en Maracaibo.
- **En revisión:** accidente en Sajonia (despachado, con bitácora), emergencia médica en Céspedes, persona sospechosa en el Centro.
- **Atendidos:** riña, emergencia médica, choque leve, hurto a mano armada (2 reportes) y semáforo dañado (ayer).
- Evidencias de ejemplo (foto y audio) en varios radicados.

## 4. Guion sugerido para la presentación

1. **Registro:** crear una cuenta nueva → el código llega a Mailpit → verificar.
2. **Reporte ciudadano:** Reportar → tipo y urgencia → ubicación (GPS o mover el mapa) → descripción y foto → Enviar.
   La confirmación aparece en menos de 1 s (el backend registra en el log `Alerta RC-xxx recibida N ms después del envío`).
3. **Panel del operador** (en otra ventana): la alerta aparece sola, resaltada, con aviso.
4. **Agrupación:** reportar el mismo tipo de incidente a menos de 100 m → otro radicado, pero en el panel queda **1 incidente con N reportes**.
5. **Estados:** En revisión → Atendida (no se puede saltar ni retroceder). El ciudadano ve el cambio en vivo en *Historial* o en la confirmación.
6. **Separar:** si un reporte agrupado no corresponde, el operador lo separa en su propio incidente.
