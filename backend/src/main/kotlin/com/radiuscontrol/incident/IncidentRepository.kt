package com.radiuscontrol.incident

import com.radiuscontrol.alert.AlertStatus
import com.radiuscontrol.alert.IncidentType
import com.radiuscontrol.alert.Urgency
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Repository
import java.sql.ResultSet
import java.util.UUID

data class IncidentRow(
    val id: Long,
    val type: IncidentType,
    val urgency: Urgency,
    val status: AlertStatus,
    val quadrantId: String,
    val reportCount: Int,
    val primaryAlertId: Long?
)

/** Escrituras sobre incidentes (agrupación de reportes, estado compartido e historial). */
@Repository
class IncidentRepository(private val jdbc: JdbcTemplate) {

    private fun map(rs: ResultSet) = IncidentRow(
        rs.getLong("id"), IncidentType.valueOf(rs.getString("type")), Urgency.valueOf(rs.getString("urgency")),
        AlertStatus.valueOf(rs.getString("status")), rs.getString("quadrant_id"), rs.getInt("report_count"),
        rs.getObject("primary_alert_id") as Long?
    )

    /**
     * Bloqueo transaccional por tipo + celda de ~110 m: evita que dos reportes simultáneos del mismo hecho
     * creen dos incidentes distintos.
     */
    fun lockCell(type: IncidentType, lat: Double, lng: Double) {
        jdbc.queryForList(
            "SELECT pg_advisory_xact_lock(hashtext(? || ':' || floor(? * 1000)::text || ':' || floor(? * 1000)::text))",
            type.name, lat, lng
        )
    }

    /** Incidente abierto del mismo tipo a ≤ radio metros cuyo último reporte fue hace ≤ ventana minutos (§4.6 del plan). */
    fun findOpenNear(type: IncidentType, lat: Double, lng: Double, radiusMeters: Int, windowMinutes: Int): IncidentRow? =
        jdbc.query(
            """SELECT * FROM incidents
               WHERE type = ? AND status <> 'ATENDIDA'
                 AND last_reported_at >= now() - make_interval(mins => ?)
                 AND ST_DWithin(center, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?)
               ORDER BY ST_Distance(center, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography)
               LIMIT 1
               FOR UPDATE""",
            { rs, _ -> map(rs) }, type.name, windowMinutes, lng, lat, radiusMeters, lng, lat
        ).firstOrNull()

    fun create(type: IncidentType, urgency: Urgency, lat: Double, lng: Double, quadrantId: String): IncidentRow {
        val id = jdbc.queryForObject(
            """INSERT INTO incidents (type, urgency, center, quadrant_id)
               VALUES (?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?) RETURNING id""",
            Long::class.java, type.name, urgency.name, lng, lat, quadrantId
        )!!
        jdbc.update("INSERT INTO incident_status_history (incident_id, from_status, to_status) VALUES (?, NULL, 'RECIBIDA')", id)
        return IncidentRow(id, type, urgency, AlertStatus.RECIBIDA, quadrantId, 1, null)
    }

    /** Suma un reporte al incidente y sube su urgencia si el nuevo reporte es más urgente. */
    fun addReport(incident: IncidentRow, urgency: Urgency) {
        val newUrgency = minOf(incident.urgency, urgency) // ALTA < MEDIA < BAJA por ordinal
        jdbc.update(
            """UPDATE incidents SET report_count = report_count + 1, last_reported_at = now(),
                      urgency = ?, updated_at = now() WHERE id = ?""",
            newUrgency.name, incident.id
        )
    }

    fun setPrimary(incidentId: Long, alertId: Long) {
        jdbc.update("UPDATE incidents SET primary_alert_id = ? WHERE id = ?", alertId, incidentId)
    }

    fun findByAlert(radicado: String, forUpdate: Boolean = true): IncidentRow? =
        jdbc.query(
            "SELECT i.* FROM incidents i JOIN alerts a ON a.incident_id = i.id WHERE a.radicado = ?" +
                if (forUpdate) " FOR UPDATE OF i" else "",
            { rs, _ -> map(rs) }, radicado
        ).firstOrNull()

    /** Cambia el estado del incidente y de TODAS sus alertas en la misma transacción, y lo registra en el historial. */
    fun changeStatus(incident: IncidentRow, to: AlertStatus, operatorId: UUID?) {
        jdbc.update(
            """UPDATE incidents SET status = ?, updated_at = now(),
                      attended_at = CASE WHEN ? = 'ATENDIDA' THEN now() ELSE attended_at END
               WHERE id = ?""",
            to.name, to.name, incident.id
        )
        jdbc.update("UPDATE alerts SET status = ?, updated_at = now() WHERE incident_id = ?", to.name, incident.id)
        jdbc.update(
            "INSERT INTO incident_status_history (incident_id, from_status, to_status, operator_id) VALUES (?, ?, ?, ?)",
            incident.id, incident.status.name, to.name, operatorId
        )
    }

    fun radicadosOf(incidentId: Long): List<String> =
        jdbc.queryForList("SELECT radicado FROM alerts WHERE incident_id = ? ORDER BY created_at", String::class.java, incidentId)

    fun setAssignment(incidentId: Long, assignment: String) {
        jdbc.update("UPDATE alerts SET assignment = ?, updated_at = now() WHERE incident_id = ?", assignment, incidentId)
    }

    /**
     * Separa un reporte mal agrupado: crea un incidente nuevo (RECIBIDA) con centro en ese reporte
     * y recalcula el incidente original (conteo, urgencia y radicado principal).
     */
    fun detach(radicado: String, original: IncidentRow): Long {
        val alert = jdbc.queryForMap(
            "SELECT id, urgency, quadrant_id, ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng FROM alerts WHERE radicado = ?",
            radicado
        )
        val alertId = (alert["id"] as Number).toLong()
        val created = create(original.type, Urgency.valueOf(alert["urgency"] as String),
            (alert["lat"] as Number).toDouble(), (alert["lng"] as Number).toDouble(), alert["quadrant_id"] as String)
        setPrimary(created.id, alertId)
        jdbc.update("UPDATE alerts SET incident_id = ?, status = 'RECIBIDA', updated_at = now() WHERE id = ?", created.id, alertId)

        jdbc.update(
            """UPDATE incidents i SET
                   report_count = (SELECT count(*) FROM alerts WHERE incident_id = i.id),
                   primary_alert_id = (SELECT id FROM alerts WHERE incident_id = i.id ORDER BY created_at LIMIT 1),
                   urgency = (SELECT urgency FROM alerts WHERE incident_id = i.id
                              ORDER BY CASE urgency WHEN 'ALTA' THEN 0 WHEN 'MEDIA' THEN 1 ELSE 2 END LIMIT 1),
                   last_reported_at = (SELECT max(created_at) FROM alerts WHERE incident_id = i.id),
                   updated_at = now()
               WHERE i.id = ?""",
            original.id
        )
        return created.id
    }
}
