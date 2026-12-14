package com.radiuscontrol.user

import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface UserRepository : JpaRepository<User, UUID> {
    fun findByEmail(email: String): User?
    fun findByDocumentNumber(documentNumber: String): User?
    fun existsByEmail(email: String): Boolean
    fun existsByDocumentNumber(documentNumber: String): Boolean
    fun existsByRole(role: Role): Boolean
}
