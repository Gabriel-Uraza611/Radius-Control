package com.radiuscontrol.shared.error

import jakarta.servlet.http.HttpServletRequest
import org.slf4j.LoggerFactory
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.security.access.AccessDeniedException
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.multipart.MaxUploadSizeExceededException
import org.springframework.web.servlet.resource.NoResourceFoundException

@RestControllerAdvice
class GlobalExceptionHandler {

    private val log = LoggerFactory.getLogger(javaClass)

    private fun body(status: HttpStatus, code: String, message: String, req: HttpServletRequest, fields: Map<String, String>? = null) =
        ResponseEntity.status(status).body(ApiError(status.value(), code, message, req.requestURI, fields))

    @ExceptionHandler(ApiException::class)
    fun handleApi(ex: ApiException, req: HttpServletRequest) = body(ex.status, ex.code, ex.message ?: "Error", req)

    @ExceptionHandler(MethodArgumentNotValidException::class)
    fun handleValidation(ex: MethodArgumentNotValidException, req: HttpServletRequest): ResponseEntity<ApiError> {
        val fields = linkedMapOf<String, String>()
        ex.bindingResult.fieldErrors.forEach { fields.putIfAbsent(it.field, it.defaultMessage ?: "Valor inválido") }
        val first = fields.values.firstOrNull() ?: "Datos inválidos"
        return body(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", first, req, fields)
    }

    @ExceptionHandler(HttpMessageNotReadableException::class)
    fun handleUnreadable(ex: HttpMessageNotReadableException, req: HttpServletRequest) =
        body(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST", "La solicitud tiene un formato inválido", req)

    @ExceptionHandler(MaxUploadSizeExceededException::class)
    fun handleUploadSize(ex: MaxUploadSizeExceededException, req: HttpServletRequest) =
        body(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "El archivo supera el tamaño máximo permitido (30 MB)", req)

    @ExceptionHandler(AccessDeniedException::class)
    fun handleAccessDenied(ex: AccessDeniedException, req: HttpServletRequest) =
        body(HttpStatus.FORBIDDEN, "FORBIDDEN", "No tiene permiso para esta acción", req)

    @ExceptionHandler(DataIntegrityViolationException::class)
    fun handleIntegrity(ex: DataIntegrityViolationException, req: HttpServletRequest): ResponseEntity<ApiError> {
        log.warn("Violación de integridad: {}", ex.mostSpecificCause.message)
        return body(HttpStatus.CONFLICT, "CONFLICT", "Los datos entran en conflicto con un registro existente", req)
    }

    @ExceptionHandler(NoResourceFoundException::class)
    fun handleNoResource(ex: NoResourceFoundException, req: HttpServletRequest) =
        body(HttpStatus.NOT_FOUND, "NOT_FOUND", "Recurso no encontrado", req)

    @ExceptionHandler(Exception::class)
    fun handleGeneric(ex: Exception, req: HttpServletRequest): ResponseEntity<ApiError> {
        log.error("Error no controlado en {}", req.requestURI, ex)
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Error interno del servidor", req)
    }
}
