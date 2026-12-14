package com.radiuscontrol.alert

import com.radiuscontrol.IntegrationTestBase
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.util.concurrent.atomic.AtomicInteger

/**
 * Guide B3 acceptance, end to end over HTTP + Postgres: two nearby reports of the same
 * category become one incident with reportCount=2; a far one or another category is a new incident.
 */
class AlertFlowTest : IntegrationTestBase() {

    companion object {
        // Each test works in its own area of Tuluá so tests don't merge into each other's incidents
        private val area = AtomicInteger(0)
    }

    private fun freshSpot(): Pair<Double, Double> {
        val i = area.incrementAndGet()
        return Pair(4.0847 + i * 0.01, -76.1954)
    }

    private fun report(token: String, lat: Double, lng: Double, category: String = "ROBBERY") =
        postJson(
            "/api/alerts",
            mapOf("category" to category, "description" to "Robo de celular", "lat" to lat, "lng" to lng),
            token
        )

    @Test
    fun `two nearby reports of the same crime are merged into one incident`() {
        val (lat, lng) = freshSpot()

        val first = json(report(registerUser(), lat, lng).andExpect(status().isOk))
        assertFalse(first["merged"].asBoolean())
        assertEquals(1, first["incident"]["reportCount"].asInt())

        // ~55 m away, another user
        val second = json(report(registerUser(), lat + 0.0005, lng).andExpect(status().isOk))
        assertTrue(second["merged"].asBoolean())
        assertEquals(2, second["incident"]["reportCount"].asInt())
        assertEquals(first["incident"]["id"].asText(), second["incident"]["id"].asText())
    }

    @Test
    fun `a far report creates a new incident`() {
        val (lat, lng) = freshSpot()
        val first = json(report(registerUser(), lat, lng).andExpect(status().isOk))
        // ~330 m away
        val far = json(report(registerUser(), lat + 0.003, lng).andExpect(status().isOk))
        assertFalse(far["merged"].asBoolean())
        assertNotEquals(first["incident"]["id"].asText(), far["incident"]["id"].asText())
    }

    @Test
    fun `another category at the same spot creates a new incident`() {
        val (lat, lng) = freshSpot()
        val robbery = json(report(registerUser(), lat, lng, "ROBBERY").andExpect(status().isOk))
        val vandalism = json(report(registerUser(), lat, lng, "VANDALISM").andExpect(status().isOk))
        assertFalse(vandalism["merged"].asBoolean())
        assertNotEquals(robbery["incident"]["id"].asText(), vandalism["incident"]["id"].asText())
    }

    @Test
    fun `the same user cannot report the same incident twice`() {
        val (lat, lng) = freshSpot()
        val token = registerUser()
        report(token, lat, lng).andExpect(status().isOk)
        report(token, lat + 0.0002, lng).andExpect(status().isConflict)
    }

    @Test
    fun `active incidents are listed without exposing the reporter`() {
        val (lat, lng) = freshSpot()
        val token = registerUser()
        val created = json(report(token, lat, lng).andExpect(status().isOk))
        val id = created["incident"]["id"].asText()

        val list = json(getWithToken("/api/incidents/active", token).andExpect(status().isOk))
        val mine = list.firstOrNull { it["id"].asText() == id }
        assertTrue(mine != null, "created incident is in /api/incidents/active")

        // Ley 1581: incident DTOs carry no data about who reported it
        val fields = mine!!.fieldNames().asSequence().toSet()
        assertTrue(fields.none { it.contains("user", ignoreCase = true) || it.contains("email", ignoreCase = true) }, "fields: $fields")
    }

    @Test
    fun `creating an alert requires a token`() {
        val (lat, lng) = freshSpot()
        postJson("/api/alerts", mapOf("category" to "ROBBERY", "lat" to lat, "lng" to lng))
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `out of range coordinates are rejected`() {
        postJson("/api/alerts", mapOf("category" to "ROBBERY", "lat" to 95.0, "lng" to 0.0), registerUser())
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.fieldErrors.lat").exists())
    }
}
