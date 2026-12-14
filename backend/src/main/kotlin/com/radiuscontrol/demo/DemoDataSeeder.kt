package com.radiuscontrol.demo

import com.radiuscontrol.alert.AlertStatus
import com.radiuscontrol.alert.AttachmentKind
import com.radiuscontrol.alert.IncidentType
import com.radiuscontrol.alert.LocationSource
import com.radiuscontrol.alert.Urgency
import com.radiuscontrol.attachment.FileStorage
import com.radiuscontrol.geo.QuadrantRepository
import com.radiuscontrol.user.Role
import com.radiuscontrol.user.User
import com.radiuscontrol.user.UserRepository
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.core.annotation.Order
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Component
import org.springframework.transaction.annotation.Transactional
import java.awt.Color
import java.awt.Font
import java.awt.GradientPaint
import java.awt.RenderingHints
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.time.OffsetDateTime
import java.util.UUID
import javax.imageio.ImageIO
import kotlin.math.PI
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * DATOS DE DEMOSTRACIÓN (solo con DEMO_DATA=true y si la base no tiene alertas).
 *
 * Crea 6 ciudadanos (5 verificados + 1 sin verificar) y ~15 radicados en 11 incidentes con estados
 * Recibida / En revisión / Atendida, reportes agrupados por cuadra, despachos, bitácora y evidencias.
 * Las horas son relativas al momento del arranque. Para regenerarlos: `docker compose down -v` y volver a subir.
 */
