package com.radiuscontrol.user

import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
@Transactional(readOnly = true)
class UserService(private val userRepository: UserRepository) {

    fun findById(id: UUID): User? = userRepository.findById(id).orElse(null)

    /** Busca por correo (sin importar mayúsculas) o por cédula. */
    fun findByIdentifier(identifier: String): User? {
        val value = identifier.trim()
        return if (value.contains('@')) userRepository.findByEmail(value.lowercase())
        else userRepository.findByDocumentNumber(value)
    }

    fun existsByEmail(email: String): Boolean = userRepository.existsByEmail(email.trim().lowercase())

    fun existsByDocumentNumber(documentNumber: String): Boolean =
        userRepository.existsByDocumentNumber(documentNumber.trim())

    @Transactional
    fun save(user: User): User = userRepository.save(user)
}
