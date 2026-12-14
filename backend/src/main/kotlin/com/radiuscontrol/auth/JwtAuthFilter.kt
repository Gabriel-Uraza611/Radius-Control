package com.radiuscontrol.auth

import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.stereotype.Component
import org.springframework.web.filter.OncePerRequestFilter

/** Lee `Authorization: Bearer <jwt>` y deja en el contexto un AuthPrincipal con ROLE_CITIZEN u ROLE_OPERATOR. */
@Component
class JwtAuthFilter(private val jwtService: JwtService) : OncePerRequestFilter() {

    override fun doFilterInternal(request: HttpServletRequest, response: HttpServletResponse, chain: FilterChain) {
        val header = request.getHeader("Authorization")
        if (header != null && header.startsWith("Bearer ")) {
            jwtService.parse(header.substring(7))?.let { SecurityContextHolder.getContext().authentication = authenticationOf(it) }
        }
        chain.doFilter(request, response)
    }

    companion object {
        fun authenticationOf(principal: AuthPrincipal) =
            UsernamePasswordAuthenticationToken(principal, null, listOf(SimpleGrantedAuthority("ROLE_${principal.role.name}")))
    }
}
