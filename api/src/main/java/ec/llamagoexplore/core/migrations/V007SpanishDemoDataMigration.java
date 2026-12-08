package ec.llamagoexplore.core.migrations;

import ec.llamagoexplore.core.models.Organization;
import ec.llamagoexplore.core.models.Route;
import ec.llamagoexplore.core.models.User;
import ec.llamagoexplore.core.models.enums.ERole;
import ec.llamagoexplore.core.models.enums.Hardness;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Date;
import java.util.List;
import java.util.Set;

/**
 * Rewrites the demo data from V003 in Spanish with Ecuadorian places, and adds two more
 * operators with their routes, so the app can be shown to prospective clients in Ecuador.
 * Existing records are updated in place, keeping their ids and images.
 */
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "app.migrations.workflow-demo.enabled",
        havingValue = "true"
)
public class V007SpanishDemoDataMigration implements MongoMigration {

    private static final List<String> EVERY_DAY = List.of(
            "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY");

    private final MongoTemplate mongoTemplate;
    private final PasswordEncoder passwordEncoder;

    @Override
    public String version() {
        return "V007";
    }

    @Override
    public String description() {
        return "Spanish demo data with Ecuadorian operators and routes";
    }

    @Override
    public void apply() {
        Date now = new Date();

        updateFirstOrganization(now);
        updateDemoUsers();
        updateFirstRoute();

        Organization cotopaxi = mongoTemplate.findById("workflow-org-1", Organization.class);
        saveRoute("workflow-route-2", cotopaxi,
                "Laguna de Limpiopungo",
                "Caminata suave alrededor de la laguna de Limpiopungo, al pie del Cotopaxi y el Rumiñahui. "
                        + "Es común ver caballos salvajes, venados de cola blanca y aves del páramo. Ideal para familias.",
                "90", "3", Hardness.LOW);

        Organization quilotoa = mongoTemplate.save(Organization.builder()
                .id("workflow-org-2")
                .name("Kawsay Quilotoa Turismo Comunitario")
                .description("Turismo comunitario kichwa en la laguna del Quilotoa. Las familias de la comunidad "
                        + "guían las caminatas y comparten su cultura, su comida y sus artesanías.")
                .phone("0990000020")
                .address("Comunidad Ponce Quilotoa, Zumbahua, Cotopaxi")
                .timeOpenWeek("07:00")
                .timeCloseWeek("17:00")
                .timeOpenSaturday("07:00")
                .timeCloseSaturday("17:00")
                .timeOpenSunday("07:00")
                .timeCloseSunday("16:00")
                .daysWeekEnabled(EVERY_DAY)
                .isActive(true)
                .createdAt(now)
                .updatedAt(now)
                .build());
        saveOwnerGuide("workflow-owner-quilotoa", "Rosa Pilaguano", "quilotoa@llamagoexplore.ec", "0990000021", quilotoa);
        saveRoute("workflow-route-3", quilotoa,
                "Vuelta al cráter del Quilotoa",
                "Recorrido completo por el filo del cráter, a más de 3.800 m de altura, con vistas a la laguna "
                        + "verde esmeralda y a los volcanes Illinizas y Cotopaxi en días despejados.",
                "300", "11", Hardness.HIGH);
        saveRoute("workflow-route-4", quilotoa,
                "Descenso a la laguna del Quilotoa",
                "Bajada desde el mirador hasta la orilla de la laguna, con tiempo para un paseo en kayak. "
                        + "El regreso es en subida; se puede volver a caballo.",
                "150", "2", Hardness.MEDIUM);

        Organization mindo = mongoTemplate.save(Organization.builder()
                .id("workflow-org-3")
                .name("Nube Verde Mindo")
                .description("Guías naturalistas del bosque nublado de Mindo. Caminatas entre cascadas, "
                        + "orquídeas y colibríes, a dos horas de Quito.")
                .phone("0990000030")
                .address("Av. Quito y calle Colibríes, Mindo, Pichincha")
                .timeOpenWeek("06:00")
                .timeCloseWeek("17:00")
                .timeOpenSaturday("06:00")
                .timeCloseSaturday("17:00")
                .timeOpenSunday("06:00")
                .timeCloseSunday("15:00")
                .daysWeekEnabled(EVERY_DAY)
                .isActive(true)
                .createdAt(now)
                .updatedAt(now)
                .build());
        saveOwnerGuide("workflow-owner-mindo", "Jorge Andrade", "mindo@llamagoexplore.ec", "0990000031", mindo);
        saveRoute("workflow-route-5", mindo,
                "Sendero de las cascadas",
                "Cruce en tarabita sobre el valle y caminata por el bosque nublado hasta siete cascadas. "
                        + "Lleva ropa para mojarse si quieres bañarte en las pozas.",
                "180", "5", Hardness.MEDIUM);
        saveRoute("workflow-route-6", mindo,
                "Observación de aves al amanecer",
                "Salida temprana con guía naturalista y binoculares para ver tangaras, tucanes y el gallo "
                        + "de la peña. Ritmo tranquilo, apto para principiantes.",
                "150", "3", Hardness.LOW);
    }

