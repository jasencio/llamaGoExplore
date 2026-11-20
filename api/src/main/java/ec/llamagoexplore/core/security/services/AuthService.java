package ec.llamagoexplore.core.security.services;

import ec.llamagoexplore.core.exceptions.CustomException;
import ec.llamagoexplore.core.mappers.UserMapper;
import ec.llamagoexplore.core.models.User;
import ec.llamagoexplore.core.models.enums.ERole;
import ec.llamagoexplore.core.payload.request.LoginRequest;
import ec.llamagoexplore.core.payload.request.RefreshTokenRequest;
import ec.llamagoexplore.core.payload.request.SignupRequest;
import ec.llamagoexplore.core.payload.response.LoginResponse;
import ec.llamagoexplore.core.repository.RoleRepository;
import ec.llamagoexplore.core.repository.UserRepository;
import ec.llamagoexplore.core.services.BlacklistTokenService;
import ec.llamagoexplore.core.utils.I18n;
import ec.llamagoexplore.core.utils.ResponseUtil;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.security.SignatureException;
import lombok.RequiredArgsConstructor;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final BlacklistTokenService blacklistTokenService;
    private final MessageSource messageSource;
    private final JwtService jwtService;
    private final UserMapper userMapper;
    private final I18n i18n;
    private final RefreshTokenService refreshTokenService;

    public ResponseEntity<?> signup(SignupRequest signUpRequest) {
        if (userRepository.existsByEmail(signUpRequest.getEmail())) {
            String message = i18n.getMessage("user.email.isTaken", "El correo electrónico ya se encuentra en uso");
            throw new CustomException(message, HttpStatus.BAD_REQUEST.value());
        }
        // Create new user's account
        User user = User.builder().name(signUpRequest.getName()).email(signUpRequest.getEmail())
                .phone(signUpRequest.getPhone()).password(passwordEncoder.encode(signUpRequest.getPassword())).build();

        Set<ERole> roles = new HashSet<>();
        roles.add(ERole.TOURIST);

        user.setRoles(roles);
        User savedUser = userRepository.save(user);
        if (savedUser == null) {
            String message = i18n.getMessage("user.signup.failed", "El registro falló");
            throw new CustomException(message, HttpStatus.BAD_REQUEST.value());
        }
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setEmail(signUpRequest.getEmail());
        loginRequest.setPassword(signUpRequest.getPassword());
        return login(loginRequest);

    }

    public ResponseEntity<?> login(LoginRequest loginRequest) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getEmail(),
                        loginRequest.getPassword()));
        User userLoggedIn = userRepository.findByEmailAndDeletedAtIsNull(loginRequest.getEmail()).orElseThrow(() -> {
            Locale locale = LocaleContextHolder.getLocale();
            String invalidTokenMessage = messageSource.getMessage("user.credentials.invalid.", null,
                    "Credenciales inválidas", locale);
            return new SignatureException(invalidTokenMessage);
        });
        return ResponseUtil.success(buildSession(userLoggedIn, refreshTokenService.issue(userLoggedIn)));
    }

    // Exchanges a refresh token for a new access token and a new refresh token
    public ResponseEntity<?> refresh(RefreshTokenRequest refreshTokenRequest) {
        String refreshToken = refreshTokenRequest == null ? null : refreshTokenRequest.getRefreshToken();
        RefreshTokenService.Rotation rotation = refreshTokenService.rotate(refreshToken);
        return ResponseUtil.success(buildSession(rotation.user(), rotation.refreshToken()));
    }

    // The access token is signed for the user's current email, so a refresh after an
    // email change keeps the session working
    private LoginResponse buildSession(User user, String refreshToken) {
        LoginResponse loginResponse = userMapper.toLoginResponse(user);
        loginResponse.setExpiresIn(jwtService.getExpirationTime());
        loginResponse.setToken(jwtService.getToken(user));
        loginResponse.setRefreshToken(refreshToken);
        loginResponse.setRefreshExpiresIn(refreshTokenService.getExpirationTime());
        return loginResponse;
    }

    // Works even when the access token already expired, so users can always sign out
    public ResponseEntity<?> logout(String authHeader, RefreshTokenRequest refreshTokenRequest) {
        if (refreshTokenRequest != null) {
            refreshTokenService.revokeFamily(refreshTokenRequest.getRefreshToken());
        }
        doLogout(authHeader);
        Locale locale = LocaleContextHolder.getLocale();
        String successMessage = messageSource.getMessage("user.logout.success.", null, "Sesión cerrada exitosamente.",
                locale);
        return ResponseUtil.success(successMessage);
    }

    // Blacklists the access token until it expires. An expired or invalid token can no
    // longer be used anyway, so there is nothing to blacklist.
    public void doLogout(String authHeader) {
        SecurityContextHolder.clearContext();
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return;
        }

        int authIndexTokenBegin = 7;
        String token = authHeader.substring(authIndexTokenBegin);
        try {
            long secondsLeft = (jwtService.extractExpiration(token).getTime() - System.currentTimeMillis()) / 1000;
            blacklistTokenService.blacklistToken(token, Math.max(secondsLeft, 1));
        } catch (JwtException e) {
            // Expired or invalid: already rejected by the filter
        }
    }

}
