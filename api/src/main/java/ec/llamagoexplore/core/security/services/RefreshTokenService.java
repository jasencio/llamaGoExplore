package ec.llamagoexplore.core.security.services;

import ec.llamagoexplore.core.exceptions.CustomException;
import ec.llamagoexplore.core.models.RefreshToken;
import ec.llamagoexplore.core.models.User;
import ec.llamagoexplore.core.repository.RefreshTokenRepository;
import ec.llamagoexplore.core.repository.UserRepository;
import ec.llamagoexplore.core.utils.I18n;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

// Issues and rotates refresh tokens. Each refresh replaces the token and restarts its
// inactivity window, so a session only ends after that many days without using the app.
@Slf4j
@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private static final int TOKEN_BYTES = 32;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final I18n i18n;

    @Value("${security.jwt.refresh-expiration-days}")
    private long refreshExpirationDays;

    public record Rotation(User user, String refreshToken) {
    }

    public long getExpirationTime() {
        return Duration.ofDays(refreshExpirationDays).toMillis();
    }

    // Starts a new token family, e.g. on login
    public String issue(User user) {
        return issue(user, UUID.randomUUID().toString());
    }

    // Replaces a valid token with a new one in the same family. A token that was already
    // replaced is being reused, which may mean it was stolen, so the whole family is revoked.
    public Rotation rotate(String rawToken) {
        RefreshToken current = findByRawToken(rawToken);
        Instant now = Instant.now();

        if (current.getRevokedAt() != null) {
            log.warn("Reused refresh token for user {}; revoking family {}", current.getUserId(), current.getFamilyId());
            revokeFamily(current.getFamilyId(), now);
            throw sessionExpired();
        }
        if (current.getExpiresAt().isBefore(now)) {
            throw sessionExpired();
        }

        User user = userRepository.findById(current.getUserId())
                .filter(found -> found.getDeletedAt() == null)
                .orElseThrow(this::sessionExpired);

        String newToken = issue(user, current.getFamilyId());
        current.setRevokedAt(now);
        current.setReplacedByHash(hash(newToken));
        refreshTokenRepository.save(current);
        return new Rotation(user, newToken);
    }

    // Ends the session the token belongs to, e.g. on logout. Unknown tokens are ignored.
    public void revokeFamily(String rawToken) {
        if (StringUtils.isBlank(rawToken)) {
            return;
        }
        refreshTokenRepository.findByTokenHash(hash(rawToken))
                .ifPresent(token -> revokeFamily(token.getFamilyId(), Instant.now()));
    }

    // Ends every session of the user, e.g. after a password change or account deletion
    public void revokeAllForUser(String userId) {
        revoke(refreshTokenRepository.findByUserIdAndRevokedAtIsNull(userId), Instant.now());
    }

    private String issue(User user, String familyId) {
        byte[] bytes = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        Instant now = Instant.now();
        refreshTokenRepository.save(RefreshToken.builder()
                .userId(user.getId())
                .tokenHash(hash(rawToken))
                .familyId(familyId)
                .createdAt(now)
                .expiresAt(now.plus(Duration.ofDays(refreshExpirationDays)))
                .build());
        return rawToken;
    }

    private RefreshToken findByRawToken(String rawToken) {
        if (StringUtils.isBlank(rawToken)) {
            throw sessionExpired();
        }
        return refreshTokenRepository.findByTokenHash(hash(rawToken)).orElseThrow(this::sessionExpired);
    }

    private void revokeFamily(String familyId, Instant now) {
        revoke(refreshTokenRepository.findByFamilyIdAndRevokedAtIsNull(familyId), now);
    }

    private void revoke(List<RefreshToken> tokens, Instant now) {
        tokens.forEach(token -> token.setRevokedAt(now));
        refreshTokenRepository.saveAll(tokens);
    }

    private CustomException sessionExpired() {
        String message = i18n.getMessage("user.session.expired", "Tu sesión expiró. Inicia sesión de nuevo.");
        return new CustomException(message, HttpStatus.UNAUTHORIZED.value());
    }

    private static String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }
}
