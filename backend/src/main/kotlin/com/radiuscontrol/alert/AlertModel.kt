package com.radiuscontrol.alert

import java.time.OffsetDateTime

enum class IncidentType(val label: String) {
    INSEGURIDAD("Inseguridad"),
    EMERGENCIA_MEDICA("Emergencia médica"),
    ACCIDENTE_VIAL("Accidente vial"),
    RIESGO_VIA("Riesgo en vía"),
    OTRO("Otro evento")
}

/** El orden importa: ALTA es la más urgente (ordinal 0). */
enum class Urgency(val etaFactor: Double) { ALTA(1.0), MEDIA(1.5), BAJA(2.5) }

enum class AlertStatus {
    RECIBIDA, EN_REVISION, ATENDIDA;

    /** Único estado al que se puede avanzar (R7: solo hacia adelante y sin saltos). */
    fun next(): AlertStatus? = when (this) {
        RECIBIDA -> EN_REVISION
        EN_REVISION -> ATENDIDA
        ATENDIDA -> null
    }
}

enum class LocationSource { GPS, MAPA }
enum class AttachmentKind { IMAGEN, VIDEO, AUDIO }
enum class NotifyEntity(val label: String) { CELSIA("Celsia Energía"), BOMBEROS("Bomberos Tuluá") }

// ---------------------------------------------------------------------------
// DTOs: mismos nombres y forma que frontend/src/types/index.ts
// ---------------------------------------------------------------------------

data class QuadrantDto(val id: String, val number: Int, val name: String, val zone: String, val station: String)

data class LocationDto(
    val lat: Double,
    val lng: Double,
    val address: String,
    val neighborhood: String? = null,
    val reference: String? = null,
    val source: LocationSource,
    val accuracyM: Double? = null
)

data class AttachmentDto(
    val id: String,
    val name: String,
    val kind: AttachmentKind,
    val sizeBytes: Long,
    val durationSec: Double? = null,
    val url: String? = null
)

data class ReporterDto(
    val fullName: String,
    val phone: String?,
    val documentMasked: String?,
    val gpsValidated: Boolean,
    val accuracyM: Double? = null
)

data class LinkedAlertDto(
    val id: String,
    val fullName: String,
    val phone: String?,
    val createdAt: OffsetDateTime,
    val urgency: Urgency
)

data class EtaDto(val min: Int, val max: Int)

data class AlertDto(
    val id: String,
    val title: String,
    val type: IncidentType,
    val urgency: Urgency,
    val status: AlertStatus,
    val createdAt: OffsetDateTime,
    val location: LocationDto,
    val quadrant: QuadrantDto,
    val description: String,
    val attachments: List<AttachmentDto>,
    val reporter: ReporterDto,
    val etaMinutes: EtaDto,
    val assignment: String?,
    val incidentId: Long,
    val reportCount: Int,
    val linkedAlerts: List<LinkedAlertDto>
)

data class AlertEvent(val type: String, val alert: AlertDto)
