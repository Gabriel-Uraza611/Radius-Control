package com.radiuscontrol.shared.error

import com.fasterxml.jackson.annotation.JsonInclude
import java.time.OffsetDateTime

/** Formato estándar de error. El frontend muestra `message` y decide por `code`. */
@JsonInclude(JsonInclude.Include.NON_NULL)
data class ApiError(
    val status: Int,
    val code: String,
    val message: String,
    val path: String? = null,
    val fieldErrors: Map<String, String>? = null,
    val timestamp: OffsetDateTime = OffsetDateTime.now()
)
