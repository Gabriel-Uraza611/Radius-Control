package com.radiuscontrol.alert

import com.radiuscontrol.attachment.SignedUrlService
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate
import org.springframework.stereotype.Repository
import java.sql.ResultSet
import java.time.OffsetDateTime
import java.util.UUID

/** Alerta lista para enviar al frontend + su dueño (para notificarle por WebSocket). */
data class AlertView(val dto: AlertDto, val citizenId: UUID)

/**
 * Lecturas que arman `AlertDto` (lo que consume el frontend) a partir de alerts + incidents + quadrants + users,
 * más adjuntos y radicados vinculados al mismo incidente.
 */
@Repository
class AlertQueries(private val jdbc: NamedParameterJdbcTemplate, private val signer: SignedUrlService) {

    private val select = """
        SELECT a.id AS pk, a.radicado, a.citizen_id, a.incident_id, a.type, a.urgency, a.title, a.description,
               ST_Y(a.location::geometry) AS lat, ST_X(a.location::geometry) AS lng,
               a.address, a.neighborhood, a.reference, a.location_source, a.accuracy_m,
               a.eta_min, a.eta_max, a.assignment, a.created_at,
               q.id AS q_id, q.number AS q_number, q.name AS q_name, q.zone AS q_zone, q.station AS q_station,
               u.full_name, u.phone, u.document_number,
               i.report_count, i.urgency AS i_urgency, i.status AS i_status, i.last_reported_at
        FROM alerts a
        JOIN incidents i ON i.id = a.incident_id
        JOIN quadrants q ON q.id = a.quadrant_id
        JOIN users u     ON u.id = a.citizen_id
    """.trimIndent()

    private data class Row(val pk: Long, val citizenId: UUID, val incidentId: Long, val build: (List<AttachmentDto>, List<LinkedAlertDto>) -> AlertDto)

    private fun mask(doc: String?) = doc?.let { "*".repeat((it.length - 4).coerceAtLeast(0)) + it.takeLast(4) }

    private fun row(rs: ResultSet, useIncidentUrgency: Boolean): Row {
        val source = LocationSource.valueOf(rs.getString("location_source"))
        val accuracy = rs.getBigDecimal("accuracy_m")?.toDouble()
        val radicado = rs.getString("radicado")
        val incidentId = rs.getLong("incident_id")
        val urgency = Urgency.valueOf(rs.getString(if (useIncidentUrgency) "i_urgency" else "urgency"))
        val status = AlertStatus.valueOf(rs.getString("i_status"))
        val type = IncidentType.valueOf(rs.getString("type"))
        val createdAt = rs.getObject("created_at", OffsetDateTime::class.java)
        val reportCount = rs.getInt("report_count")
        val location = LocationDto(
            rs.getDouble("lat"), rs.getDouble("lng"), rs.getString("address"),
            rs.getString("neighborhood"), rs.getString("reference"), source, accuracy
        )
        val quadrant = QuadrantDto(rs.getString("q_id"), rs.getInt("q_number"), rs.getString("q_name"), rs.getString("q_zone"), rs.getString("q_station"))
        val reporter = ReporterDto(rs.getString("full_name"), rs.getString("phone"), mask(rs.getString("document_number")), source == LocationSource.GPS, accuracy)
        val title = rs.getString("title")
        val description = rs.getString("description")
        val eta = EtaDto(rs.getInt("eta_min"), rs.getInt("eta_max"))
        val assignment = rs.getString("assignment")
        return Row(rs.getLong("pk"), rs.getObject("citizen_id", UUID::class.java), incidentId) { atts, linked ->
            AlertDto(radicado, title, type, urgency, status, createdAt, location, quadrant, description, atts, reporter, eta,
                assignment, incidentId, reportCount, linked)
        }
    }

    private fun load(where: String, params: Map<String, Any?>, orderBy: String, useIncidentUrgency: Boolean = false): List<AlertView> {
        val rows = jdbc.query("$select WHERE $where ORDER BY $orderBy", params) { rs, _ -> row(rs, useIncidentUrgency) }
        if (rows.isEmpty()) return emptyList()

        val attachments = jdbc.query(
            """SELECT id, alert_id, original_name, kind, size_bytes, duration_sec
               FROM attachments WHERE alert_id IN (:ids) ORDER BY created_at""",
            mapOf("ids" to rows.map { it.pk })
        ) { rs, _ ->
            val id = rs.getString("id")
            rs.getLong("alert_id") to AttachmentDto(
                id, rs.getString("original_name"), AttachmentKind.valueOf(rs.getString("kind")), rs.getLong("size_bytes"),
                rs.getBigDecimal("duration_sec")?.toDouble(), signer.url(id)
            )
        }.groupBy({ it.first }, { it.second })

        val linked = jdbc.query(
            """SELECT a.incident_id, a.radicado, u.full_name, u.phone, a.created_at, a.urgency
               FROM alerts a JOIN users u ON u.id = a.citizen_id
               WHERE a.incident_id IN (:ids) ORDER BY a.created_at""",
            mapOf("ids" to rows.map { it.incidentId }.distinct())
        ) { rs, _ ->
            rs.getLong("incident_id") to LinkedAlertDto(
                rs.getString("radicado"), rs.getString("full_name"), rs.getString("phone"),
                rs.getObject("created_at", OffsetDateTime::class.java), Urgency.valueOf(rs.getString("urgency"))
            )
        }.groupBy({ it.first }, { it.second })

        return rows.map {
            AlertView(it.build(attachments[it.pk].orEmpty(), linked[it.incidentId].orEmpty()), it.citizenId)
        }
    }

    fun byRadicado(radicado: String): AlertView? =
        load("a.radicado = :r", mapOf("r" to radicado), "a.id").firstOrNull()

    fun byRadicados(radicados: Collection<String>): List<AlertView> =
        if (radicados.isEmpty()) emptyList() else load("a.radicado IN (:r)", mapOf("r" to radicados), "a.created_at DESC")

    fun byCitizen(citizenId: UUID): List<AlertDto> =
        load("a.citizen_id = :c", mapOf("c" to citizenId), "a.created_at DESC").map { it.dto }

    /** Cola del panel: un elemento por incidente abierto (su radicado principal), con la urgencia del incidente. */
    fun queue(quadrantId: String?): List<AlertDto> {
        val params = mutableMapOf<String, Any?>()
        var where = "i.status <> 'ATENDIDA' AND a.id = i.primary_alert_id"
        if (quadrantId != null) {
            where += " AND i.quadrant_id = :q"
            params["q"] = quadrantId
        }
        return load(where, params, "i.last_reported_at DESC", useIncidentUrgency = true).map { it.dto }
    }

    /** Radicado principal del incidente al que pertenece la alerta (para mostrar la urgencia del incidente). */
    fun primaryOf(radicado: String): AlertDto? =
        load(
            "a.id = (SELECT i2.primary_alert_id FROM alerts a2 JOIN incidents i2 ON i2.id = a2.incident_id WHERE a2.radicado = :r)",
            mapOf("r" to radicado), "a.id", useIncidentUrgency = true
        ).firstOrNull()?.dto
}
