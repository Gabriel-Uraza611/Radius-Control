package com.radiuscontrol.attachment

import com.radiuscontrol.shared.error.ApiException
import com.radiuscontrol.shared.security.CurrentUser
import org.springframework.core.io.FileSystemResource
import org.springframework.core.io.Resource
import org.springframework.http.CacheControl
import org.springframework.http.ContentDisposition
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.nio.charset.StandardCharsets
import java.nio.file.Files
import java.time.Duration

@RestController
class AttachmentController(
    private val attachments: AttachmentService,
    private val signer: SignedUrlService,
    private val storage: FileStorage,
    private val jdbc: JdbcTemplate
) {

    /** Un archivo por petición; el frontend sube varios en paralelo después de crear la alerta. */
    @PostMapping("/api/alerts/{id}/attachments", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @ResponseStatus(HttpStatus.CREATED)
    fun upload(
        @PathVariable id: String,
        @RequestParam("file") file: MultipartFile,
        @RequestParam("durationSec", required = false) durationSec: Double?
    ) = attachments.upload(id, file, durationSec, CurrentUser.get())

    /** Descarga con URL firmada (vence en 10 min). Soporta Range para que el video/audio se pueda adelantar. */
    @GetMapping("/api/files/{id}")
    fun download(@PathVariable id: String, @RequestParam exp: Long, @RequestParam sig: String): ResponseEntity<Resource> {
        if (!signer.isValid(id, exp, sig)) throw ApiException.forbidden("LINK_EXPIRED", "El enlace del archivo venció")
        val row = jdbc.queryForList(
            "SELECT storage_key, content_type, original_name FROM attachments WHERE id = CAST(? AS uuid)", id
        ).firstOrNull() ?: throw ApiException.notFound("Archivo no encontrado")
        val path = storage.path(row["storage_key"] as String)
        if (!Files.exists(path)) throw ApiException.notFound("Archivo no encontrado")

        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(row["content_type"] as String))
            .cacheControl(CacheControl.maxAge(Duration.ofMinutes(10)).cachePrivate())
            .header(HttpHeaders.CONTENT_DISPOSITION,
                ContentDisposition.inline().filename(row["original_name"] as String, StandardCharsets.UTF_8).build().toString())
            .body(FileSystemResource(path))
    }
}
