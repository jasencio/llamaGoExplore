package ec.llamagoexplore.core.migrations;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class V002WorkflowIndexesMigration implements MongoMigration {

    private final MongoTemplate mongoTemplate;

    @Override
    public String version() {
        return "V002";
    }

    @Override
    public String description() {
        return "Create workflow indexes";
    }

    @Override
    public void apply() {
        ensureUnique(mongoTemplate.indexOps("users"), "uk_users_email", "email");
        ensure(mongoTemplate.indexOps("users"), "idx_users_organization", "organization.$id");
        ensure(mongoTemplate.indexOps("routes"), "idx_routes_organization", "organization.$id");
        ensure(mongoTemplate.indexOps("routes"), "idx_routes_active", "isActive");
        ensure(mongoTemplate.indexOps("appointments"), "idx_appointments_tourist", "tourist.$id");
        ensure(mongoTemplate.indexOps("appointments"), "idx_appointments_guide", "touristGuide.$id");
        ensure(mongoTemplate.indexOps("appointments"), "idx_appointments_route", "route.$id");
        ensure(mongoTemplate.indexOps("appointments"), "idx_appointments_date_status", "eventDate", "status");
    }

    private void ensure(org.springframework.data.mongodb.core.index.IndexOperations indexes,
                        String name, String... fields) {
        Index index = new Index().named(name);
        for (String field : fields) {
            index.on(field, Sort.Direction.ASC);
        }
        indexes.ensureIndex(index);
    }

    private void ensureUnique(org.springframework.data.mongodb.core.index.IndexOperations indexes,
                              String name, String field) {
        indexes.ensureIndex(new Index().named(name).on(field, Sort.Direction.ASC).unique());
    }
}
