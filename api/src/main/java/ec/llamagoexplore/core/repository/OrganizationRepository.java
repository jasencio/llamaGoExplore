package ec.llamagoexplore.core.repository;

import ec.llamagoexplore.core.models.Organization;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface OrganizationRepository extends MongoRepository<Organization, String> {
    List<Organization> findByIsActiveTrue();
    Optional<Organization> findByIdAndIsActiveTrue(String id);
}
