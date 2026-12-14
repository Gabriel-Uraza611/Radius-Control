package com.radiuscontrol.shared.geo

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class GeoUtilsTest {

    // Parque Boyacá, Tuluá
    private val lat = 4.0847
    private val lng = -76.1954

    @Test
    fun `distance to the same point is zero`() {
        assertEquals(0.0, GeoUtils.haversineDistance(lat, lng, lat, lng), 1e-9)
    }

    @Test
    fun `0_001 degrees of latitude is about 111 meters`() {
        val d = GeoUtils.haversineDistance(lat, lng, lat + 0.001, lng)
        assertEquals(111.2, d, 0.5)
    }

    @Test
    fun `distance is symmetric`() {
        val a = GeoUtils.haversineDistance(lat, lng, 4.09, -76.20)
        val b = GeoUtils.haversineDistance(4.09, -76.20, lat, lng)
        assertEquals(a, b, 1e-9)
    }

    @Test
    fun `bounding box contains every point within the radius`() {
        val radius = 150.0
        val box = GeoUtils.boundingBox(lat, lng, radius)
        // Points exactly at the radius in the four cardinal directions
        val dLat = radius / 111320.0
        assertTrue(lat + dLat * 0.999 <= box.maxLat)
        assertTrue(lat - dLat * 0.999 >= box.minLat)
        assertTrue(box.minLng < lng && lng < box.maxLng)
        val east = GeoUtils.haversineDistance(lat, lng, lat, box.maxLng)
        assertEquals(radius, east, 1.0)
    }
}
