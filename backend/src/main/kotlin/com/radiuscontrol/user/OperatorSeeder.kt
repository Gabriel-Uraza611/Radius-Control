package com.radiuscontrol.user

import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.core.annotation.Order
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Component
import org.springframework.transaction.annotation.Transactional
import java.time.OffsetDateTime

/**
 * Crea la cuenta del operador de la sala de monitoreo al arrancar, si no existe.
 * Los operadores no se registran desde la app; sus datos vienen de variables de entorno:
 * OPERATOR_EMAIL, OPERATOR_PASSWORD, OPERATOR_NAME. Si OPERATOR_PASSWORD está vacío, no se crea.
 */
@Component
@Order(1)
class OperatorSeeder(
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder,
    @Value("\${app.operator.email}") private val email: String,
    @Value("\${app.operator.password}") private val password: String,
    @Value("\${app.operator.name}") private val name: String
) : ApplicationRunner {

    private val log = LoggerFactory.getLogger(javaClass)

    @Transactional
    override fun run(args: ApplicationArguments) {
        val normalizedEmail = email.trim().lowercase()
        if (userRepository.existsByEmail(normalizedEmail)) return

        if (password.isBlank()) {
            log.warn("OPERATOR_PASSWORD no está definido: no se creó la cuenta del operador ({})", normalizedEmail)
            return
        }
        require(password.length >= 8) { "OPERATOR_PASSWORD debe tener al menos 8 caracteres" }

        userRepository.save(
            User(
                role = Role.OPERATOR,
                fullName = name.trim(),
                email = normalizedEmail,
                passwordHash = passwordEncoder.encode(password),
                emailVerifiedAt = OffsetDateTime.now()
            )
        )
        log.info("Cuenta de operador creada: {}", normalizedEmail)
    }
}
