package com.radiuscontrol

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.ObjectMapper
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.http.MediaType
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActions
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.junit.jupiter.Testcontainers
import org.testcontainers.utility.DockerImageName
import java.util.UUID

/**
 * Boots the full application against a real PostGIS database (same image as docker-compose),
 * so Flyway migrations, JPA mappings and security run exactly as in production.
 * Skipped automatically when Docker is not available (they always run in CI).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
abstract class IntegrationTestBase {

    @Autowired
    protected lateinit var mockMvc: MockMvc

    @Autowired
    protected lateinit var objectMapper: ObjectMapper

    companion object {
        // Shared by every test class: started once per JVM, stopped by Testcontainers' reaper
        private val postgres: PostgreSQLContainer<*> by lazy {
            PostgreSQLContainer(
                DockerImageName.parse("postgis/postgis:16-3.4").asCompatibleSubstituteFor("postgres")
            ).also { it.start() }
        }

        @JvmStatic
        @DynamicPropertySource
        fun properties(registry: DynamicPropertyRegistry) {
            registry.add("spring.datasource.url") { postgres.jdbcUrl }
            registry.add("spring.datasource.username") { postgres.username }
            registry.add("spring.datasource.password") { postgres.password }
            registry.add("app.jwt.secret") { "test-secret-test-secret-test-secret-0123456789" }
            registry.add("app.jwt.expiration-minutes") { "60" }
        }
    }

    protected fun postJson(url: String, body: Any, token: String? = null): ResultActions {
        val request = post(url)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(body))
        if (token != null) request.header("Authorization", "Bearer $token")
        return mockMvc.perform(request)
    }

    protected fun getWithToken(url: String, token: String?): ResultActions {
        val request = get(url)
        if (token != null) request.header("Authorization", "Bearer $token")
        return mockMvc.perform(request)
    }

    protected fun json(result: ResultActions): JsonNode =
        objectMapper.readTree(result.andReturn().response.contentAsString)

    /** Registers a fresh user and returns its JWT. */
    protected fun registerUser(name: String = "Usuario Prueba"): String {
        val email = "user-${UUID.randomUUID()}@radius.test"
        val result = postJson(
            "/api/auth/register",
            mapOf("name" to name, "email" to email, "password" to "password123")
        )
        return json(result)["token"].asText()
    }
}
