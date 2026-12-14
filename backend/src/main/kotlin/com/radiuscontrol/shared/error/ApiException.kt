package com.radiuscontrol.shared.error

import org.springframework.http.HttpStatus

/**
 * Error de negocio con estado HTTP y un código estable que el frontend puede interpretar
 * (p. ej. EMAIL_NOT_VERIFIED, EMAIL_TAKEN, INVALID_TRANSITION).
 */
class ApiException(val status: HttpStatus, val code: String, message: String) : RuntimeException(message) {
    companion object {
        fun badRequest(code: String, message: String) = ApiException(HttpStatus.BAD_REQUEST, code, message)
        fun forbidden(code: String, message: String) = ApiException(HttpStatus.FORBIDDEN, code, message)
        fun notFound(message: String) = ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", message)
        fun conflict(code: String, message: String) = ApiException(HttpStatus.CONFLICT, code, message)
        fun unprocessable(code: String, message: String) = ApiException(HttpStatus.UNPROCESSABLE_ENTITY, code, message)
        fun tooManyRequests(message: String) = ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS", message)
    }
}
