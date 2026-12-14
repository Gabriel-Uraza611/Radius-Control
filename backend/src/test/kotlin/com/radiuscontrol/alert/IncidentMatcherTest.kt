package com.radiuscontrol.alert

import com.radiuscontrol.shared.geo.GeoUtils
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.argumentCaptor
import org.mockito.kotlin.doReturn
import org.mockito.kotlin.eq
import org.mockito.kotlin.mock
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import java.time.Duration
import java.time.OffsetDateTime
import java.util.UUID

/**
 * Duplicate detection rules (guide section 1.3). Category and time window are filtered in
 * the SQL query (checked here through the arguments sent to the repository; the real query
 * runs in AlertFlowTest); the exact radius and "closest wins" are applied in the matcher.
 */
class IncidentMatcherTest {

    private val radius = 150.0
    private val window = 30

    // Parque Boyacá, Tuluá
    private val lat = 4.0847
    private val lng = -76.1954

    private lateinit var repository: IncidentRepository
    private lateinit var matcher: IncidentMatcher

    @BeforeEach
    fun setUp() {
        repository = mock()
        matcher = IncidentMatcher(repository, radius, window)
    }

    private fun incident(lat: Double, lng: Double, category: Category = Category.ROBBERY) =
        Incident(id = UUID.randomUUID(), category = category, lat = lat, lng = lng)

    private fun candidates(vararg incidents: Incident) {
        whenever(repository.findCandidates(any(), any(), any(), any(), any(), any())) doReturn incidents.toList()
    }

    @Test
    fun `no candidates means a new incident`() {
        candidates()
        assertNull(matcher.findMatch(Category.ROBBERY, lat, lng))
    }

    @Test
    fun `nearby incident of the same category is merged`() {
        val near = incident(lat + 0.0005, lng) // ~55 m
        candidates(near)
        assertEquals(near, matcher.findMatch(Category.ROBBERY, lat, lng))
    }

    @Test
    fun `candidate inside the bounding box but outside the radius is ignored`() {
        // Near the box corner: ~150 m north and ~150 m east => ~210 m away
        val box = GeoUtils.boundingBox(lat, lng, radius)
        candidates(incident(lat + (box.maxLat - lat) * 0.99, lng + (box.maxLng - lng) * 0.99))
        assertNull(matcher.findMatch(Category.ROBBERY, lat, lng))
    }

    @Test
    fun `closest of several candidates wins`() {
        val far = incident(lat + 0.0012, lng)   // ~133 m
        val close = incident(lat + 0.0003, lng) // ~33 m
        val mid = incident(lat, lng + 0.0008)   // ~89 m
        candidates(far, close, mid)
        assertEquals(close, matcher.findMatch(Category.ROBBERY, lat, lng))
    }

    @Test
    fun `query is restricted to the same category and the time window`() {
        candidates()
        val before = OffsetDateTime.now()
        matcher.findMatch(Category.ASSAULT, lat, lng)

        val since = argumentCaptor<OffsetDateTime>()
        val minLat = argumentCaptor<Double>()
        val maxLat = argumentCaptor<Double>()
        verify(repository).findCandidates(
            eq(Category.ASSAULT), since.capture(), minLat.capture(), maxLat.capture(), any(), any()
        )

        val minutesBack = Duration.between(since.firstValue, before).toMinutes()
        assertTrue(minutesBack in (window - 1)..window, "window was $minutesBack min")
        assertTrue(minLat.firstValue < lat && lat < maxLat.firstValue)
    }
}
