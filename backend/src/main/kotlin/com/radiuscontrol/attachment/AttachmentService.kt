package com.radiuscontrol.attachment

import com.radiuscontrol.alert.AttachmentDto
import com.radiuscontrol.alert.AttachmentKind
import com.radiuscontrol.auth.AuthPrincipal
import com.radiuscontrol.realtime.AlertsChanged
import com.radiuscontrol.shared.error.ApiException
import org.apache.tika.Tika
import org.springframework.context.ApplicationEventPublisher
import org.springframework.http.HttpStatus
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.multipart.MultipartFile
import java.io.BufferedInputStream
import java.util.UUID

/**
 * Evidencias de una alerta (R4): máximo 2 fotos, 1 video ≤ 60 s y 1 audio ≤ 60 s.
 * Se valida el tipo REAL del archivo (magic bytes con Tika), no la extensión.
 */
@Service
class AttachmentService(
    private val jdbc: JdbcTemplate,
    private val storage: FileStorage,
    private val signer: SignedUrlService,
    private val events: ApplicationEventPublisher
) {
    private val tika = Tika()

    private data class Rule(val max: Int, val maxBytes: Long, val label: String)

    private val rules = mapOf(
        AttachmentKind.IMAGEN to Rule(2, 5L * 1024 * 1024, "2 fotos"),
        AttachmentKind.VIDEO to Rule(1, 30L * 1024 * 1024, "1 video"),
        AttachmentKind.AUDIO to Rule(1, 5L * 1024 * 1024, "1 audio")
    )

    private val extensions = mapOf(
        "image/jpeg" to "jpg", "image/png" to "png", "image/webp" to "webp", "image/heic" to "heic", "image/heif" to "heif",
        "video/mp4" to "mp4", "video/quicktime" to "mov", "video/webm" to "webm", "video/3gpp" to "3gp",
        "audio/mpeg" to "mp3", "audio/mp4" to "m4a", "audio/x-m4a" to "m4a", "audio/ogg" to "ogg", "audio/vorbis" to "ogg",
        "audio/opus" to "opus", "audio/vnd.wave" to "wav", "audio/wav" to "wav", "audio/x-wav" to "wav", "audio/webm" to "webm",
        "audio/aac" to "aac", "audio/3gpp" to "3gp"
    )

    @Transactional
    fun upload(radicado: String, file: MultipartFile, durationSec: Double?, principal: AuthPrincipal): AttachmentDto {
        val alert = jdbc.queryForList(
            "SELECT id, citizen_id FROM alerts WHERE radicado = ? FOR UPDATE", radicado
        ).firstOrNull() ?: throw ApiException.notFound("No existe el radicado $radicado")
        if (alert["citizen_id"] != principal.userId) throw ApiException.notFound("No existe el radicado $radicado")
        val alertId = (alert["id"] as Number).toLong()

        if (file.isEmpty) throw ApiException.badRequest("EMPTY_FILE", "El archivo está vacío")
        var mime = BufferedInputStream(file.inputStream).use { tika.detect(it, file.originalFilename) }
        // Tika reporta los contenedores MP4/WebM de solo audio como video: se respeta lo que declara el navegador
        if (mime.startsWith("video/") && file.contentType?.startsWith("audio/") == true) mime = file.contentType!!
        val kind = when {
            mime.startsWith("image/") -> AttachmentKind.IMAGEN
            mime.startsWith("video/") -> AttachmentKind.VIDEO
            mime.startsWith("audio/") -> AttachmentKind.AUDIO
            else -> throw ApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_TYPE", "Solo se permiten fotos, videos o audios")
        }
        val rule = rules.getValue(kind)
        if (file.size > rule.maxBytes) {
            throw ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "El archivo supera ${rule.maxBytes / 1024 / 1024} MB")
        }
        if (kind != AttachmentKind.IMAGEN && durationSec != null && durationSec > 61) {
            throw ApiException.unprocessable("TOO_LONG", "El ${kind.name.lowercase()} debe durar máximo 60 segundos")
        }
        val count = jdbc.queryForObject(
            "SELECT count(*) FROM attachments WHERE alert_id = ? AND kind = ?", Int::class.java, alertId, kind.name
        ) ?: 0
        if (count >= rule.max) throw ApiException.unprocessable("ATTACHMENT_LIMIT", "Máximo ${rule.label} por reporte")

        val id = UUID.randomUUID()
        val key = "$radicado/$id.${extensions[mime] ?: "bin"}"
        storage.save(key, file.inputStream)
        val name = (file.originalFilename ?: "archivo").substringAfterLast('/').substringAfterLast('\\').take(255)
        jdbc.update(
            """INSERT INTO attachments (id, alert_id, kind, original_name, content_type, size_bytes, duration_sec, storage_key)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            id, alertId, kind.name, name, mime, file.size, durationSec?.coerceAtMost(60.0), key
        )
        events.publishEvent(AlertsChanged(listOf(radicado)))
        return AttachmentDto(id.toString(), name, kind, file.size, durationSec, signer.url(id.toString()))
    }
}
