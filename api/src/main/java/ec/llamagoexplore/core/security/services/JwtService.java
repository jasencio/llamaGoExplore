package ec.llamagoexplore.core.security.services;

import ec.llamagoexplore.core.models.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;

import java.security.Key;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.UUID;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Component
@RequiredArgsConstructor
public class JwtService {
    @Value("${security.jwt.secret-key}")
    private String secretKey;

    @Value("${security.jwt.access-expiration-minutes}")
    private long accessExpirationMinutes;

    private final String ROLES = "roles";

    public String extractUserEmail(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    // Extract roles from JWT claims
    public List<String> extractRoles(String token) {
        Claims claims = extractAllClaims(token);
        return claims.get(ROLES, List.class);
    }


    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    public String getToken(UserDetails user) {
        return generateToken(new HashMap<>(), user, accessExpirationMinutes);
    }

    // validityMinutes: how long the token is accepted
    public String generateToken(Map<String, Object> extraClaims, UserDetails userDetails, long validityMinutes) {
        if (userDetails instanceof User appUser) {
            List<String> roles = appUser.getRoles().stream()
                    .map(Enum::name)
                    .collect(Collectors.toList());
            extraClaims.put(ROLES, roles);
        }
        return Jwts
                .builder()
                .setClaims(extraClaims)
                .setSubject(userDetails.getUsername())
                // Unique id, so two tokens issued in the same second are never identical
                // (logging out on one device must not blacklist another one)
                .setId(UUID.randomUUID().toString())
                .setIssuedAt(new Date(System.currentTimeMillis()))
                .setExpiration(new Date(System.currentTimeMillis() + 1000L * 60 * validityMinutes))
                .signWith(getSignInKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    // In milliseconds
    public long getExpirationTime() {
        return 1000L * 60 * accessExpirationMinutes;
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        final String username = extractUserEmail(token);
        return (username.equals(userDetails.getUsername())) && !isTokenExpired(token);
    }

    private boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }

    public Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    private Claims extractAllClaims(String token) {
        return Jwts
                .parserBuilder()
                .setSigningKey(getSignInKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    private Key getSignInKey() {
        byte[] keyBytes = Decoders.BASE64.decode(secretKey);
        return Keys.hmacShaKeyFor(keyBytes);
    }
}