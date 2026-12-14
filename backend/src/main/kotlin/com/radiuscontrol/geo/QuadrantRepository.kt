package com.radiuscontrol.geo

import com.radiuscontrol.alert.QuadrantDto
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Repository
import java.sql.ResultSet

data class QuadrantRow(val dto: QuadrantDto, val etaMin: Int, val etaMax: Int)

@Repository
class QuadrantRepository(private val jdbc: JdbcTemplate) {

    private fun map(rs: ResultSet) = QuadrantRow(
        QuadrantDto(rs.getString("id"), rs.getInt("number"), rs.getString("name"), rs.getString("zone"), rs.getString("station")),
        rs.getInt("eta_min_minutes"), rs.getInt("eta_max_minutes")
    )

    fun findAll(): List<QuadrantDto> =
        jdbc.query("SELECT * FROM quadrants ORDER BY number") { rs, _ -> map(rs).dto }

    /**
     * Cuadrante que contiene el punto; si cae fuera de todos, el más cercano (índice GIST).
     * Si cae en varios (solape mientras se cargan los polígonos oficiales), gana el oficial
     * y, entre iguales, el de menor área (el más específico).
     */
    fun findForPoint(lat: Double, lng: Double): QuadrantRow =
        jdbc.query(
            """SELECT * FROM quadrants
               ORDER BY ST_Contains(area, ST_SetSRID(ST_MakePoint(?, ?), 4326)) DESC,
                        official DESC,
                        ST_Area(area) ASC,
                        area <-> ST_SetSRID(ST_MakePoint(?, ?), 4326)
               LIMIT 1""",
            { rs, _ -> map(rs) }, lng, lat, lng, lat
        ).first()
}
