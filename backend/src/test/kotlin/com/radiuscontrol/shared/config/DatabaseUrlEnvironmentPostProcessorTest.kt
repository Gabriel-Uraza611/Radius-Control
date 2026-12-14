package com.radiuscontrol.shared.config

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.boot.SpringApplication
import org.springframework.core.env.MapPropertySource
import org.springframework.core.env.StandardEnvironment

class DatabaseUrlEnvironmentPostProcessorTest {

    private val processor = DatabaseUrlEnvironmentPostProcessor()

    /** Environment without the machine's real variables, so a local DATABASE_URL can't leak in. */
    private fun environmentWith(vararg pairs: Pair<String, Any>) = StandardEnvironment().apply {
        propertySources.remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME)
        propertySources.remove(StandardEnvironment.SYSTEM_PROPERTIES_PROPERTY_SOURCE_NAME)
        propertySources.addFirst(MapPropertySource("test", mapOf(*pairs)))
    }

    @Test
    fun `Render connection string overrides the compose datasource settings`() {
        val env = environmentWith(
            "DATABASE_URL" to "postgresql://radius:s3cret@dpg-abc123-a:5432/radius_control",
            "spring.datasource.url" to "jdbc:postgresql://db:5432/radius_control",
            "spring.datasource.username" to "user"
        )
        processor.postProcessEnvironment(env, SpringApplication())

        assertEquals("jdbc:postgresql://dpg-abc123-a:5432/radius_control", env.getProperty("spring.datasource.url"))
        assertEquals("radius", env.getProperty("spring.datasource.username"))
        assertEquals("s3cret", env.getProperty("spring.datasource.password"))
    }

    @Test
    fun `postgres scheme, default port and query parameters are supported`() {
        val props = DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties(
            "postgres://user:pw@ep-cool-name.us-east-2.aws.neon.tech/neondb?sslmode=require"
        )
        assertEquals(
            "jdbc:postgresql://ep-cool-name.us-east-2.aws.neon.tech:5432/neondb?sslmode=require",
            props["spring.datasource.url"]
        )
    }

    @Test
    fun `percent-encoded credentials are decoded and a plus stays a plus`() {
        val props = DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties(
            "postgresql://app%40team:p%3Ass+word@db.example.com:6543/app"
        )
        assertEquals("app@team", props["spring.datasource.username"])
        assertEquals("p:ss+word", props["spring.datasource.password"])
        assertEquals("jdbc:postgresql://db.example.com:6543/app", props["spring.datasource.url"])
    }

    @Test
    fun `without DATABASE_URL nothing changes`() {
        val env = environmentWith("spring.datasource.url" to "jdbc:postgresql://db:5432/radius_control")
        processor.postProcessEnvironment(env, SpringApplication())

        assertEquals("jdbc:postgresql://db:5432/radius_control", env.getProperty("spring.datasource.url"))
        assertFalse(env.propertySources.contains(DatabaseUrlEnvironmentPostProcessor.PROPERTY_SOURCE_NAME))
    }

    @Test
    fun `invalid URLs are rejected without echoing the password`() {
        val wrongScheme = assertThrows<IllegalArgumentException> {
            DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties("mysql://user:topsecret@host/db")
        }
        assertFalse(wrongScheme.message!!.contains("topsecret"))

        val malformed = assertThrows<IllegalArgumentException> {
            DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties("postgresql://user:top secret@host/db")
        }
        assertFalse(malformed.message!!.contains("secret"))

        assertThrows<IllegalArgumentException> {
            DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties("postgresql://user:pw@host")
        }
    }
}
