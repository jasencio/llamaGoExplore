package ec.llamagoexplore.core.migrations;

import ec.llamagoexplore.core.models.Appointment;
import ec.llamagoexplore.core.models.Organization;
import ec.llamagoexplore.core.models.Route;
import ec.llamagoexplore.core.models.User;
import ec.llamagoexplore.core.models.enums.AppointmentStatus;
import ec.llamagoexplore.core.models.enums.ERole;
import ec.llamagoexplore.core.models.enums.Hardness;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Set;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "app.migrations.workflow-demo.enabled",
        havingValue = "true"
)
public class V003WorkflowDemoMigration implements MongoMigration {

    private final MongoTemplate mongoTemplate;
    private final PasswordEncoder passwordEncoder;

    @Override
    public String version() {
        return "V003";
    }

    @Override
    public String description() {
        return "Seed API workflow demo data";
    }

    @Override
    public void apply() {
        Instant now = Instant.now();
        Date createdAt = Date.from(now);

        Organization organization = mongoTemplate.save(
                Organization.builder()
                        .id("workflow-org-1")
                        .name("Workflow Tours")
                        .description("Generic organization for API workflow tests")
                        .phone("1000000000")
                        .address("API Test Street 1")
                        .timeOpenWeek("08:00")
                        .timeCloseWeek("18:00")
                        .timeOpenSaturday("09:00")
                        .timeCloseSaturday("14:00")
                        .timeOpenSunday("09:00")
                        .timeCloseSunday("14:00")
                        .daysWeekEnabled(java.util.List.of("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"))
                        .isActive(true)
                        .createdAt(createdAt)
                        .updatedAt(createdAt)
                        .build());

        mongoTemplate.save(User.builder()
                .id("workflow-system-admin-1")
                .name("System Admin")
                .email("workflow.system.admin@example.com")
                .phone("100000001")
                .password(passwordEncoder.encode("SystemAdmin123!"))
                .roles(Set.of(ERole.ADMIN_SYSTEM))
                .build());

        User companyAdmin = mongoTemplate.save(User.builder()
                .id("workflow-admin-1")
                .name("Company Admin")
                .email("workflow.admin@example.com")
                .phone("100000002")
                .password(passwordEncoder.encode("Admin123!"))
                .roles(Set.of(ERole.ADMIN_COMPANY))
                .organization(organization)
                .build());

        User guide = mongoTemplate.save(User.builder()
                .id("workflow-guide-1")
                .name("Tourist Guide")
                .email("workflow.guide@example.com")
                .phone("100000003")
                .password(passwordEncoder.encode("Guide123!"))
                .roles(Set.of(ERole.TOURIST_GUIDE))
                .organization(organization)
                .build());

        User tourist = mongoTemplate.save(User.builder()
                .id("workflow-tourist-1")
                .name("Tourist")
                .email("workflow.tourist@example.com")
                .phone("100000004")
                .password(passwordEncoder.encode("Tourist123!"))
                .roles(Set.of(ERole.TOURIST))
                .organization(organization)
                .build());

        Route route = mongoTemplate.save(Route.builder()
                .id("workflow-route-1")
                .organization(organization)
                .name("Cotopaxi Workflow Route")
                .description("Generic route for API workflow tests")
                .minutes("180")
                .hardness(Hardness.MEDIUM)
                .distance("12 km")
                .isActive(true)
                .build());

        Instant confirmedStart = now.plus(7, ChronoUnit.DAYS).plus(9, ChronoUnit.HOURS);
        Instant confirmedEnd = confirmedStart.plus(3, ChronoUnit.HOURS);

        mongoTemplate.save(Appointment.builder()
                .id("workflow-appointment-1")
                .tourist(tourist)
                .touristGuide(guide)
                .route(route)
                .groupSize(1)
                .eventDate(Date.from(now.plus(7, ChronoUnit.DAYS)))
                .eventTimeInit(confirmedStart)
                .eventTimeEnd(confirmedEnd)
                .status(AppointmentStatus.CONFIRMED)
                .createdAt(now)
                .updatedAt(now)
                .build());

        mongoTemplate.save(Appointment.builder()
                .id("workflow-appointment-2")
                .tourist(tourist)
                .route(route)
                .groupSize(2)
                .eventDate(Date.from(now.plus(8, ChronoUnit.DAYS)))
                .eventTimeInit(confirmedEnd.plus(1, ChronoUnit.DAYS))
                .eventTimeEnd(confirmedEnd.plus(1, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS))
                .status(AppointmentStatus.PENDING)
                .createdAt(now)
                .updatedAt(now)
                .build());
    }
}
