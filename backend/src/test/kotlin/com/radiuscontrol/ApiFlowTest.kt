package com.radiuscontrol

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.ObjectMapper
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.testcontainers.service.connection.ServiceConnection
import org.springframework.http.MediaType
import org.springframework.mock.web.MockMultipartFile
import org.springframework.test.context.TestPropertySource
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActions
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.testcontainers.containers.PostgreSQLContainer
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import org.testcontainers.utility.DockerImageName

/** Flujo de punta a punta sobre la API con los datos demo cargados. */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
@TestPropertySource(
    properties = [
        "app.jwt.secret=test-secret-test-secret-test-secret-1234",
        "app.operator.email=operador@test.local",
        "app.operator.password=Operador123",
        "app.demo-data.enabled=true",
        "app.geocoding.enabled=false",
        "app.storage.dir=target/test-uploads",
    ]
)
class ApiFlowTest {

    companion object {
        @Container
        @ServiceConnection
        @JvmStatic
        val postgis: PostgreSQLContainer<*> = PostgreSQLContainer(
            DockerImageName.parse("postgis/postgis:16-3.4").asCompatibleSubstituteFor("postgres")
        )
    }

    @Autowired lateinit var mvc: MockMvc
    @Autowired lateinit var json: ObjectMapper

    private fun ResultActions.body(): JsonNode = json.readTree(andReturn().response.contentAsString)

    private fun login(identifier: String, password: String): String =
        mvc.perform(
            post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("""{"identifier":"$identifier","password":"$password"}""")
        ).andExpect(status().isOk).body()["token"].asText()

    private fun createAlert(token: String, lat: Double, lng: Double, type: String = "INSEGURIDAD") =
        mvc.perform(
            post("/api/alerts").header("Authorization", "Bearer $token").contentType(MediaType.APPLICATION_JSON)
                .content(
                    """{"type":"$type","urgency":"ALTA","description":"Robo en la esquina de la cuadra de prueba",
                        "location":{"lat":$lat,"lng":$lng,"address":"Calle de prueba","source":"GPS","accuracyM":5}}"""
                )
        )

