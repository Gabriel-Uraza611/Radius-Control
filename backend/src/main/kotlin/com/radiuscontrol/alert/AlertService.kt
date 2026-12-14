package com.radiuscontrol.alert

import com.radiuscontrol.auth.AuthPrincipal
import com.radiuscontrol.geo.QuadrantRepository
import com.radiuscontrol.incident.IncidentRepository
import com.radiuscontrol.realtime.AlertsChanged
import com.radiuscontrol.shared.error.ApiException
import com.radiuscontrol.user.Role
import com.radiuscontrol.user.UserRepository
import jakarta.validation.Valid
import jakarta.validation.constraints.DecimalMax
import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.ApplicationEventPublisher
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Duration
import java.time.OffsetDateTime
import kotlin.math.hypot
import kotlin.math.roundToInt

data class CreateLocation(
    @field:DecimalMin("-90") @field:DecimalMax("90") val lat: Double = 0.0,
    @field:DecimalMin("-180") @field:DecimalMax("180") val lng: Double = 0.0,
    @field:Size(max = 200) val address: String? = null,
    @field:Size(max = 80, message = "El barrio o sector de referencia admite máximo 80 caracteres") val reference: String? = null,
    @field:NotNull val source: LocationSource? = null,
    val accuracyM: Double? = null
)

/** POST /api/alerts (solo JSON: los adjuntos se suben después, R1). */
data class CreateAlertRequest(
    @field:NotNull(message = "Seleccione el tipo de incidente") val type: IncidentType? = null,
    @field:NotNull(message = "Seleccione el nivel de urgencia") val urgency: Urgency? = null,
    @field:Valid @field:NotNull val location: CreateLocation? = null,
    @field:Size(min = 10, max = 200, message = "La descripción debe tener entre 10 y 200 caracteres") val description: String = "",
    val clientSentAt: OffsetDateTime? = null
)

@Service
class AlertService(
    private val jdbc: JdbcTemplate,
    private val users: UserRepository,
    private val quadrants: QuadrantRepository,
    private val incidents: IncidentRepository,
    private val queries: AlertQueries,
    private val events: ApplicationEventPublisher,
    @Value("\${app.incident.radius-meters}") private val radiusMeters: Int,
    @Value("\${app.incident.window-minutes}") private val windowMinutes: Int
) {
    private val log = LoggerFactory.getLogger(javaClass)

    companion object {
        /** Centro de Tuluá y radio aproximado de cobertura (en grados, ~30 km). */
        const val CENTER_LAT = 4.0847
        const val CENTER_LNG = -76.1954
        const val COVERAGE_DEG = 0.27
    }

    /** Camino crítico del requisito de < 3 s: una transacción corta y el evento sale tras el COMMIT. */
    @Transactional
    fun create(req: CreateAlertRequest, principal: AuthPrincipal): AlertDto {
        val user = users.findById(principal.userId).orElseThrow { ApiException.notFound("Usuario no encontrado") }
        if (!user.emailVerified) throw ApiException.forbidden("EMAIL_NOT_VERIFIED", "Verifique su correo antes de reportar")
        val type = req.type!!
        val urgency = req.urgency!!
        val loc = req.location!!
        if (hypot(loc.lat - CENTER_LAT, loc.lng - CENTER_LNG) > COVERAGE_DEG) {
            throw ApiException.unprocessable("OUT_OF_COVERAGE", "La ubicación está fuera del área de cobertura de Tuluá")
        }

        val quadrant = quadrants.findForPoint(loc.lat, loc.lng)

        // Agrupación por cuadra (§4.6): mismo tipo, ≤ 100 m, incidente abierto con reporte en los últimos 20 min
        incidents.lockCell(type, loc.lat, loc.lng)
        val existing = incidents.findOpenNear(type, loc.lat, loc.lng, radiusMeters, windowMinutes)
        val incident = existing?.also { incidents.addReport(it, urgency) }
            ?: incidents.create(type, urgency, loc.lat, loc.lng, quadrant.dto.id)

        val etaMin = (quadrant.etaMin * urgency.etaFactor).roundToInt()
        val etaMax = (quadrant.etaMax * urgency.etaFactor).roundToInt()
        val assignment = if (loc.source == LocationSource.GPS) "GPS Validado" else "Ubicación manual"

        val inserted = jdbc.queryForMap(
            """INSERT INTO alerts (citizen_id, incident_id, type, urgency, status, title, description, location,
                                   address, neighborhood, reference, location_source, accuracy_m, quadrant_id,
                                   eta_min, eta_max, assignment, client_sent_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography,
                       ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
               RETURNING id, radicado""",
            principal.userId, incident.id, type.name, urgency.name, incident.status.name, type.label,
            req.description.trim(), loc.lng, loc.lat,
            loc.address?.trim().orEmpty().ifBlank { String.format(java.util.Locale.ROOT, "%.5f, %.5f", loc.lat, loc.lng) },
            loc.reference?.trim()?.ifBlank { null } ?: quadrant.dto.zone,
            loc.reference?.trim()?.ifBlank { null },
            loc.source!!.name, loc.accuracyM, quadrant.dto.id, etaMin, etaMax, assignment, req.clientSentAt
        )
        val alertId = (inserted["id"] as Number).toLong()
        val radicado = inserted["radicado"] as String
        if (existing == null) incidents.setPrimary(incident.id, alertId)

        req.clientSentAt?.let {
            log.info("Alerta {} recibida {} ms después del envío del cliente", radicado, Duration.between(it, OffsetDateTime.now()).toMillis())
        }
        val affected = if (existing == null) listOf(radicado) else incidents.radicadosOf(incident.id)
        events.publishEvent(AlertsChanged(affected, createdRadicado = radicado))

        return queries.byRadicado(radicado)!!.dto
    }

    /** El ciudadano solo ve sus radicados; el operador ve todos. */
    @Transactional(readOnly = true)
    fun get(radicado: String, principal: AuthPrincipal): AlertDto {
        val view = queries.byRadicado(radicado) ?: throw ApiException.notFound("No existe el radicado $radicado")
        if (principal.role != Role.OPERATOR && view.citizenId != principal.userId) {
            throw ApiException.notFound("No existe el radicado $radicado")
        }
        return view.dto
    }

    @Transactional(readOnly = true)
    fun mine(principal: AuthPrincipal): List<AlertDto> = queries.byCitizen(principal.userId)
}
