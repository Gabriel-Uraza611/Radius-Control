package com.radiuscontrol.dispatch

import com.radiuscontrol.alert.AlertDto
import com.radiuscontrol.alert.AlertQueries
import com.radiuscontrol.alert.AlertStatus
import com.radiuscontrol.alert.NotifyEntity
import com.radiuscontrol.auth.AuthPrincipal
import com.radiuscontrol.incident.IncidentRepository
import com.radiuscontrol.realtime.AlertsChanged
import com.radiuscontrol.shared.error.ApiException
import org.springframework.context.ApplicationEventPublisher
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.RoundingMode
import java.time.Duration
import java.time.LocalTime
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.ZonedDateTime

/** Equivale a `DispatchStats` del frontend. */
data class DispatchStats(
    val totalToday: Int,
    val totalDeltaPct: Int,
    val highPriority: Int,
    val highInDispatch: Int,
    val unattended: Int,
    val avgQueueMinutes: Double,
    val enRoute: Int,
    val activeAlerts: Int,
    val unitsAvailable: Int
)

data class HeatPoint(val lat: Double, val lng: Double, val weight: Double)

/** Equivale a `OperationalMapData`. Las unidades en campo están fuera del alcance: `units` va vacío. */
data class OperationalMapData(
    val units: List<Any>,
    val heat: List<HeatPoint>,
    val patrolsActive: Int,
    val quadrantsRange: String
)

data class Ack(val ok: Boolean, val message: String)

/** Ventanas de turno en hora de Colombia: ACTUAL, T1 06–14, T2 14–22, T3 22–06, 24H. */
object ShiftWindow {
    private val zone: ZoneId = ZoneId.of("America/Bogota")

    fun resolve(id: String?, now: ZonedDateTime = ZonedDateTime.now(zone)): Pair<OffsetDateTime, OffsetDateTime> {
        val today = now.toLocalDate()
        fun at(h: Int, dayOffset: Long = 0) = ZonedDateTime.of(today.plusDays(dayOffset), LocalTime.of(h, 0), zone)
        val current = when (now.hour) { in 6..13 -> "T1"; in 14..21 -> "T2"; else -> "T3" }
        val (from, to) = when (if (id.isNullOrBlank() || id == "ACTUAL") current else id) {
            "T1" -> at(6) to at(14)
            "T2" -> at(14) to at(22)
            "T3" -> if (now.hour < 6) at(22, -1) to at(6) else at(22) to at(6, 1)
            else -> now.minusHours(24) to now // 24H
        }
        return from.toOffsetDateTime() to to.toOffsetDateTime()
    }
}

