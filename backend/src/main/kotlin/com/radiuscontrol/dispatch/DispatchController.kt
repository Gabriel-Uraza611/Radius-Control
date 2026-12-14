package com.radiuscontrol.dispatch

import com.radiuscontrol.alert.AlertStatus
import com.radiuscontrol.alert.NotifyEntity
import com.radiuscontrol.shared.security.CurrentUser
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

data class StatusRequest(@field:NotNull(message = "Indique el estado") val status: AlertStatus? = null)
data class DispatchRequest(@field:Size(max = 500) val note: String? = null)
data class NotifyRequest(@field:NotNull(message = "Indique la entidad") val entity: NotifyEntity? = null)
data class LogRequest(@field:NotBlank(message = "Escriba la novedad") @field:Size(max = 1000) val note: String = "")

/** Panel de despacho (solo OPERATOR, ver SecurityConfig). `quadrant` = ALL o C1..C5. */
@RestController
class DispatchController(private val dispatch: DispatchService) {

    private fun q(quadrant: String?) = quadrant?.takeIf { it.isNotBlank() && it != "ALL" }

    @GetMapping("/api/dispatch/stats")
    fun stats(@RequestParam(required = false) quadrant: String?, @RequestParam(required = false) window: String?) =
        dispatch.stats(q(quadrant), window)

    @GetMapping("/api/dispatch/queue")
    fun queue(@RequestParam(required = false) quadrant: String?) = dispatch.queue(q(quadrant))

    @GetMapping("/api/dispatch/map")
    fun map(@RequestParam(required = false) quadrant: String?, @RequestParam(required = false) window: String?) =
        dispatch.map(q(quadrant), window)

    @PatchMapping("/api/alerts/{id}/status")
    fun status(@PathVariable id: String, @Valid @RequestBody req: StatusRequest) =
        dispatch.changeStatus(id, req.status!!, CurrentUser.get())

    @PostMapping("/api/alerts/{id}/dispatch")
    fun dispatchUnit(@PathVariable id: String, @Valid @RequestBody(required = false) req: DispatchRequest?) =
        dispatch.dispatch(id, req?.note, CurrentUser.get())

    @PostMapping("/api/alerts/{id}/notify")
    fun notify(@PathVariable id: String, @Valid @RequestBody req: NotifyRequest) =
        dispatch.notify(id, req.entity!!, CurrentUser.get())

    @PostMapping("/api/alerts/{id}/log")
    fun log(@PathVariable id: String, @Valid @RequestBody req: LogRequest) = dispatch.log(id, req.note, CurrentUser.get())

    @PostMapping("/api/alerts/{id}/unlink")
    fun unlink(@PathVariable id: String) = dispatch.unlink(id)
}
