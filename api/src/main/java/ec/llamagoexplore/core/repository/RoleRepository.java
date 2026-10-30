package ec.llamagoexplore.core.repository;


import ec.llamagoexplore.core.models.enums.ERole;
import ec.llamagoexplore.core.models.Role;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface RoleRepository extends MongoRepository<Role, String> {
  Optional<Role> findByName(ERole name);
}
