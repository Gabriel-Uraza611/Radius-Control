package com.radiuscontrol.alert

import com.radiuscontrol.shared.security.CurrentUser
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

/** Endpoints del ciudadano. Las acciones del operador están en DispatchController. */
@RestController
@RequestMapping("/api/alerts")
class AlertController(private val alerts: AlertService) {

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(@Valid @RequestBody req: CreateAlertRequest) = alerts.create(req, CurrentUser.get())

    @GetMapping("/mine")
    fun mine() = alerts.mine(CurrentUser.get())

    @GetMapping("/{id}")
    fun get(@PathVariable id: String) = alerts.get(id, CurrentUser.get())
}
