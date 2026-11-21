package ec.llamagoexplore.core.services;

import ec.llamagoexplore.core.exceptions.CustomException;
import ec.llamagoexplore.core.models.Organization;
import ec.llamagoexplore.core.models.Role;
import ec.llamagoexplore.core.models.User;
import ec.llamagoexplore.core.models.enums.ERole;
import ec.llamagoexplore.core.payload.request.UserRequest;
import ec.llamagoexplore.core.repository.OrganizationRepository;
import ec.llamagoexplore.core.repository.RoleRepository;
import ec.llamagoexplore.core.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
public class UserService {

    @Autowired
    UserRepository userRepository;

    @Autowired
    RoleRepository roleRepository;

    @Autowired
    OrganizationRepository organizationRepository;

    @Autowired
    PasswordEncoder encoder;

    public List<User> getAll() {
        return userRepository.findAll();
    }

    public ResponseEntity<?> getOne(String id) {
        Optional<User> user = userRepository.findById(id);
        if(user.isPresent()){
            return ResponseEntity.ok(user.get());
        }else{
            return ResponseEntity.notFound().build();
        }
    }

    public User createUser(UserRequest userRequest) {
        User user = User.
                builder().
                name(userRequest.getName()).
                email(userRequest.getEmail()).
                phone(userRequest.getPhone()).
                roles(userRequest.getRoles()).
                organization(findOrganization(userRequest.getIdOrganization())).
                password(encoder.encode(userRequest.getPassword())).build();
        return userRepository.save(user);
    }

    public User updateUser(String id, UserRequest userRequest) {
        Optional<User> user = userRepository.findById(id);

        if (user.isPresent()) {
            validateRoles(userRequest.getRoles());
            Organization organization = findOrganization(userRequest.getIdOrganization());
            User _user = user.get();
            _user.setName(userRequest.getName() != null ? userRequest.getName() : _user.getName());
            _user.setEmail(userRequest.getEmail() != null ? userRequest.getEmail() : _user.getEmail());
            _user.setPhone(userRequest.getPhone() != null ? userRequest.getPhone() : _user.getPhone());
            _user.setPassword(userRequest.getPassword() != null ? encoder.encode(userRequest.getPassword()) : _user.getPassword());
            _user.setOrganization(organization != null ? organization
                    : _user.getOrganization());
            _user.setRoles(userRequest.getRoles() != null ? userRequest.getRoles() : _user.getRoles());
            // Guides and organization admins work for an organization
            if (hasOrganizationRole(_user.getRoles()) && _user.getOrganization() == null) {
                throw new CustomException("Elige la organización del usuario", HttpStatus.BAD_REQUEST.value());
            }
            return userRepository.save(_user);
        } else {
            return null;
        }
    }

    private static final Set<ERole> ORGANIZATION_ROLES = Set.of(ERole.ADMIN_COMPANY, ERole.TOURIST_GUIDE);

    // One role per user; the only combination allowed is organization admin plus guide
    private void validateRoles(Set<ERole> roles) {
        if (roles == null) {
            return;
        }
        boolean valid = roles.size() == 1 || ORGANIZATION_ROLES.equals(new HashSet<>(roles));
        if (!valid) {
            throw new CustomException(
                    "Un usuario tiene un solo rol; solo administrador de organización y guía pueden combinarse",
                    HttpStatus.BAD_REQUEST.value());
        }
    }

    private boolean hasOrganizationRole(Set<ERole> roles) {
        return roles != null && roles.stream().anyMatch(ORGANIZATION_ROLES::contains);
    }

    public void deleteUser(String id){
        userRepository.deleteById(id);
    }

    private Set<Role> findRoles(Set<String> idRoles){
        if(idRoles!=null){
            Set<Role> roles = new HashSet<>();
            for (String idRole : idRoles) {
                Optional<Role> auxRole= roleRepository.findById(idRole);
                auxRole.ifPresent(roles::add);
            }
           return roles;
        }
        return null;
    }

    private Organization findOrganization(String idOrganizations){
        if(idOrganizations!=null){
            Optional<Organization> organization = organizationRepository.findById(idOrganizations);
            return organization.orElse(null);
        }
        return null;
    }
}
