package com.radiuscontrol.auth

import com.radiuscontrol.user.Role
import io.jsonwebtoken.Jwts
import io.jsonwebtoken.security.Keys
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.nio.charset.StandardCharsets
import java.time.Instant
import java.util.Date
import java.util.UUID
import javax.crypto.SecretKey

/** Datos que viajan dentro del JWT. */
data class AuthPrincipal(val userId: UUID, val role: Role) {
    /** `getName()` del Principal en STOMP: permite enviar a /user/{userId}/queue/... */
    override fun toString(): String = userId.toString()
}

@Component
class JwtService(
    @Value("\${app.jwt.secret}") secret: String,
    @Value("\${app.jwt.expiration-minutes}") private val expirationMinutes: Long
) {
    private val key: SecretKey

    init {
        require(secret.length >= 32) { "JWT_SECRET debe tener al menos 32 caracteres" }
        key = Keys.hmacShaKeyFor(secret.toByteArray(StandardCharsets.UTF_8))
    }

    fun generateToken(userId: UUID, role: Role): String {
        val now = Instant.now()
        return Jwts.builder()
            .subject(userId.toString())
            .claim("role", role.name)
            .issuedAt(Date.from(now))
            .expiration(Date.from(now.plusSeconds(expirationMinutes * 60)))
            .signWith(key)
            .compact()
    }

    /** Devuelve el principal si el token es válido; null si es inválido o expiró. */
    fun parse(token: String): AuthPrincipal? = try {
        val claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).payload
        AuthPrincipal(UUID.fromString(claims.subject), Role.valueOf(claims.get("role", String::class.java)))
    } catch (e: Exception) {
        null
    }
}
