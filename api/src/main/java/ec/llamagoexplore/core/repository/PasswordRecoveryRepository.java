package ec.llamagoexplore.core.repository;

import ec.llamagoexplore.core.models.PasswordRecovery;
import ec.llamagoexplore.core.models.User;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface PasswordRecoveryRepository extends MongoRepository<PasswordRecovery, String> {
    Optional<PasswordRecovery> findByUser(User user);
    Optional<PasswordRecovery> findByUserAndRecoveryCode(User user, String recoveryCode);
}