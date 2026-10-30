package ec.llamagoexplore.core.migrations;

import ec.llamagoexplore.core.models.Role;
import ec.llamagoexplore.core.models.enums.ERole;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class V001SeedRolesMigration implements MongoMigration {

    private final MongoTemplate mongoTemplate;

    @Override
    public String version() {
        return "V001";
    }

    @Override
    public String description() {
        return "Seed workflow roles";
    }

    @Override
    public void apply() {
        for (ERole roleName : ERole.values()) {
            boolean exists = mongoTemplate.query(Role.class)
                    .matching(org.springframework.data.mongodb.core.query.Query.query(
                            org.springframework.data.mongodb.core.query.Criteria.where("name").is(roleName)))
                    .exists();
            if (!exists) {
                mongoTemplate.save(Role.builder().name(roleName).build());
            }
        }

        mongoTemplate.indexOps(Role.class).ensureIndex(
                new org.springframework.data.mongodb.core.index.Index()
                        .named("uk_roles_name")
                        .on("name", org.springframework.data.domain.Sort.Direction.ASC)
                        .unique());
    }
}
