package ec.llamagoexplore.core.migrations;

import ec.llamagoexplore.core.models.File;
import ec.llamagoexplore.core.models.Organization;
import ec.llamagoexplore.core.models.Route;
import ec.llamagoexplore.core.services.S3Service;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Map;

/**
 * Sets photos of the real places on the Spanish demo data from V007. The photos come from
 * Wikimedia Commons; their authors and licenses are listed in demo-images/CREDITS.md.
 * Re-running it uploads the photos again and points the records at the new copies.
 */
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "app.migrations.workflow-demo.enabled",
        havingValue = "true"
)
public class V008DemoPhotosMigration implements MongoMigration {

    private static final Map<String, String> ORGANIZATION_PHOTOS = Map.of(
            "workflow-org-1", "demo-images/org-cotopaxi.jpg",
            "workflow-org-2", "demo-images/org-quilotoa.jpg",
            "workflow-org-3", "demo-images/org-mindo.jpg");

    private static final Map<String, String> ROUTE_PHOTOS = Map.of(
            "workflow-route-2", "demo-images/route-limpiopungo.jpg",
            "workflow-route-3", "demo-images/route-quilotoa-crater.jpg",
            "workflow-route-4", "demo-images/route-quilotoa-laguna.jpg",
            "workflow-route-5", "demo-images/route-mindo-cascadas.jpg",
            "workflow-route-6", "demo-images/route-mindo-aves.jpg");

    private final MongoTemplate mongoTemplate;
    private final S3Service s3Service;

    @Override
    public String version() {
        return "V008";
    }

    @Override
    public String description() {
        return "Photos of the real places for the Spanish demo data";
    }

    @Override
    public void apply() {
        // workflow-route-1 keeps the Cotopaxi glacier photo from V004
        ORGANIZATION_PHOTOS.forEach((id, photo) -> mongoTemplate.updateFirst(
                Query.query(Criteria.where("id").is(id)),
                Update.update("image", upload(photo)),
                Organization.class));

        ROUTE_PHOTOS.forEach((id, photo) -> mongoTemplate.updateFirst(
                Query.query(Criteria.where("id").is(id)),
                Update.update("mainImage", upload(photo)),
                Route.class));
    }

    private File upload(String classpathLocation) {
        try (InputStream image = new ClassPathResource(classpathLocation).getInputStream()) {
            return s3Service.uploadFileFromStream(new ByteArrayInputStream(image.readAllBytes()), "image.jpg");
        } catch (IOException e) {
            throw new UncheckedIOException("Could not upload demo photo " + classpathLocation, e);
        }
    }
}
