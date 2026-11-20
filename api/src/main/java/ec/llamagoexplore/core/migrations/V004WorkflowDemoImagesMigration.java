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

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "app.migrations.workflow-demo.enabled",
        havingValue = "true"
)
public class V004WorkflowDemoImagesMigration implements MongoMigration {

    private final MongoTemplate mongoTemplate;
    private final S3Service s3Service;

    @Override
    public String version() {
        return "V004";
    }

    @Override
    public String description() {
        return "Upload images for API workflow demo data";
    }

    @Override
    public void apply() {
        mongoTemplate.updateFirst(
                Query.query(Criteria.where("id").is("workflow-org-1")),
                Update.update("image", uploadDemoImage("demo-images/organization.jpg")),
                Organization.class);

        mongoTemplate.updateFirst(
                Query.query(Criteria.where("id").is("workflow-route-1")),
                Update.update("mainImage", uploadDemoImage("demo-images/route.jpg")),
                Route.class);
    }

    private File uploadDemoImage(String classpathLocation) {
        try (InputStream image = new ClassPathResource(classpathLocation).getInputStream()) {
            return s3Service.uploadFileFromStream(new ByteArrayInputStream(image.readAllBytes()), "image.jpg");
        } catch (IOException e) {
            throw new UncheckedIOException("Could not upload demo image " + classpathLocation, e);
        }
    }
}
