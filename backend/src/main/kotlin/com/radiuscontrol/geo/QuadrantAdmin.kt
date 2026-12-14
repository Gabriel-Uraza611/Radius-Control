package com.radiuscontrol.geo

import com.fasterxml.jackson.databind.ObjectMapper
import com.radiuscontrol.alert.AlertService
import com.radiuscontrol.auth.AuthPrincipal
import com.radiuscontrol.shared.error.ApiException
import com.radiuscontrol.shared.security.CurrentUser
import jakarta.validation.Valid
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RestController
import java.time.OffsetDateTime
import java.util.Locale
import kotlin.math.hypot

/** Cuadrante con su polígono: `polygon` = vértices [lat, lng] del anillo exterior, sin repetir el primero. */
data class QuadrantDetailDto(
    val id: String,
    val number: Int,
    val name: String,
    val zone: String,
    val station: String,
    val etaMinMinutes: Int,
    val etaMaxMinutes: Int,
    val official: Boolean,
    val polygon: List<List<Double>>,
    val updatedAt: OffsetDateTime?,
    val updatedBy: String?
)

data class UpdateQuadrantRequest(
    @field:NotBlank(message = "El nombre es obligatorio") @field:Size(max = 60) val name: String = "",
    @field:NotBlank(message = "La zona es obligatoria") @field:Size(max = 80) val zone: String = "",
    @field:NotBlank(message = "La estación es obligatoria") @field:Size(max = 80) val station: String = "",
    @field:Min(1) @field:Max(240) val etaMinMinutes: Int = 0,
    @field:Min(1) @field:Max(240) val etaMaxMinutes: Int = 0,
    @field:NotNull val official: Boolean? = null,
    @field:Size(min = 3, max = 2000, message = "El polígono necesita entre 3 y 2000 vértices")
    val polygon: List<List<Double>> = emptyList()
)

/** Respuesta de la edición: `warnings` avisa si el polígono se solapa con otros cuadrantes. */
data class QuadrantUpdateResult(val quadrant: QuadrantDetailDto, val warnings: List<String>)

@Service
class QuadrantAdminService(private val jdbc: JdbcTemplate, private val json: ObjectMapper) {

    private val select = """
        SELECT q.id, q.number, q.name, q.zone, q.station, q.eta_min_minutes, q.eta_max_minutes, q.official,
               q.updated_at, u.full_name AS updated_by, ST_AsGeoJSON(q.area) AS geojson
        FROM quadrants q LEFT JOIN users u ON u.id = q.updated_by
    """.trimIndent()

    private fun ring(geojson: String): List<List<Double>> {
        // MultiPolygon → primer polígono → anillo exterior; GeoJSON usa [lng, lat]
        val coords = json.readTree(geojson).path("coordinates").path(0).path(0)
        val points = coords.map { listOf(it[1].asDouble(), it[0].asDouble()) }
        return if (points.size > 1 && points.first() == points.last()) points.dropLast(1) else points
    }

    private fun map(rs: java.sql.ResultSet) = QuadrantDetailDto(
        rs.getString("id"), rs.getInt("number"), rs.getString("name"), rs.getString("zone"), rs.getString("station"),
        rs.getInt("eta_min_minutes"), rs.getInt("eta_max_minutes"), rs.getBoolean("official"),
        ring(rs.getString("geojson")), rs.getObject("updated_at", OffsetDateTime::class.java), rs.getString("updated_by")
    )

    @Transactional(readOnly = true)
    fun all(): List<QuadrantDetailDto> = jdbc.query("$select ORDER BY q.number") { rs, _ -> map(rs) }

    @Transactional
    fun update(id: String, req: UpdateQuadrantRequest, operator: AuthPrincipal): QuadrantUpdateResult {
        if (req.etaMaxMinutes < req.etaMinMinutes) {
            throw ApiException.badRequest("INVALID_ETA", "El tiempo máximo de llegada no puede ser menor que el mínimo")
        }
        req.polygon.forEachIndexed { i, p ->
            if (p.size != 2) throw ApiException.badRequest("INVALID_POINT", "El vértice ${i + 1} debe tener latitud y longitud")
            val (lat, lng) = p
            if (hypot(lat - AlertService.CENTER_LAT, lng - AlertService.CENTER_LNG) > AlertService.COVERAGE_DEG) {
                throw ApiException.unprocessable(
                    "OUT_OF_COVERAGE",
                    "El vértice ${i + 1} ($lat, $lng) está fuera de Tuluá. Revise si escribió latitud y longitud en ese orden"
                )
            }
        }
        val points = req.polygon.toMutableList().also { if (it.first() != it.last()) it.add(it.first()) }
        val wkt = points.joinToString(", ", "POLYGON((", "))") { String.format(Locale.ROOT, "%.7f %.7f", it[1], it[0]) }

        val validity = jdbc.queryForObject(
            "SELECT ST_IsValidReason(ST_GeomFromText(?, 4326))", String::class.java, wkt
        )
        if (validity != "Valid Geometry") {
            throw ApiException.unprocessable(
                "INVALID_POLYGON",
                "El polígono no es válido ($validity). Revise que los vértices sigan el borde en orden y que el contorno no se cruce"
            )
        }

        val updated = jdbc.update(
            """UPDATE quadrants SET name = ?, zone = ?, station = ?, eta_min_minutes = ?, eta_max_minutes = ?,
                      official = ?, area = ST_Multi(ST_GeomFromText(?, 4326)), updated_at = now(), updated_by = ?
               WHERE id = ?""",
            req.name.trim(), req.zone.trim(), req.station.trim(), req.etaMinMinutes, req.etaMaxMinutes,
            req.official!!, wkt, operator.userId, id
        )
        if (updated == 0) throw ApiException.notFound("No existe el cuadrante $id")

        // Solapes: no se bloquean (al ajustar cuadrantes vecinos es normal pasar por un solape temporal)
        val warnings = jdbc.query(
            """SELECT o.id, o.number,
                      round((ST_Area(ST_Intersection(o.area, q.area)::geography) / 10000)::numeric, 2) AS ha
               FROM quadrants q JOIN quadrants o ON o.id <> q.id
               WHERE q.id = ? AND ST_Intersects(o.area, q.area)
                 AND ST_Area(ST_Intersection(o.area, q.area)::geography) > 1""",
            { rs, _ -> "Se solapa con el cuadrante ${rs.getInt("number")} en ${rs.getBigDecimal("ha")} ha" }, id
        )
        val quadrant = jdbc.query("$select WHERE q.id = ?", { rs, _ -> map(rs) }, id).first()
        return QuadrantUpdateResult(quadrant, warnings)
    }
}

// Solo operadores (SecurityConfig protege /api/quadrants y sus subrutas)
@RestController
class QuadrantAdminController(private val admin: QuadrantAdminService) {

    @GetMapping("/api/quadrants/geometry")
    fun geometry(): List<QuadrantDetailDto> = admin.all()

    @PutMapping("/api/quadrants/{id}")
    fun update(@PathVariable id: String, @Valid @RequestBody req: UpdateQuadrantRequest) =
        admin.update(id, req, CurrentUser.get())
}
