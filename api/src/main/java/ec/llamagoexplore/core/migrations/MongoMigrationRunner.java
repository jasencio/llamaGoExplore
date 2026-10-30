package ec.llamagoexplore.core.migrations;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.Date;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class MongoMigrationRunner {

    private final MongoTemplate mongoTemplate;
    private final List<MongoMigration> migrations;

    @EventListener(ApplicationReadyEvent.class)
    public void runMigrations() {
        migrations.stream()
                .sorted(Comparator.comparing(MongoMigration::version))
                .forEach(this::runMigration);
    }

    private void runMigration(MongoMigration migration) {
        String collection = "mongo_migrations";
        Document appliedMigration = mongoTemplate.findById(migration.version(), Document.class, collection);
        if (appliedMigration != null) {
            log.debug("Mongo migration {} is already applied", migration.version());
            return;
        }

        migration.apply();
        Document migrationRecord = new Document("_id", migration.version())
            .append("description", migration.description())
            .append("appliedAt", new Date());
        mongoTemplate.save(migrationRecord, collection);
        log.info("Applied Mongo migration {}: {}", migration.version(), migration.description());
    }
}
