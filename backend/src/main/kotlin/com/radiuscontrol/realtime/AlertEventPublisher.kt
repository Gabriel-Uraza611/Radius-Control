package com.radiuscontrol.realtime

import com.radiuscontrol.alert.AlertEvent
import com.radiuscontrol.alert.AlertQueries
import org.slf4j.LoggerFactory
import org.springframework.messaging.simp.SimpMessagingTemplate
import org.springframework.stereotype.Component
import org.springframework.transaction.event.TransactionPhase
import org.springframework.transaction.event.TransactionalEventListener

/** Se publica dentro de la transacción; se envía por WebSocket solo después del COMMIT. */
data class AlertsChanged(val radicados: Collection<String>, val createdRadicado: String? = null)

/**
 * Envía los cambios en tiempo real:
 *  - /topic/alerts            → panel de operadores
 *  - /user/{id}/queue/alerts  → cada ciudadano dueño de un radicado afectado
 */
@Component
class AlertEventPublisher(private val queries: AlertQueries, private val broker: SimpMessagingTemplate) {

    private val log = LoggerFactory.getLogger(javaClass)

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    fun onChanged(event: AlertsChanged) {
        try {
            queries.byRadicados(event.radicados).forEach { view ->
                val type = if (view.dto.id == event.createdRadicado) "ALERT_CREATED" else "ALERT_UPDATED"
                val payload = AlertEvent(type, view.dto)
                broker.convertAndSend("/topic/alerts", payload)
                broker.convertAndSendToUser(view.citizenId.toString(), "/queue/alerts", payload)
            }
        } catch (e: Exception) {
            log.error("No se pudo emitir el evento de alertas {}", event.radicados, e)
        }
    }
}
