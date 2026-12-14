package com.radiuscontrol.shared.config

import org.springframework.boot.SpringApplication
import org.springframework.boot.env.EnvironmentPostProcessor
import org.springframework.core.env.ConfigurableEnvironment
import org.springframework.core.env.MapPropertySource
import java.net.URI
import java.net.URISyntaxException
import java.net.URLDecoder
import java.nio.charset.StandardCharsets

/**
 * Hosting platforms (Render, Railway, Neon, Supabase...) hand out the database as a single URL:
 * `postgres[ql]://user:password@host[:port]/database[?params]`.
 *
 * When DATABASE_URL is set, it is translated into the JDBC URL and credentials Spring expects,
 * taking precedence over the POSTGRES_* / DB_HOST variables used by docker compose.
 * Registered in META-INF/spring.factories.
 */
class DatabaseUrlEnvironmentPostProcessor : EnvironmentPostProcessor {

    override fun postProcessEnvironment(environment: ConfigurableEnvironment, application: SpringApplication) {
        val databaseUrl = environment.getProperty(DATABASE_URL)?.trim()
        if (databaseUrl.isNullOrEmpty()) return
        environment.propertySources.addFirst(
            MapPropertySource(PROPERTY_SOURCE_NAME, toDataSourceProperties(databaseUrl))
        )
    }

    companion object {
        const val DATABASE_URL = "DATABASE_URL"
        const val PROPERTY_SOURCE_NAME = "databaseUrl"
        private const val DEFAULT_PORT = 5432

        /** Error messages never include the URL: it carries the password. */
        fun toDataSourceProperties(databaseUrl: String): Map<String, Any> {
            val uri = try {
                URI(databaseUrl)
            } catch (e: URISyntaxException) {
                throw IllegalArgumentException("$DATABASE_URL is not a valid URL: ${e.reason} (index ${e.index})")
            }
            require(uri.scheme == "postgres" || uri.scheme == "postgresql") {
                "$DATABASE_URL must start with postgres:// or postgresql://"
            }
            val host = uri.host
            require(!host.isNullOrEmpty()) { "$DATABASE_URL has no host" }
            val database = uri.rawPath.orEmpty().removePrefix("/")
            require(database.isNotEmpty()) { "$DATABASE_URL has no database name" }

            val port = if (uri.port == -1) DEFAULT_PORT else uri.port
            val query = uri.rawQuery?.let { "?$it" }.orEmpty()
            val properties = mutableMapOf<String, Any>(
                "spring.datasource.url" to "jdbc:postgresql://$host:$port/$database$query"
            )
            uri.rawUserInfo?.let { userInfo ->
                properties["spring.datasource.username"] = decode(userInfo.substringBefore(':'))
                if (':' in userInfo) {
                    properties["spring.datasource.password"] = decode(userInfo.substringAfter(':'))
                }
            }
            return properties
        }

        // Percent-decoding only: in a URL's user info '+' is a literal plus, not a space
        private fun decode(value: String): String =
            URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8)
    }
}
