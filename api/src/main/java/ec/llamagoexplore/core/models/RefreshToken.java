package ec.llamagoexplore.core.models;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

// Long-lived token used to get new access tokens. Only its SHA-256 hash is stored.
// Tokens of the same sign-in share a familyId, so a reused token revokes the whole family.
@Document(collection = "refresh_tokens")
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RefreshToken {
    @Id
    private String id;
    private String userId;
    private String tokenHash;
    private String familyId;
    private Instant createdAt;
    // Mongo deletes the document after this moment (TTL index from V005)
    private Instant expiresAt;
    private Instant revokedAt;
    private String replacedByHash;
}