    private void updateFirstOrganization(Date now) {
        mongoTemplate.updateFirst(
                Query.query(Criteria.where("id").is("workflow-org-1")),
                new Update()
                        .set("name", "Llama Andina Expediciones")
                        .set("description", "Operadora de montaña en el Parque Nacional Cotopaxi. Caminatas guiadas "
                                + "por el páramo, lagunas andinas y el refugio del volcán, con guías certificados.")
                        .set("phone", "0990000010")
                        .set("address", "Calle Quito y Av. Amazonas, Latacunga, Cotopaxi")
                        .set("updatedAt", now),
                Organization.class);
    }

    private void updateDemoUsers() {
        updateUser("workflow-system-admin-1", "Andrés Villacís", "sistema@llamagoexplore.ec", "0990000001", "Sistema123!");
        updateUser("workflow-admin-1", "Paola Herrera", "operador@llamagoexplore.ec", "0990000002", "Operador123!");
        updateUser("workflow-guide-1", "Diego Chiluisa", "guia@llamagoexplore.ec", "0990000003", "Guia123!");
        updateUser("workflow-tourist-1", "María José Guamán", "turista@llamagoexplore.ec", "0990000004", "Turista123!");
    }

    private void updateUser(String id, String name, String email, String phone, String password) {
        mongoTemplate.updateFirst(
                Query.query(Criteria.where("id").is(id)),
                new Update()
                        .set("name", name)
                        .set("email", email)
                        .set("phone", phone)
                        .set("password", passwordEncoder.encode(password)),
                User.class);
    }

    private void updateFirstRoute() {
        mongoTemplate.updateFirst(
                Query.query(Criteria.where("id").is("workflow-route-1")),
                new Update()
                        .set("name", "Refugio José Rivas y glaciar del Cotopaxi")
                        .set("description", "Subida desde el parqueadero a 4.500 m hasta el refugio José Rivas "
                                + "y el borde del glaciar del volcán Cotopaxi. Se recomienda haber pasado unos días "
                                + "en la sierra para aclimatarse.")
                        .set("hardness", Hardness.HIGH),
                Route.class);
    }

    // Small operators where the owner also leads the visits: organization administrator plus guide
    private void saveOwnerGuide(String id, String name, String email, String phone, Organization organization) {
        mongoTemplate.save(User.builder()
                .id(id)
                .name(name)
                .email(email)
                .phone(phone)
                .password(passwordEncoder.encode("Operador123!"))
                .roles(Set.of(ERole.ADMIN_COMPANY, ERole.TOURIST_GUIDE))
                .organization(organization)
                .build());
    }

    private void saveRoute(String id, Organization organization, String name, String description,
                           String minutes, String distance, Hardness hardness) {
        mongoTemplate.save(Route.builder()
                .id(id)
                .organization(organization)
                .name(name)
                .description(description)
                .minutes(minutes)
                .distance(distance)
                .hardness(hardness)
                .isActive(true)
                .build());
    }
}