    @Test
    fun `flujo completo ciudadano y operador`() {
        // Login por correo y por cédula
        val laura = login("laura.gomez@example.com", "Ciudadano123")
        val andres = login("1116345678", "Ciudadano123")
        val operator = login("operador@test.local", "Operador123")

        // Credenciales incorrectas → 401
        mvc.perform(
            post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""{"identifier":"laura.gomez@example.com","password":"mala1234"}""")
        ).andExpect(status().isUnauthorized)

        // Registro de un ciudadano nuevo: queda sin verificar y recibe token; correo o cédula repetidos → 409
        val registro = """{"fullName":"Ciudadana Nueva","documentNumber":"1234509876","email":"nueva@example.com",
            "phone":"3001234567","password":"password123","acceptsDataPolicy":true}"""
        val nueva = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(registro))
            .andExpect(status().isCreated).body()
        assertThat(nueva["token"].asText()).isNotBlank()
        assertThat(nueva["user"]["emailVerified"].asBoolean()).isFalse()
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(registro))
            .andExpect(status().isConflict)
        // Datos inválidos (sin consentimiento, celular mal escrito) → 400
        mvc.perform(
            post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(
                """{"fullName":"X Y Z","documentNumber":"12","email":"malo","phone":"123","password":"corta","acceptsDataPolicy":false}"""
            )
        ).andExpect(status().isBadRequest)

        // Ciudadano sin verificar no puede reportar
        val santiago = login("santiago.arango@example.com", "Ciudadano123")
        createAlert(santiago, 4.0800, -76.1900).andExpect(status().isForbidden)

        // Dos reportes del mismo tipo en la misma cuadra → mismo incidente, radicados distintos
        val first = createAlert(laura, 4.0790, -76.1960).andExpect(status().isCreated).body()
        val second = createAlert(andres, 4.0792, -76.1958).andExpect(status().isCreated).body()
        assertThat(second["id"].asText()).isNotEqualTo(first["id"].asText())
        assertThat(second["incidentId"].asLong()).isEqualTo(first["incidentId"].asLong())
        assertThat(second["reportCount"].asInt()).isEqualTo(2)
        assertThat(first["quadrant"]["id"].asText()).isEqualTo("C4")

        // Otro tipo en la misma cuadra → incidente distinto
        val medical = createAlert(laura, 4.0791, -76.1959, "EMERGENCIA_MEDICA").andExpect(status().isCreated).body()
        assertThat(medical["incidentId"].asLong()).isNotEqualTo(first["incidentId"].asLong())

        // El ciudadano no ve radicados ajenos; tampoco puede usar el panel
        mvc.perform(get("/api/alerts/${second["id"].asText()}").header("Authorization", "Bearer $laura")).andExpect(status().isNotFound)
        mvc.perform(get("/api/dispatch/queue").header("Authorization", "Bearer $laura")).andExpect(status().isForbidden)

        // Adjunto: una imagen PNG mínima
        val png = byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A) + ByteArray(64)
        mvc.perform(
            multipart("/api/alerts/${first["id"].asText()}/attachments")
                .file(MockMultipartFile("file", "foto.png", "image/png", png))
                .header("Authorization", "Bearer $laura")
        ).andExpect(status().isCreated)

        // La cola del operador muestra un solo elemento por incidente
        val queue = mvc.perform(get("/api/dispatch/queue").header("Authorization", "Bearer $operator")).andExpect(status().isOk).body()
        val grouped = queue.filter { it["incidentId"].asLong() == first["incidentId"].asLong() }
        assertThat(grouped).hasSize(1)
        assertThat(grouped[0]["linkedAlerts"]).hasSize(2)
        assertThat(queue.size()).isGreaterThanOrEqualTo(6) // + los incidentes abiertos de los datos demo

        // Estados: no se puede saltar ni retroceder
        val id = first["id"].asText()
        fun setStatus(s: String) = mvc.perform(
            patch("/api/alerts/$id/status").header("Authorization", "Bearer $operator")
                .contentType(MediaType.APPLICATION_JSON).content("""{"status":"$s"}""")
        )
        setStatus("ATENDIDA").andExpect(status().isConflict)
        setStatus("EN_REVISION").andExpect(status().isOk)
        setStatus("ATENDIDA").andExpect(status().isOk)
        setStatus("EN_REVISION").andExpect(status().isConflict)

        // Al atender el incidente, el radicado del otro ciudadano también queda atendido
        val andresView = mvc.perform(get("/api/alerts/${second["id"].asText()}").header("Authorization", "Bearer $andres")).body()
        assertThat(andresView["status"].asText()).isEqualTo("ATENDIDA")

        // Estadísticas
        val stats = mvc.perform(get("/api/dispatch/stats?window=24H").header("Authorization", "Bearer $operator")).andExpect(status().isOk).body()
        assertThat(stats["totalToday"].asInt()).isGreaterThan(0)
        assertThat(stats["activeAlerts"].asInt()).isGreaterThan(0)

        // Cuadrantes: el operador reemplaza el polígono de C1 por uno que cubre el punto (4.0790, -76.1960),
        // que hoy cae en C4; las alertas nuevas se asignan con la forma nueva
        val c1 = mvc.perform(get("/api/quadrants/geometry").header("Authorization", "Bearer $operator"))
            .andExpect(status().isOk).body().first { it["id"].asText() == "C1" }
        assertThat(c1["polygon"].size()).isGreaterThanOrEqualTo(4)
        assertThat(c1["official"].asBoolean()).isFalse()
        fun putC1(polygon: String, token: String = operator) = mvc.perform(
            put("/api/quadrants/C1").header("Authorization", "Bearer $token").contentType(MediaType.APPLICATION_JSON)
                .content("""{"name":"Norte oficial","zone":"Zona Norte","station":"Estación Norte Tuluá",
                    "etaMinMinutes":9,"etaMaxMinutes":14,"official":true,"polygon":$polygon}""")
        )
        val nuevo = "[[4.0770,-76.1990],[4.0770,-76.1930],[4.0810,-76.1930],[4.0810,-76.1990]]"
        val result = putC1(nuevo).andExpect(status().isOk).body()
        assertThat(result["quadrant"]["official"].asBoolean()).isTrue()
        assertThat(result["quadrant"]["updatedBy"].asText()).isNotBlank()
        assertThat(result["warnings"].size()).isGreaterThan(0) // se solapa con C4: se avisa, no se bloquea
        val reasignada = createAlert(andres, 4.0790, -76.1961, "OTRO").andExpect(status().isCreated).body()
        assertThat(reasignada["quadrant"]["id"].asText()).isEqualTo("C1")

        // Polígono inválido (contorno cruzado), muy pocos vértices, fuera de Tuluá y ciudadano sin permiso
        putC1("[[4.0770,-76.1990],[4.0810,-76.1930],[4.0770,-76.1930],[4.0810,-76.1990]]").andExpect(status().isUnprocessableEntity)
        putC1("[[4.0770,-76.1990],[4.0810,-76.1930]]").andExpect(status().isBadRequest)
        putC1("[[-76.1990,4.0770],[-76.1930,4.0770],[-76.1930,4.0810]]").andExpect(status().isUnprocessableEntity)
        putC1(nuevo, laura).andExpect(status().isForbidden)
    }
}
