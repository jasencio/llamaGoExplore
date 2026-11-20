package ec.llamagoexplore.core.migrations;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@RequiredArgsConstructor
public class V005RefreshTokenIndexesMigration implements MongoMigration {

    private final MongoTemplate mongoTemplate;

    @Override
    public String version() {
        return "V005";
    }

    @Override
    public String description() {
        return "Create refresh token indexes";
    }

    @Override
    public void apply() {
        IndexOperations indexes = mongoTemplate.indexOps("refresh_tokens");
        indexes.ensureIndex(new Index().named("uk_refresh_tokens_hash").on("tokenHash", Sort.Direction.ASC).unique());
        indexes.ensureIndex(new Index().named("idx_refresh_tokens_family").on("familyId", Sort.Direction.ASC));
        indexes.ensureIndex(new Index().named("idx_refresh_tokens_user").on("userId", Sort.Direction.ASC));
        // Mongo removes each token once its expiresAt has passed
        indexes.ensureIndex(new Index().named("ttl_refresh_tokens_expires_at")
                .on("expiresAt", Sort.Direction.ASC).expire(Duration.ZERO));
    }
}
