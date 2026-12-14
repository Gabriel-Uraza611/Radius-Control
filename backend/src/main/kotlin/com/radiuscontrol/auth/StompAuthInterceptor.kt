package com.radiuscontrol.auth

import com.radiuscontrol.user.Role
import org.springframework.messaging.Message
import org.springframework.messaging.MessageChannel
import org.springframework.messaging.simp.stomp.StompCommand
import org.springframework.messaging.simp.stomp.StompHeaderAccessor
import org.springframework.messaging.support.ChannelInterceptor
import org.springframework.messaging.support.MessageHeaderAccessor
import org.springframework.security.access.AccessDeniedException
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.stereotype.Component

/**
 * Seguridad del WebSocket:
 *  - CONNECT exige `Authorization: Bearer <jwt>` en las cabeceras STOMP.
 *  - /topic/alerts solo lo pueden escuchar operadores.
 *  - /user/queue/alerts lo escucha cada usuario autenticado (cambios de sus propias alertas).
 */
@Component
class StompAuthInterceptor(private val jwtService: JwtService) : ChannelInterceptor {

    override fun preSend(message: Message<*>, channel: MessageChannel): Message<*> {
        val accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor::class.java) ?: return message

        when (accessor.command) {
            StompCommand.CONNECT -> {
                val header = accessor.getFirstNativeHeader("Authorization")
                val principal = header?.takeIf { it.startsWith("Bearer ") }?.let { jwtService.parse(it.substring(7)) }
                    ?: throw AccessDeniedException("Token inválido o ausente")
                accessor.user = JwtAuthFilter.authenticationOf(principal)
            }
            StompCommand.SUBSCRIBE -> {
                val principal = (accessor.user as? UsernamePasswordAuthenticationToken)?.principal as? AuthPrincipal
                    ?: throw AccessDeniedException("No autenticado")
                val destination = accessor.destination.orEmpty()
                if (destination.startsWith("/topic/") && principal.role != Role.OPERATOR) {
                    throw AccessDeniedException("Solo operadores pueden suscribirse a $destination")
                }
            }
            else -> Unit
        }
        return message
    }
}
