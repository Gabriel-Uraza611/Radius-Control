package com.radiuscontrol.auth

import com.radiuscontrol.mail.CodePurpose
import com.radiuscontrol.shared.error.ApiException
import com.radiuscontrol.user.Role
import com.radiuscontrol.user.User
import com.radiuscontrol.user.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.OffsetDateTime
import java.util.UUID

@Service
class AuthService(
    private val users: UserRepository,
    private val jwt: JwtService,
    private val encoder: PasswordEncoder,
    private val verification: VerificationService,
    private val rateLimiter: LoginRateLimiter
) {
    private fun response(user: User) = AuthResponse(jwt.generateToken(user.id!!, user.role), UserDto.of(user))

    private fun findByEmail(email: String) = users.findByEmail(email.trim().lowercase())

    /** Registro del ciudadano. Queda sin verificar y se le envía el código por correo. */
    @Transactional
    fun register(req: RegisterRequest): AuthResponse {
        val email = req.email.trim().lowercase()
        if (users.existsByEmail(email)) throw ApiException.conflict("EMAIL_TAKEN", "Ya existe una cuenta con ese correo")
        if (users.existsByDocumentNumber(req.documentNumber)) {
            throw ApiException.conflict("DOCUMENT_TAKEN", "Ya existe una cuenta con esa cédula")
        }
        val user = users.saveAndFlush(
            User(
                role = Role.CITIZEN,
                fullName = req.fullName.trim().replace(Regex("\\s+"), " "),
                documentNumber = req.documentNumber,
                email = email,
                phone = req.phone,
                passwordHash = encoder.encode(req.password),
                dataConsentAt = OffsetDateTime.now()
            )
        )
        verification.issue(user, CodePurpose.VERIFY_EMAIL, enforceLimits = false)
        return response(user)
    }

    @Transactional
    fun login(req: LoginRequest, clientIp: String): AuthResponse {
        val key = "$clientIp|${req.identifier.trim().lowercase()}"
        rateLimiter.check(key)
        val value = req.identifier.trim()
        val user = (if (value.contains('@')) findByEmail(value) else users.findByDocumentNumber(value))
            ?.takeIf { encoder.matches(req.password, it.passwordHash) }
        if (user == null) {
            rateLimiter.fail(key)
            throw ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Correo, cédula o contraseña incorrectos")
        }
        if (!user.active) throw ApiException.forbidden("ACCOUNT_DISABLED", "La cuenta está desactivada")
        rateLimiter.reset(key)
        user.lastLoginAt = OffsetDateTime.now()
        return response(user)
    }

    @Transactional(readOnly = true)
    fun me(userId: UUID): UserDto =
        UserDto.of(users.findById(userId).orElseThrow { ApiException.notFound("Usuario no encontrado") })

    @Transactional(noRollbackFor = [ApiException::class])
    fun verifyEmail(req: VerifyEmailRequest): AuthResponse {
        val user = findByEmail(req.email) ?: throw ApiException.badRequest("CODE_INVALID", "Código incorrecto")
        if (!user.emailVerified) {
            verification.consume(user, CodePurpose.VERIFY_EMAIL, req.code)
            user.emailVerifiedAt = OffsetDateTime.now()
            users.save(user)
        }
        return response(user)
    }

    @Transactional
    fun resendCode(email: String) {
        val user = findByEmail(email) ?: return // no revela si el correo existe
        if (user.emailVerified) throw ApiException.badRequest("ALREADY_VERIFIED", "El correo ya está verificado")
        verification.issue(user, CodePurpose.VERIFY_EMAIL)
    }

    @Transactional
    fun forgotPassword(email: String) {
        val user = findByEmail(email)?.takeIf { it.active } ?: return
        try {
            verification.issue(user, CodePurpose.RESET_PASSWORD)
        } catch (e: ApiException) {
            // Respuesta neutra: no revela si el correo existe
        }
    }

    @Transactional(noRollbackFor = [ApiException::class])
    fun resetPassword(req: ResetPasswordRequest) {
        val user = findByEmail(req.email) ?: throw ApiException.badRequest("CODE_INVALID", "Código incorrecto")
        verification.consume(user, CodePurpose.RESET_PASSWORD, req.code)
        user.passwordHash = encoder.encode(req.newPassword)
        // Quien recupera la contraseña con un código del correo demuestra que el correo es suyo
        if (user.emailVerifiedAt == null) user.emailVerifiedAt = OffsetDateTime.now()
        users.save(user)
    }
}
