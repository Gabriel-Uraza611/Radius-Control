package com.radiuscontrol.attachment

import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.io.InputStream
import java.nio.charset.StandardCharsets
import java.nio.file.Files
import java.nio.file.Path
import java.nio.file.StandardCopyOption
import java.time.Instant
import java.util.Base64
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/** Almacenamiento de archivos. Hoy en disco (volumen Docker); se puede cambiar por MinIO/S3 sin tocar el resto. */
interface FileStorage {
    fun save(key: String, content: InputStream)
    fun path(key: String): Path
}

@Component
class LocalFileStorage(@Value("\${app.storage.dir}") dir: String) : FileStorage {
    private val root: Path = Path.of(dir).toAbsolutePath().normalize()

    init {
        Files.createDirectories(root)
    }

    override fun save(key: String, content: InputStream) {
        val target = path(key)
        Files.createDirectories(target.parent)
        content.use { Files.copy(it, target, StandardCopyOption.REPLACE_EXISTING) }
    }

    override fun path(key: String): Path {
        val p = root.resolve(key).normalize()
        require(p.startsWith(root)) { "Ruta inválida" }
        return p
    }
}

/**
 * URLs firmadas de corta duración para ver los adjuntos (<img>, <video>, <audio> no envían el JWT).
 * Formato: /api/files/{id}?exp={epoch}&sig={HMAC-SHA256(id:exp)}
 */
@Component
class SignedUrlService(@Value("\${app.jwt.secret}") secret: String) {
    private val key = SecretKeySpec(("files:$secret").toByteArray(StandardCharsets.UTF_8), "HmacSHA256")
    private val ttlSeconds = 600L

    private fun sign(id: String, exp: Long): String {
        val mac = Mac.getInstance("HmacSHA256").apply { init(key) }
        return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal("$id:$exp".toByteArray()))
    }

    fun url(id: String): String {
        val exp = Instant.now().epochSecond + ttlSeconds
        return "/api/files/$id?exp=$exp&sig=${sign(id, exp)}"
    }

    fun isValid(id: String, exp: Long, sig: String): Boolean =
        exp >= Instant.now().epochSecond &&
            java.security.MessageDigest.isEqual(sign(id, exp).toByteArray(), sig.toByteArray())
}
