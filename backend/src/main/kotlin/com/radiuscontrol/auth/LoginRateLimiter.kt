package com.radiuscontrol.auth

import com.radiuscontrol.shared.error.ApiException
import org.springframework.stereotype.Component
import java.util.concurrent.ConcurrentHashMap

/** Máximo 5 intentos fallidos de login por minuto para la misma IP + identificador (en memoria). */
@Component
class LoginRateLimiter {
    private val failures = ConcurrentHashMap<String, ArrayDeque<Long>>()
    private val windowMs = 60_000L
    private val maxFailures = 5

    fun check(key: String) {
        val now = System.currentTimeMillis()
        val q = failures[key] ?: return
        synchronized(q) {
            while (q.isNotEmpty() && now - q.first() > windowMs) q.removeFirst()
            if (q.size >= maxFailures) throw ApiException.tooManyRequests("Demasiados intentos. Espere un minuto")
        }
    }

    fun fail(key: String) {
        val q = failures.computeIfAbsent(key) { ArrayDeque() }
        synchronized(q) { q.addLast(System.currentTimeMillis()) }
    }

    fun reset(key: String) {
        failures.remove(key)
    }
}
