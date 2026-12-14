package com.radiuscontrol.user

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.OffsetDateTime
import java.util.UUID

enum class Role { CITIZEN, OPERATOR }

/** Ciudadano u operador. Tabla `users` (migración V2). */
@Entity
@Table(name = "users")
class User(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(columnDefinition = "uuid", updatable = false, nullable = false)
    val id: UUID? = null,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, updatable = false)
    val role: Role,

    @Column(name = "full_name", nullable = false, length = 120)
    var fullName: String,

    @Column(name = "document_number", length = 10, unique = true)
    var documentNumber: String? = null,

    @Column(nullable = false, length = 160, unique = true)
    var email: String,

    @Column(length = 10)
    var phone: String? = null,

    @Column(name = "password_hash", nullable = false, length = 100)
    var passwordHash: String,

    @Column(nullable = false)
    var active: Boolean = true,

    @Column(name = "email_verified_at")
    var emailVerifiedAt: OffsetDateTime? = null,

    @Column(name = "data_consent_at")
    var dataConsentAt: OffsetDateTime? = null,

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: OffsetDateTime = OffsetDateTime.now(),

    @Column(name = "last_login_at")
    var lastLoginAt: OffsetDateTime? = null
) {
    val emailVerified: Boolean get() = emailVerifiedAt != null
}
