package com.radiuscontrol

import com.radiuscontrol.user.Role
import com.radiuscontrol.user.UserRepository
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.testcontainers.service.connection.ServiceConnection
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.test.context.TestPropertySource
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import org.testcontainers.utility.DockerImageName

/**
 * F0 · Verifica que las migraciones Flyway corren sobre PostGIS real, que el esquema
 * aplica las reglas de negocio básicas y que el operador inicial se crea.
 */
@SpringBootTest
@Testcontainers(disabledWithoutDocker = true)
@TestPropertySource(
    properties = [
        "app.jwt.secret=test-secret-test-secret-test-secret-1234",
        "app.operator.email=Operador@Test.local",
        "app.operator.password=Operador123",
    ]
)
class DatabaseSchemaTest {

    companion object {
        @Container
        @ServiceConnection
        @JvmStatic
        val postgis: PostgreSQLContainer<*> = PostgreSQLContainer(
            DockerImageName.parse("postgis/postgis:16-3.4").asCompatibleSubstituteFor("postgres")
        )
    }

    @Autowired lateinit var jdbc: JdbcTemplate
    @Autowired lateinit var users: UserRepository

    @Test
    fun `aplica todas las migraciones`() {
        val versions = jdbc.queryForList(
            "SELECT version FROM flyway_schema_history WHERE success ORDER BY installed_rank", String::class.java
        )
        assertThat(versions).containsExactly("1", "2", "3", "4", "5", "6", "7")
    }

    @Test
    fun `asigna el cuadrante por ubicacion con PostGIS`() {
        fun quadrantAt(lat: Double, lng: Double) = jdbc.queryForObject(
            "SELECT id FROM quadrants WHERE ST_Contains(area, ST_SetSRID(ST_MakePoint(?, ?), 4326))",
            String::class.java, lng, lat
        )
        assertThat(quadrantAt(4.0847, -76.1954)).isEqualTo("C4") // Centro
        assertThat(quadrantAt(4.1000, -76.1960)).isEqualTo("C1") // Norte
        assertThat(quadrantAt(4.0700, -76.1970)).isEqualTo("C5") // Sur
    }

    @Test
    fun `crea el operador inicial con correo verificado`() {
        val operator = users.findByEmail("operador@test.local")
        assertThat(operator).isNotNull
        assertThat(operator!!.role).isEqualTo(Role.OPERATOR)
        assertThat(operator.emailVerified).isTrue()
    }

    @Test
    fun `el ciudadano exige cedula, telefono y consentimiento`() {
        assertThatThrownBy {
            jdbc.update(
                "INSERT INTO users (role, full_name, email, password_hash) VALUES ('CITIZEN', 'Sin Datos', 'x@x.co', 'hash')"
            )
        }.isInstanceOf(DataIntegrityViolationException::class.java)
    }

    @Test
    fun `el historial solo permite estados hacia adelante`() {
        val incidentId = jdbc.queryForObject(
            """INSERT INTO incidents (type, urgency, center, quadrant_id)
               VALUES ('INSEGURIDAD', 'ALTA', ST_SetSRID(ST_MakePoint(-76.1954, 4.0847), 4326)::geography, 'C4')
               RETURNING id""",
            Long::class.java
        )
        val history = { from: String?, to: String ->
            jdbc.update(
                "INSERT INTO incident_status_history (incident_id, from_status, to_status) VALUES (?, ?, ?)",
                incidentId, from, to
            )
        }

        history(null, "RECIBIDA")
        history("RECIBIDA", "EN_REVISION")
        history("EN_REVISION", "ATENDIDA")
        assertThatThrownBy { history("ATENDIDA", "EN_REVISION") }.isInstanceOf(DataIntegrityViolationException::class.java)
        assertThatThrownBy { history("RECIBIDA", "ATENDIDA") }.isInstanceOf(DataIntegrityViolationException::class.java)
    }

    @Test
    fun `el radicado se genera con prefijo RC`() {
        val next = jdbc.queryForObject("SELECT 'RC-' || nextval('alert_radicado_seq')", String::class.java)
        assertThat(next).matches("RC-\\d{3,}")
    }
}
