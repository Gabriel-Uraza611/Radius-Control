package com.radiuscontrol.auth

import com.radiuscontrol.mail.CodePurpose
import com.radiuscontrol.mail.MailService
import com.radiuscontrol.shared.error.ApiException
import com.radiuscontrol.user.User
import org.springframework.beans.factory.annotation.Value
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.nio.charset.StandardCharsets
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Duration
import java.time.OffsetDateTime
import java.util.HexFormat
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * Códigos de 6 dígitos por correo (tabla email_verifications).
 * Se guarda un HMAC del código, vence en 15 min, máximo 5 intentos, reenvío cada 60 s y 5 por hora.
 */
@Service
class VerificationService(
    private val jdbc: JdbcTemplate,
    private val mail: MailService,
    @Value("\${app.jwt.secret}") secret: String
) {
    private val random = SecureRandom()
    private val key = SecretKeySpec(secret.toByteArray(StandardCharsets.UTF_8), "HmacSHA256")

    companion object {
        val TTL: Duration = Duration.ofMinutes(15)
        val COOLDOWN: Duration = Duration.ofSeconds(60)
        const val MAX_PER_HOUR = 5
        const val MAX_ATTEMPTS = 5
    }

    private fun hash(user: User, code: String): String {
        val mac = Mac.getInstance("HmacSHA256").apply { init(key) }
        return HexFormat.of().formatHex(mac.doFinal("${user.id}:$code".toByteArray(StandardCharsets.UTF_8)))
    }

    /** Genera y envía un código nuevo. `enforceLimits` = false para el envío automático tras el registro. */
    @Transactional
    fun issue(user: User, purpose: CodePurpose, enforceLimits: Boolean = true) {
        if (enforceLimits) {
            val last = jdbc.queryForList(
                "SELECT created_at FROM email_verifications WHERE user_id = ? AND purpose = ? ORDER BY created_at DESC LIMIT 1",
                OffsetDateTime::class.java, user.id, purpose.name
            ).firstOrNull()
            if (last != null && last.isAfter(OffsetDateTime.now().minus(COOLDOWN))) {
                throw ApiException.tooManyRequests("Espere un minuto antes de pedir otro código")
            }
            val lastHour = jdbc.queryForObject(
                "SELECT count(*) FROM email_verifications WHERE user_id = ? AND purpose = ? AND created_at > now() - interval '1 hour'",
                Int::class.java, user.id, purpose.name
            ) ?: 0
            if (lastHour >= MAX_PER_HOUR) throw ApiException.tooManyRequests("Demasiadas solicitudes. Intente más tarde")
        }

        // Invalida los códigos anteriores del mismo propósito
        jdbc.update(
            "UPDATE email_verifications SET consumed_at = now() WHERE user_id = ? AND purpose = ? AND consumed_at IS NULL",
            user.id, purpose.name
        )
        val code = String.format("%06d", random.nextInt(1_000_000))
        jdbc.update(
            "INSERT INTO email_verifications (user_id, purpose, code_hash, expires_at) VALUES (?, ?, ?, ?)",
            user.id, purpose.name, hash(user, code), OffsetDateTime.now().plus(TTL)
        )
        mail.sendCode(user.email, user.fullName, code, purpose)
    }

    /** Valida y consume el código. Lanza ApiException si es inválido, vencido o se agotaron los intentos. */
    @Transactional(noRollbackFor = [ApiException::class])
    fun consume(user: User, purpose: CodePurpose, code: String) {
        val row = jdbc.queryForList(
            """SELECT id, code_hash, attempts, expires_at FROM email_verifications
               WHERE user_id = ? AND purpose = ? AND consumed_at IS NULL
               ORDER BY created_at DESC LIMIT 1 FOR UPDATE""",
            user.id, purpose.name
        ).firstOrNull() ?: throw ApiException.badRequest("CODE_INVALID", "No hay un código vigente. Solicite uno nuevo")

        val id = (row["id"] as Number).toLong()
        val attempts = (row["attempts"] as Number).toInt()
        val expiresAt = (row["expires_at"] as java.sql.Timestamp).toInstant()

        if (expiresAt.isBefore(java.time.Instant.now())) {
            throw ApiException.badRequest("CODE_EXPIRED", "El código venció. Solicite uno nuevo")
        }
        if (attempts >= MAX_ATTEMPTS) {
            throw ApiException.badRequest("CODE_LOCKED", "Se agotaron los intentos. Solicite un código nuevo")
        }
        val ok = MessageDigest.isEqual(
            (row["code_hash"] as String).toByteArray(), hash(user, code).toByteArray()
        )
        if (!ok) {
            jdbc.update("UPDATE email_verifications SET attempts = attempts + 1 WHERE id = ?", id)
            val left = MAX_ATTEMPTS - attempts - 1
            throw ApiException.badRequest("CODE_INVALID", "Código incorrecto. Le quedan $left intentos")
        }
        jdbc.update("UPDATE email_verifications SET consumed_at = now() WHERE id = ?", id)
    }
}
