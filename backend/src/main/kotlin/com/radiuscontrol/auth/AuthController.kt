package com.radiuscontrol.auth

import com.radiuscontrol.shared.security.CurrentUser
import jakarta.servlet.http.HttpServletRequest
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/auth")
class AuthController(private val auth: AuthService) {

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    fun register(@Valid @RequestBody req: RegisterRequest) = auth.register(req)

    @PostMapping("/login")
    fun login(@Valid @RequestBody req: LoginRequest, http: HttpServletRequest) = auth.login(req, http.remoteAddr)

    @GetMapping("/me")
    fun me() = auth.me(CurrentUser.get().userId)

    @PostMapping("/verify-email")
    fun verifyEmail(@Valid @RequestBody req: VerifyEmailRequest) = auth.verifyEmail(req)

    @PostMapping("/resend-code")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun resendCode(@Valid @RequestBody req: EmailRequest) = auth.resendCode(req.email)

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun forgotPassword(@Valid @RequestBody req: EmailRequest) = auth.forgotPassword(req.email)

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun resetPassword(@Valid @RequestBody req: ResetPasswordRequest) = auth.resetPassword(req)
}
