package com.radiuscontrol.mail

import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.mail.javamail.JavaMailSender
import org.springframework.mail.javamail.MimeMessageHelper
import org.springframework.scheduling.annotation.Async
import org.springframework.stereotype.Service

enum class CodePurpose(val subject: String, val action: String) {
    VERIFY_EMAIL("Verifica tu correo - Radius Control Tuluá", "verificar tu correo"),
    RESET_PASSWORD("Recupera tu contraseña - Radius Control Tuluá", "restablecer tu contraseña")
}

/** Envío de correos. Es asíncrono para no retrasar las respuestas de la API. */
@Service
class MailService(
    private val sender: JavaMailSender,
    @Value("\${app.mail.from}") private val from: String
) {
    private val log = LoggerFactory.getLogger(javaClass)

    @Async
    fun sendCode(to: String, fullName: String, code: String, purpose: CodePurpose) {
        try {
            val message = sender.createMimeMessage()
            MimeMessageHelper(message, false, "UTF-8").apply {
                setFrom(from)
                setTo(to)
                setSubject(purpose.subject)
                setText(html(fullName, code, purpose), true)
            }
            sender.send(message)
            log.info("Código {} enviado a {}", purpose, to)
        } catch (e: Exception) {
            log.error("No se pudo enviar el correo {} a {}: {}", purpose, to, e.message)
        }
    }

    private fun html(fullName: String, code: String, purpose: CodePurpose) = """
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#0f172a">
          <div style="background:#0c1d3b;color:#fff;padding:16px 20px;border-radius:12px 12px 0 0">
            <b style="font-size:18px">Radius Control</b><br><span style="font-size:11px;color:#8fb4ff">TULUÁ · GESTIÓN DEL RIESGO</span>
          </div>
          <div style="border:1px solid #dfe5ef;border-top:0;padding:20px;border-radius:0 0 12px 12px">
            <p>Hola ${escape(fullName)},</p>
            <p>Usa este código para ${purpose.action}:</p>
            <p style="font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;color:#0c1d3b;margin:24px 0">$code</p>
            <p style="font-size:13px;color:#5b6478">El código vence en 15 minutos. Si no solicitaste esto, ignora este correo.</p>
          </div>
        </div>
    """.trimIndent()

    private fun escape(s: String) = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
}
