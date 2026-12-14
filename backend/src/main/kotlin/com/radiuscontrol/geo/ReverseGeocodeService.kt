package com.radiuscontrol.geo

import com.fasterxml.jackson.databind.JsonNode
import com.radiuscontrol.alert.QuadrantDto
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.client.SimpleClientHttpRequestFactory
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.web.client.RestClient
import java.util.Locale

/** Equivale a `ReverseGeocodeResult` en el frontend. */
data class ReverseGeocodeResult(
    val address: String,
    val landmark: String,
    val sector: String,
    val neighborhood: String,
    val quadrant: QuadrantDto
)

/**
 * Dirección a partir de coordenadas con Nominatim (OpenStreetMap, gratuito).
 * - Caché en la tabla geocode_cache por celda de ~11 m.
 * - Respeta el límite de 1 petición por segundo.
 * - Si Nominatim falla o tarda, devuelve las coordenadas: nunca bloquea el reporte.
 * El cuadrante se resuelve siempre localmente con PostGIS.
 */
@Service
class ReverseGeocodeService(
    private val jdbc: JdbcTemplate,
    private val quadrants: QuadrantRepository,
    @Value("\${app.geocoding.nominatim-url}") baseUrl: String,
    @Value("\${app.geocoding.enabled}") private val enabled: Boolean
) {
    private val log = LoggerFactory.getLogger(javaClass)
    private val client = RestClient.builder()
        .baseUrl(baseUrl)
        .requestFactory(SimpleClientHttpRequestFactory().apply { setConnectTimeout(2000); setReadTimeout(3000) })
        .defaultHeader("User-Agent", "RadiusControlTulua/0.1 (proyecto academico)")
        .defaultHeader("Accept-Language", "es")
        .build()
    private val lock = Any()
    private var lastCallAt = 0L

    private data class Cached(val address: String, val landmark: String?, val neighborhood: String?)

    fun reverse(lat: Double, lng: Double): ReverseGeocodeResult {
        val quadrant = quadrants.findForPoint(lat, lng).dto
        val cell = String.format(Locale.ROOT, "%.4f:%.4f", lat, lng)
        val place = fromCache(cell) ?: fromNominatim(lat, lng)?.also { save(cell, it) }
            ?: Cached(String.format(Locale.ROOT, "%.5f, %.5f", lat, lng), null, null)

        return ReverseGeocodeResult(
            address = place.address,
            landmark = place.landmark ?: place.neighborhood ?: "Tuluá",
            sector = "Sector ${quadrant.name.substringBefore(" (")}",
            neighborhood = place.neighborhood ?: quadrant.zone,
            quadrant = quadrant
        )
    }

    private fun fromCache(cell: String): Cached? =
        jdbc.query("SELECT address, landmark, neighborhood FROM geocode_cache WHERE cell_key = ?", { rs, _ ->
            Cached(rs.getString(1), rs.getString(2), rs.getString(3))
        }, cell).firstOrNull()

    private fun save(cell: String, c: Cached) {
        jdbc.update(
            """INSERT INTO geocode_cache (cell_key, address, landmark, neighborhood) VALUES (?, ?, ?, ?)
               ON CONFLICT (cell_key) DO NOTHING""",
            cell, c.address.take(200), c.landmark?.take(120), c.neighborhood?.take(120)
        )
    }

    private fun fromNominatim(lat: Double, lng: Double): Cached? {
        if (!enabled) return null
        return try {
            synchronized(lock) {
                val wait = 1000 - (System.currentTimeMillis() - lastCallAt)
                if (wait > 0) Thread.sleep(wait)
                lastCallAt = System.currentTimeMillis()
            }
            val json = client.get()
                .uri("/reverse?format=jsonv2&zoom=18&addressdetails=1&lat={lat}&lon={lon}", lat, lng)
                .retrieve()
                .body(JsonNode::class.java) ?: return null
            val a = json.path("address")
            fun f(vararg keys: String) = keys.firstNotNullOfOrNull { k -> a.path(k).asText(null)?.takeIf { it.isNotBlank() } }

            val road = f("road", "pedestrian", "footway", "residential")
            val number = f("house_number")
            val neighborhood = f("neighbourhood", "suburb", "quarter", "city_district")
            val city = f("city", "town", "village") ?: "Tuluá"
            val street = listOfNotNull(road, number?.let { "# $it" }).joinToString(" ").ifBlank { null }
            val address = listOfNotNull(street, neighborhood, city).distinct().joinToString(", ")
            val landmark = json.path("name").asText(null)?.takeIf { it.isNotBlank() && it != road }

            Cached(address.ifBlank { json.path("display_name").asText("") }, landmark, neighborhood)
        } catch (e: Exception) {
            log.debug("Nominatim no respondió ({}): {}", lat to lng, e.message)
            null
        }
    }
}
