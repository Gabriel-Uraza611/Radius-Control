package com.radiuscontrol.auth

import com.radiuscontrol.IntegrationTestBase
import org.junit.jupiter.api.Test
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.util.UUID

/** Guide B2 acceptance: register/login return a token, /me works with it and is 401 without it, duplicate email is 409. */
class AuthFlowTest : IntegrationTestBase() {

    private fun newEmail() = "auth-${UUID.randomUUID()}@radius.test"

    @Test
    fun `register then login then me`() {
        val email = newEmail()

        postJson("/api/auth/register", mapOf("name" to "Ana", "email" to email, "password" to "password123"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.token").isNotEmpty)
            .andExpect(jsonPath("$.user.email").value(email))
            .andExpect(jsonPath("$.user.name").value("Ana"))

        val login = postJson("/api/auth/login", mapOf("email" to email, "password" to "password123"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.token").isNotEmpty)
        val token = json(login)["token"].asText()

        getWithToken("/api/auth/me", token)
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.email").value(email))
    }

    @Test
    fun `me without token is 401`() {
        getWithToken("/api/auth/me", null).andExpect(status().isUnauthorized)
    }

    @Test
    fun `me with a forged token is 401`() {
        getWithToken("/api/auth/me", "not.a.jwt").andExpect(status().isUnauthorized)
    }

    @Test
    fun `duplicate email is 409`() {
        val body = mapOf("name" to "Ana", "email" to newEmail(), "password" to "password123")
        postJson("/api/auth/register", body).andExpect(status().isOk)
        postJson("/api/auth/register", body).andExpect(status().isConflict)
    }

    @Test
    fun `wrong password is 401`() {
        val email = newEmail()
        postJson("/api/auth/register", mapOf("name" to "Ana", "email" to email, "password" to "password123"))
            .andExpect(status().isOk)
        postJson("/api/auth/login", mapOf("email" to email, "password" to "otra-clave"))
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `invalid registration data is 400`() {
        postJson("/api/auth/register", mapOf("name" to "", "email" to "no-es-email", "password" to "123"))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.fieldErrors.email").exists())
            .andExpect(jsonPath("$.fieldErrors.password").exists())
    }
}
