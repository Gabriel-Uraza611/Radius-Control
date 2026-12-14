package com.radiuscontrol.shared.security

import com.radiuscontrol.auth.AuthPrincipal
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException

/** Usuario autenticado de la petición actual (puesto por JwtAuthFilter). */
object CurrentUser {
    fun get(): AuthPrincipal =
        SecurityContextHolder.getContext().authentication?.principal as? AuthPrincipal
            ?: throw AuthenticationCredentialsNotFoundException("No autenticado")
}
