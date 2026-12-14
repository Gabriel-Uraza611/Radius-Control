package com.radiuscontrol.shared.config

import com.radiuscontrol.auth.JwtAuthFilter
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.HttpStatusEntryPoint
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter

/**
 * Autorización por ruta (ver docs/PLAN_BACKEND_Y_BD.md §3.4).
 * Las rutas de cada módulo se irán agregando en sus fases; lo no listado exige estar autenticado.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
class SecurityConfig(private val jwtAuthFilter: JwtAuthFilter) {

    @Bean
    fun securityFilterChain(http: HttpSecurity): SecurityFilterChain {
        http
            .csrf { it.disable() }
            .cors { }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .exceptionHandling { it.authenticationEntryPoint(HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)) }
            .authorizeHttpRequests { auth ->
                auth
                    .requestMatchers("/actuator/health/**", "/actuator/health").permitAll()
                    .requestMatchers("/api/auth/me").authenticated()
                    .requestMatchers("/api/auth/**").permitAll()
                    .requestMatchers("/ws", "/ws/**").permitAll() // la autenticación STOMP la hace StompAuthInterceptor
                    .requestMatchers("/error").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/files/**").permitAll() // protegido con URL firmada
                    // Ciudadano
                    .requestMatchers(HttpMethod.POST, "/api/alerts").hasRole("CITIZEN")
                    .requestMatchers(HttpMethod.GET, "/api/alerts/mine").hasRole("CITIZEN")
                    .requestMatchers(HttpMethod.POST, "/api/alerts/*/attachments").hasRole("CITIZEN")
                    // Operador
                    .requestMatchers("/api/dispatch/**", "/api/quadrants/**").hasRole("OPERATOR")
                    .requestMatchers("/api/alerts/*/status", "/api/alerts/*/dispatch", "/api/alerts/*/notify",
                        "/api/alerts/*/log", "/api/alerts/*/unlink").hasRole("OPERATOR")
                    // GET /api/alerts/{id} y /api/geo/**: cualquier usuario autenticado (el servicio valida el dueño)
                    .anyRequest().authenticated()
            }
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter::class.java)
        return http.build()
    }

    @Bean
    fun passwordEncoder(): PasswordEncoder = BCryptPasswordEncoder()
}
