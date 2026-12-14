package com.radiuscontrol.shared.config

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test
import org.springframework.mock.web.MockHttpServletRequest

class CorsConfigTest {

    private val frontend = "https://radius-control-web.onrender.com"

    private val config = CorsConfig(listOf(frontend))
        .corsConfigurationSource()
        .getCorsConfiguration(MockHttpServletRequest("POST", "/api/auth/login"))!!

    @Test
    fun `configured frontend origin is allowed`() {
        assertEquals(frontend, config.checkOrigin(frontend))
    }

    @Test
    fun `other origins are rejected`() {
        assertNull(config.checkOrigin("https://example.com"))
    }
}