@Component
@Order(2)
@ConditionalOnProperty(name = ["app.demo-data.enabled"], havingValue = "true")
class DemoDataSeeder(
    private val jdbc: JdbcTemplate,
    private val users: UserRepository,
    private val encoder: PasswordEncoder,
    private val quadrants: QuadrantRepository,
    private val storage: FileStorage,
    @Value("\${app.demo-data.citizen-password}") private val citizenPassword: String,
    @Value("\${app.operator.email}") private val operatorEmail: String
) : ApplicationRunner {

    private val log = LoggerFactory.getLogger(javaClass)

    private data class Citizen(val key: String, val name: String, val doc: String, val email: String, val phone: String, val verified: Boolean = true)

    private val citizens = listOf(
        Citizen("laura", "Laura Gómez Ríos", "1116234567", "laura.gomez@example.com", "3001234567"),
        Citizen("andres", "Andrés Felipe Mejía", "1116345678", "andres.mejia@example.com", "3012345678"),
        Citizen("carolina", "Carolina Restrepo Díaz", "1116456789", "carolina.restrepo@example.com", "3023456789"),
        Citizen("julian", "Julián Andrés Vélez", "94371234", "julian.velez@example.com", "3104567890"),
        Citizen("maria", "María Fernanda Ocampo", "1116567890", "maria.ocampo@example.com", "3155678901"),
        Citizen("santiago", "Santiago Arango Pérez", "1116678901", "santiago.arango@example.com", "3176789012", verified = false)
    )

    private data class Report(
        val citizen: String, val minutesAgo: Int, val urgency: Urgency, val lat: Double, val lng: Double,
        val description: String, val address: String, val reference: String?, val source: LocationSource,
        val accuracy: Double? = null, val photo: Boolean = false, val audioSec: Int? = null
    )

    private data class Incident(
        val type: IncidentType, val status: AlertStatus, val reports: List<Report>,
        /** minutos atrás en que pasó a EN_REVISION y a ATENDIDA */
        val reviewAgo: Int? = null, val attendedAgo: Int? = null,
        val dispatchAgo: Int? = null, val logs: List<Pair<Int, String>> = emptyList(), val notify: String? = null
    )

    private val incidents = listOf(
        // ---------------- Abiertos ----------------
        Incident(
            IncidentType.RIESGO_VIA, AlertStatus.RECIBIDA, listOf(
                Report("laura", 4, Urgency.ALTA, 4.0847, -76.1954,
                    "Presencia de cableado primario caído con chisporroteo activo en la acera peatonal frente a la tienda comunal. Riesgo de descarga.",
                    "Carrera 26 # 27-14, Barrio Centro, Tuluá", "Centro", LocationSource.GPS, 4.0, photo = true, audioSec = 18),
                Report("andres", 2, Urgency.MEDIA, 4.0849, -76.1951,
                    "Cable de energía en el piso echando chispas, la gente pasa muy cerca.",
                    "Carrera 26 con Calle 27, Centro, Tuluá", null, LocationSource.MAPA)
            )
        ),
        Incident(
            IncidentType.INSEGURIDAD, AlertStatus.RECIBIDA, listOf(
                Report("maria", 9, Urgency.ALTA, 4.0985, -76.1962,
                    "Dos hombres en moto robaron a una señora frente a la panadería y huyeron hacia el norte.",
                    "Calle 40 con Carrera 24, La Victoria, Tuluá", "La Victoria", LocationSource.GPS, 6.0, photo = true),
                Report("julian", 7, Urgency.ALTA, 4.0987, -76.1959,
                    "Acaban de robar a una mujer, los ladrones iban en una moto roja sin placa.",
                    "Calle 40 # 24-30, La Victoria, Tuluá", null, LocationSource.GPS, 9.0),
                Report("carolina", 6, Urgency.MEDIA, 4.0983, -76.1965,
                    "Escuché gritos y vi a dos personas en moto saliendo muy rápido de la cuadra.",
                    "Carrera 24 # 39-80, La Victoria, Tuluá", "La Victoria", LocationSource.MAPA)
            )
        ),
        Incident(
            IncidentType.ACCIDENTE_VIAL, AlertStatus.EN_REVISION, listOf(
                Report("carolina", 14, Urgency.ALTA, 4.0868, -76.2085,
                    "Choque entre dos carros y una moto en el cruce. El motociclista está en el piso.",
                    "Calle 25 con Carrera 40, Sajonia, Tuluá", "Sajonia", LocationSource.GPS, 6.0, photo = true)
            ),
            reviewAgo = 11, dispatchAgo = 11,
            logs = listOf(10 to "Agente de tránsito confirma 1 lesionado. Ambulancia solicitada a la red hospitalaria.")
        ),
        Incident(
            IncidentType.EMERGENCIA_MEDICA, AlertStatus.EN_REVISION, listOf(
                Report("julian", 26, Urgency.MEDIA, 4.0880, -76.1820,
                    "Adulto mayor se desmayó en la vía pública, está consciente pero desorientado.",
                    "Carrera 30 # 22-15, Barrio Céspedes, Tuluá", "Céspedes", LocationSource.GPS, 5.0)
            ),
            reviewAgo = 22, dispatchAgo = 21, notify = "BOMBEROS"
        ),
        Incident(
            IncidentType.INSEGURIDAD, AlertStatus.EN_REVISION, listOf(
                Report("andres", 35, Urgency.MEDIA, 4.0825, -76.1930,
                    "Persona sospechosa revisando las motos parqueadas en la cuadra desde hace rato.",
                    "Calle 24 # 27-40, Centro, Tuluá", "Centro", LocationSource.MAPA)
            ),
            reviewAgo = 30, dispatchAgo = 30
        ),
        Incident(
            IncidentType.RIESGO_VIA, AlertStatus.RECIBIDA, listOf(
                Report("maria", 48, Urgency.BAJA, 4.0716, -76.1975,
                    "Rama grande de un árbol caída sobre el andén, bloquea el paso peatonal. No hay heridos.",
                    "Calle 14 con Carrera 26, Maracaibo, Tuluá", "Maracaibo", LocationSource.GPS, 8.0, photo = true)
            )
        ),
        // ---------------- Atendidos ----------------
        Incident(
            IncidentType.INSEGURIDAD, AlertStatus.ATENDIDA, listOf(
                Report("andres", 130, Urgency.MEDIA, 4.0870, -76.1985,
                    "Riña entre varias personas a la salida de un establecimiento nocturno.",
                    "Calle 30 con Carrera 23, Centro, Tuluá", "Parque Boyacá", LocationSource.GPS, 7.0)
            ),
            reviewAgo = 126, dispatchAgo = 125, attendedAgo = 95,
            logs = listOf(96 to "Patrulla del cuadrante 4 dispersó la riña. Sin lesionados.")
        ),
        Incident(
            IncidentType.EMERGENCIA_MEDICA, AlertStatus.ATENDIDA, listOf(
                Report("carolina", 200, Urgency.ALTA, 4.0700, -76.2050,
                    "Niño con dificultad para respirar, necesitamos una ambulancia urgente.",
                    "Calle 12 # 32-18, Maracaibo, Tuluá", "Maracaibo", LocationSource.GPS, 3.0, audioSec = 12)
            ),
            reviewAgo = 198, dispatchAgo = 198, attendedAgo = 170, notify = "BOMBEROS",
            logs = listOf(172 to "Paciente trasladado al hospital Tomás Uribe Uribe.")
        ),
        Incident(
            IncidentType.ACCIDENTE_VIAL, AlertStatus.ATENDIDA, listOf(
                Report("laura", 300, Urgency.BAJA, 4.0835, -76.1800,
                    "Choque leve entre dos motos, sin heridos, están bloqueando un carril.",
                    "Carrera 33 con Calle 25, Céspedes, Tuluá", null, LocationSource.MAPA)
            ),
            reviewAgo = 290, dispatchAgo = 290, attendedAgo = 260
        ),
        Incident(
            IncidentType.INSEGURIDAD, AlertStatus.ATENDIDA, listOf(
                Report("maria", 600, Urgency.ALTA, 4.0950, -76.2000,
                    "Hurto a mano armada en una tienda de barrio, dos sujetos con arma blanca.",
                    "Calle 36 # 21-10, La Victoria, Tuluá", "La Victoria", LocationSource.GPS, 5.0),
                Report("laura", 598, Urgency.ALTA, 4.0952, -76.2003,
                    "Están robando la tienda de la esquina, hay dos tipos con cuchillo.",
                    "Calle 36 con Carrera 21, La Victoria, Tuluá", null, LocationSource.GPS, 11.0)
            ),
            reviewAgo = 596, dispatchAgo = 596, attendedAgo = 570,
            logs = listOf(571 to "Capturado uno de los sujetos por la patrulla del cuadrante 1.")
        ),
        Incident(
            IncidentType.OTRO, AlertStatus.ATENDIDA, listOf(
                Report("julian", 1500, Urgency.BAJA, 4.0858, -76.1978,
                    "El semáforo de la Carrera 24 con Calle 28 no funciona, hay mucha congestión.",
                    "Carrera 24 con Calle 28, Centro, Tuluá", "Centro", LocationSource.MAPA)
            ),
            reviewAgo = 1490, attendedAgo = 1400, notify = "CELSIA"
        )
    )

    @Transactional
    override fun run(args: ApplicationArguments) {
        val existing = jdbc.queryForObject("SELECT count(*) FROM alerts", Int::class.java) ?: 0
        if (existing > 0) {
            log.info("Datos demo: la base ya tiene alertas, no se agregan datos de ejemplo")
            return
        }
        val operatorId = users.findByEmail(operatorEmail.trim().lowercase())?.id
            ?: run { log.warn("Datos demo: no existe el operador {}; defina OPERATOR_PASSWORD", operatorEmail); return }

        val now = OffsetDateTime.now()
        fun ago(min: Int): OffsetDateTime = now.minusMinutes(min.toLong())

        // ---- Ciudadanos ----
        val hash = encoder.encode(citizenPassword)
        val ids = citizens.associate { c ->
            val user = users.findByEmail(c.email) ?: users.saveAndFlush(
                User(
                    role = Role.CITIZEN, fullName = c.name, documentNumber = c.doc, email = c.email, phone = c.phone,
                    passwordHash = hash, dataConsentAt = now.minusDays(30),
                    emailVerifiedAt = if (c.verified) now.minusDays(30) else null
                )
            )
            c.key to user.id!!
        }

        // ---- Incidentes ----
        data class Pending(val incidentId: Long, val report: Report, val incident: Incident)
        val pending = mutableListOf<Pending>()
        incidents.forEach { inc ->
            val first = inc.reports.minBy { -it.minutesAgo }
            val firstAgo = inc.reports.maxOf { it.minutesAgo }
            val lastAgo = inc.reports.minOf { it.minutesAgo }
            val urgency = inc.reports.minOf { it.urgency }
            val quadrant = quadrants.findForPoint(first.lat, first.lng).dto.id
            val incidentId = jdbc.queryForObject(
                """INSERT INTO incidents (type, urgency, status, center, quadrant_id, report_count,
                                          first_reported_at, last_reported_at, attended_at, created_at, updated_at)
                   VALUES (?, ?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?, ?, ?, ?, ?, ?, ?) RETURNING id""",
                Long::class.java, inc.type.name, urgency.name, inc.status.name, first.lng, first.lat, quadrant,
                inc.reports.size, ago(firstAgo), ago(lastAgo), inc.attendedAgo?.let { ago(it) }, ago(firstAgo),
                ago(inc.attendedAgo ?: inc.reviewAgo ?: lastAgo)
            )!!

            // Historial (solo hacia adelante)
            jdbc.update("INSERT INTO incident_status_history (incident_id, from_status, to_status, changed_at) VALUES (?, NULL, 'RECIBIDA', ?)",
                incidentId, ago(firstAgo))
            inc.reviewAgo?.let {
                jdbc.update("INSERT INTO incident_status_history (incident_id, from_status, to_status, operator_id, changed_at) VALUES (?, 'RECIBIDA', 'EN_REVISION', ?, ?)",
                    incidentId, operatorId, ago(it))
            }
            inc.attendedAgo?.let {
                jdbc.update("INSERT INTO incident_status_history (incident_id, from_status, to_status, operator_id, changed_at) VALUES (?, 'EN_REVISION', 'ATENDIDA', ?, ?)",
                    incidentId, operatorId, ago(it))
            }
            inc.dispatchAgo?.let {
                jdbc.update("INSERT INTO dispatches (incident_id, quadrant_id, operator_id, dispatched_at) VALUES (?, ?, ?, ?)",
                    incidentId, quadrant, operatorId, ago(it))
            }
            inc.logs.forEach { (m, note) ->
                jdbc.update("INSERT INTO log_entries (incident_id, operator_id, note, created_at) VALUES (?, ?, ?, ?)",
                    incidentId, operatorId, note, ago(m))
            }
            inc.notify?.let {
                jdbc.update("INSERT INTO entity_notifications (incident_id, entity, operator_id, created_at) VALUES (?, ?, ?, ?)",
                    incidentId, it, operatorId, ago((inc.reviewAgo ?: firstAgo) - 1))
            }
            inc.reports.forEach { pending += Pending(incidentId, it, inc) }
        }

        // ---- Radicados: se insertan del más antiguo al más reciente para que el número crezca con el tiempo ----
        pending.sortedByDescending { it.report.minutesAgo }.forEach { (incidentId, r, inc) ->
            val q = quadrants.findForPoint(r.lat, r.lng)
            val assignment = when {
                inc.status == AlertStatus.ATENDIDA -> "Atendido por la central"
                inc.dispatchAgo != null -> "Unidad Cuadrante ${q.dto.number} despachada"
                r.source == LocationSource.GPS -> "GPS Validado"
                else -> "Ubicación manual"
            }
            val row = jdbc.queryForMap(
                """INSERT INTO alerts (citizen_id, incident_id, type, urgency, status, title, description, location, address,
                                       neighborhood, reference, location_source, accuracy_m, quadrant_id, eta_min, eta_max,
                                       assignment, client_sent_at, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                   RETURNING id, radicado""",
                ids.getValue(r.citizen), incidentId, inc.type.name, r.urgency.name, inc.status.name, inc.type.label,
                r.description, r.lng, r.lat, r.address, r.reference ?: q.dto.zone, r.reference, r.source.name, r.accuracy,
                q.dto.id, (q.etaMin * r.urgency.etaFactor).roundToInt(), (q.etaMax * r.urgency.etaFactor).roundToInt(),
                assignment, ago(r.minutesAgo).minusSeconds(1), ago(r.minutesAgo), ago(r.minutesAgo)
            )
            val alertId = (row["id"] as Number).toLong()
            val radicado = row["radicado"] as String
            jdbc.update("UPDATE incidents SET primary_alert_id = COALESCE(primary_alert_id, ?) WHERE id = ?", alertId, incidentId)

            if (r.photo) attach(alertId, radicado, AttachmentKind.IMAGEN, "FOTO-01.JPG", "image/jpeg", "jpg", photo(radicado, inc.type.label), null)
            r.audioSec?.let { attach(alertId, radicado, AttachmentKind.AUDIO, "Audio_01.wav", "audio/wav", "wav", wav(it), it) }
        }

        log.info("Datos demo creados: {} ciudadanos, {} incidentes, {} radicados", citizens.size, incidents.size, pending.size)
    }

    private fun attach(alertId: Long, radicado: String, kind: AttachmentKind, name: String, mime: String, ext: String, bytes: ByteArray, sec: Int?) {
        val id = UUID.randomUUID()
        val key = "$radicado/$id.$ext"
        storage.save(key, ByteArrayInputStream(bytes))
        jdbc.update(
            """INSERT INTO attachments (id, alert_id, kind, original_name, content_type, size_bytes, duration_sec, storage_key)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            id, alertId, kind.name, name, mime, bytes.size.toLong(), sec?.toDouble(), key
        )
    }

    /** Imagen de ejemplo generada (no es una foto real). */
    private fun photo(radicado: String, label: String): ByteArray {
        val w = 960; val h = 640
        val img = BufferedImage(w, h, BufferedImage.TYPE_INT_RGB)
        val g = img.createGraphics()
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON)
        g.paint = GradientPaint(0f, 0f, Color(0x8a, 0x79, 0x66), w.toFloat(), h.toFloat(), Color(0x2b, 0x24, 0x1e))
        g.fillRect(0, 0, w, h)
        g.color = Color(255, 255, 255, 40)
        for (i in 0 until 14) g.fillRect(i * 80 - 40, h - 160 - (i % 4) * 30, 60, 160 + (i % 4) * 30)
        g.color = Color(0, 0, 0, 150)
        g.fillRoundRect(32, h - 120, w - 64, 88, 18, 18)
        try {
            g.color = Color.WHITE
            g.font = Font(Font.SANS_SERIF, Font.BOLD, 34)
            g.drawString("Evidencia de ejemplo · $radicado", 56, h - 70)
            g.font = Font(Font.SANS_SERIF, Font.PLAIN, 22)
            g.drawString("$label · datos de demostración Radius Control Tuluá", 56, h - 42)
        } catch (e: Throwable) {
            log.debug("Sin fuentes disponibles para rotular la imagen demo: {}", e.message)
        }
        g.dispose()
        return ByteArrayOutputStream().also { ImageIO.write(img, "jpg", it) }.toByteArray()
    }

    /** Audio WAV de ejemplo (tonos suaves), mono 8 kHz. */
    private fun wav(seconds: Int): ByteArray {
        val rate = 8000
        val samples = rate * seconds
        val data = ByteBuffer.allocate(samples * 2).order(ByteOrder.LITTLE_ENDIAN)
        for (i in 0 until samples) {
            val t = i.toDouble() / rate
            val envelope = if ((t * 2).toInt() % 2 == 0) 0.25 else 0.08
            data.putShort((sin(2 * PI * (330 + 40 * sin(t)) * t) * envelope * Short.MAX_VALUE).toInt().toShort())
        }
        val header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN).apply {
            put("RIFF".toByteArray()); putInt(36 + samples * 2); put("WAVE".toByteArray())
            put("fmt ".toByteArray()); putInt(16); putShort(1); putShort(1); putInt(rate); putInt(rate * 2); putShort(2); putShort(16)
            put("data".toByteArray()); putInt(samples * 2)
        }
        return header.array() + data.array()
    }
}
