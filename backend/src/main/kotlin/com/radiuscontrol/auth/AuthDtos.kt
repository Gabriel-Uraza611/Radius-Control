package com.radiuscontrol.auth

import com.radiuscontrol.user.Role
import com.radiuscontrol.user.User
import jakarta.validation.constraints.AssertTrue
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

const val PASSWORD_REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$"
const val PASSWORD_MESSAGE = "La contraseña debe tener mínimo 8 caracteres, con letras y números"

data class RegisterRequest(
    @field:NotBlank(message = "El nombre completo es obligatorio")
    @field:Size(min = 3, max = 120, message = "El nombre debe tener entre 3 y 120 caracteres")
    val fullName: String = "",

    @field:Pattern(regexp = "^[0-9]{6,10}$", message = "La cédula debe tener entre 6 y 10 dígitos")
    val documentNumber: String = "",

    @field:NotBlank(message = "El correo es obligatorio")
    @field:Email(message = "El correo no es válido")
    @field:Size(max = 160, message = "El correo es demasiado largo")
    val email: String = "",

    @field:Pattern(regexp = "^3[0-9]{9}$", message = "El celular debe tener 10 dígitos y empezar por 3")
    val phone: String = "",

    @field:Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MESSAGE)
    val password: String = "",

    @field:AssertTrue(message = "Debe aceptar la política de tratamiento de datos")
    val acceptsDataPolicy: Boolean = false
)

data class LoginRequest(
    @field:NotBlank(message = "Ingrese su correo o cédula") val identifier: String = "",
    @field:NotBlank(message = "Ingrese su contraseña") val password: String = ""
)

data class EmailRequest(
    @field:NotBlank(message = "El correo es obligatorio") @field:Email(message = "El correo no es válido")
    val email: String = ""
)

data class VerifyEmailRequest(
    @field:NotBlank(message = "El correo es obligatorio") val email: String = "",
    @field:Pattern(regexp = "^[0-9]{6}$", message = "El código tiene 6 dígitos") val code: String = ""
)

data class ResetPasswordRequest(
    @field:NotBlank(message = "El correo es obligatorio") val email: String = "",
    @field:Pattern(regexp = "^[0-9]{6}$", message = "El código tiene 6 dígitos") val code: String = "",
    @field:Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MESSAGE) val newPassword: String = ""
)

/** Equivale a `User` en frontend/src/types/index.ts */
data class UserDto(
    val id: String,
    val role: Role,
    val fullName: String,
    val email: String,
    val phone: String?,
    val documentNumber: String?,
    val emailVerified: Boolean
) {
    companion object {
        fun of(u: User) = UserDto(u.id.toString(), u.role, u.fullName, u.email, u.phone, u.documentNumber, u.emailVerified)
    }
}

data class AuthResponse(val token: String, val user: UserDto)