@Service
class DispatchService(
    private val jdbc: NamedParameterJdbcTemplate,
    private val incidents: IncidentRepository,
    private val queries: AlertQueries,
    private val events: ApplicationEventPublisher
) {
    private fun quadrantFilter(quadrant: String?, column: String) = if (quadrant == null) "" else " AND $column = :q"

    private fun int(sql: String, params: Map<String, Any?>) = jdbc.queryForObject(sql, params, Int::class.java) ?: 0

    @Transactional(readOnly = true)
    fun stats(quadrant: String?, window: String?): DispatchStats {
        val (from, to) = ShiftWindow.resolve(window)
        val span = Duration.between(from, to)
        val p = mapOf("q" to quadrant, "from" to from, "to" to to, "prevFrom" to from.minus(span))
        val qa = quadrantFilter(quadrant, "a.quadrant_id")
        val qi = quadrantFilter(quadrant, "quadrant_id")

        val total = int("SELECT count(*) FROM alerts a WHERE a.created_at >= :from AND a.created_at < :to$qa", p)
        val previous = int("SELECT count(*) FROM alerts a WHERE a.created_at >= :prevFrom AND a.created_at < :from$qa", p)
        val delta = if (previous == 0) (if (total > 0) 100 else 0) else ((total - previous) * 100.0 / previous).toInt()

        val open = "status <> 'ATENDIDA'$qi"
        val avgWait = jdbc.queryForObject(
            "SELECT COALESCE(avg(EXTRACT(EPOCH FROM now() - first_reported_at)) / 60, 0) FROM incidents WHERE status = 'RECIBIDA'$qi",
            p, Double::class.java
        ) ?: 0.0

        return DispatchStats(
            totalToday = total,
            totalDeltaPct = delta,
            highPriority = int("SELECT count(*) FROM incidents WHERE urgency = 'ALTA' AND $open", p),
            highInDispatch = int("SELECT count(*) FROM incidents WHERE urgency = 'ALTA' AND status = 'EN_REVISION'$qi", p),
            unattended = int("SELECT count(*) FROM incidents WHERE status = 'RECIBIDA'$qi", p),
            avgQueueMinutes = avgWait.toBigDecimal().setScale(1, RoundingMode.HALF_UP).toDouble(),
            enRoute = int(
                """SELECT count(*) FROM incidents WHERE (status = 'EN_REVISION'
                       OR (status = 'ATENDIDA' AND attended_at >= :from AND attended_at < :to))$qi""", p
            ),
            activeAlerts = int("SELECT count(*) FROM incidents WHERE $open", p),
            unitsAvailable = 0
        )
    }

    @Transactional(readOnly = true)
    fun queue(quadrant: String?): List<AlertDto> = queries.queue(quadrant)

    @Transactional(readOnly = true)
    fun map(quadrant: String?, window: String?): OperationalMapData {
        val (from, to) = ShiftWindow.resolve(window)
        val p = mapOf("q" to quadrant, "from" to from, "to" to to)
        val heat = jdbc.query(
            """SELECT ST_Y(center::geometry) AS lat, ST_X(center::geometry) AS lng,
                      CASE urgency WHEN 'ALTA' THEN 1.0 WHEN 'MEDIA' THEN 0.6 ELSE 0.35 END
                      * LEAST(1.0, 0.6 + 0.2 * report_count) AS weight
               FROM incidents
               WHERE (status <> 'ATENDIDA' OR (last_reported_at >= :from AND last_reported_at < :to))
                     ${quadrantFilter(quadrant, "quadrant_id")}""",
            p
        ) { rs, _ -> HeatPoint(rs.getDouble("lat"), rs.getDouble("lng"), rs.getDouble("weight")) }
        return OperationalMapData(emptyList(), heat, 0, "1 al 5")
    }

    // -------------------------------------------------------------------------
    // Acciones del operador. Llegan con cualquier radicado y se aplican a su INCIDENTE.
    // -------------------------------------------------------------------------

    private fun incidentOf(radicado: String) =
        incidents.findByAlert(radicado) ?: throw ApiException.notFound("No existe el radicado $radicado")

    private fun publish(incidentId: Long) = events.publishEvent(AlertsChanged(incidents.radicadosOf(incidentId)))

    private fun result(radicado: String) = queries.primaryOf(radicado) ?: queries.byRadicado(radicado)!!.dto

    @Transactional
    fun changeStatus(radicado: String, target: AlertStatus, operator: AuthPrincipal): AlertDto {
        val incident = incidentOf(radicado)
        if (incident.status == target) return result(radicado)
        if (incident.status.next() != target) {
            throw ApiException.conflict(
                "INVALID_TRANSITION",
                "No se puede pasar de ${incident.status} a $target. El estado solo avanza: RECIBIDA → EN_REVISION → ATENDIDA"
            )
        }
        incidents.changeStatus(incident, target, operator.userId)
        if (target == AlertStatus.ATENDIDA) incidents.setAssignment(incident.id, "Atendido por la central")
        publish(incident.id)
        return result(radicado)
    }

    @Transactional
    fun dispatch(radicado: String, note: String?, operator: AuthPrincipal): AlertDto {
        val incident = incidentOf(radicado)
        if (incident.status == AlertStatus.ATENDIDA) throw ApiException.conflict("ALREADY_ATTENDED", "El incidente ya fue atendido")
        jdbc.update(
            "INSERT INTO dispatches (incident_id, quadrant_id, operator_id, note) VALUES (:i, :q, :o, :n)",
            mapOf("i" to incident.id, "q" to incident.quadrantId, "o" to operator.userId, "n" to note?.trim()?.take(500))
        )
        if (incident.status == AlertStatus.RECIBIDA) incidents.changeStatus(incident, AlertStatus.EN_REVISION, operator.userId)
        val number = incident.quadrantId.removePrefix("C")
        incidents.setAssignment(incident.id, "Unidad Cuadrante $number despachada")
        publish(incident.id)
        return result(radicado)
    }

    @Transactional
    fun notify(radicado: String, entity: NotifyEntity, operator: AuthPrincipal): Ack {
        val incident = incidentOf(radicado)
        jdbc.update(
            "INSERT INTO entity_notifications (incident_id, entity, operator_id) VALUES (:i, :e, :o)",
            mapOf("i" to incident.id, "e" to entity.name, "o" to operator.userId)
        )
        return Ack(true, "${entity.label} notificado para $radicado")
    }

    @Transactional
    fun log(radicado: String, note: String, operator: AuthPrincipal): Ack {
        val text = note.trim()
        if (text.isEmpty()) throw ApiException.badRequest("EMPTY_NOTE", "Escriba la novedad")
        val incident = incidentOf(radicado)
        jdbc.update(
            "INSERT INTO log_entries (incident_id, operator_id, note) VALUES (:i, :o, :n)",
            mapOf("i" to incident.id, "o" to operator.userId, "n" to text.take(1000))
        )
        return Ack(true, "Novedad registrada en la bitácora de $radicado")
    }

    /** Separa un reporte que el sistema agrupó por error: pasa a su propio incidente (RECIBIDA). */
    @Transactional
    fun unlink(radicado: String): AlertDto {
        val incident = incidentOf(radicado)
        if (incident.reportCount <= 1) throw ApiException.conflict("NOT_GROUPED", "El radicado $radicado no está agrupado con otros")
        val before = incidents.radicadosOf(incident.id)
        incidents.detach(radicado, incident)
        events.publishEvent(AlertsChanged(before))
        return queries.byRadicado(radicado)!!.dto
    }
}
