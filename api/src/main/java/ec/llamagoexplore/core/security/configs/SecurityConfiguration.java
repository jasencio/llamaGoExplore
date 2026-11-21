package ec.llamagoexplore.core.security.configs;


import ec.llamagoexplore.core.models.enums.ERole;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.LocalDateTime;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfiguration {

    private final AuthenticationProvider authenticationProvider;
    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http.csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        // Sign-in, sign-up, token refresh, password recovery and logout
                        .requestMatchers("/auth/**", "/user/session/logout").permitAll()
                        // Guests can browse the places and routes available to book
                        .requestMatchers(HttpMethod.GET, "/explorer/organizations/**", "/explorer/routes/**").permitAll()
                        // Booking and following visits is for tourists; staff roles only add it when they also have TOURIST
                        .requestMatchers("/explorer/appointments", "/explorer/appointments/**").hasAuthority(ERole.TOURIST.getValue())
                        // Any signed-in user can manage their profile
                        .requestMatchers("/explorer/**", "/user/**").authenticated()
                        // Each management area belongs to one role
                        .requestMatchers("/config/**", "/role/**").hasAuthority(ERole.ADMIN_SYSTEM.getValue())
                        .requestMatchers("/admin-company/**", "/admin/**").hasAuthority(ERole.ADMIN_COMPANY.getValue())
                        .requestMatchers("/tourist-guide/**").hasAuthority(ERole.TOURIST_GUIDE.getValue())
                        // Status page, API docs and anything else without user data
                        .anyRequest().permitAll()
                )
                .exceptionHandling(exceptions -> exceptions
                        // 401 tells the app to refresh its access token or sign in
                        .authenticationEntryPoint((request, response, exception) ->
                                writeError(response, HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar"))
                        .accessDeniedHandler((request, response, exception) ->
                                writeError(response, HttpStatus.FORBIDDEN, "No tienes permiso para esta acción"))
                )
                .sessionManagement(sessionManager ->
                        sessionManager.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authenticationProvider(authenticationProvider)
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    // Same body as GlobalExceptionHandler, which these security errors never reach
    private static void writeError(HttpServletResponse response, HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(String.format(
                "{\"message\":\"%s\",\"status\":%d,\"timestamp\":\"%s\"}",
                message, status.value(), LocalDateTime.now()));
    }

/*    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(List.of("http://localhost:9000"));
        configuration.setAllowedMethods(List.of("GET", "POST"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }*/
}
