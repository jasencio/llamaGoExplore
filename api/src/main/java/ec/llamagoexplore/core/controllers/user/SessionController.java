package ec.llamagoexplore.core.controllers.user;

import ec.llamagoexplore.core.payload.request.RefreshTokenRequest;
import ec.llamagoexplore.core.security.services.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/user/session")
public class SessionController {

    private final AuthService authenticationService;

    private SessionController(AuthService authenticationService){
        this.authenticationService = authenticationService;
    }

    @PostMapping("/logout")
    public ResponseEntity<?> closeSession(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) RefreshTokenRequest refreshTokenRequest) {
        return authenticationService.logout(authHeader, refreshTokenRequest);
    }
}
