package ec.llamagoexplore.core.services;

import ec.llamagoexplore.core.exceptions.CustomException;
import ec.llamagoexplore.core.models.Appointment;
import ec.llamagoexplore.core.models.Organization;
import ec.llamagoexplore.core.models.Route;
import ec.llamagoexplore.core.models.User;
import ec.llamagoexplore.core.models.enums.AppointmentStatus;
import ec.llamagoexplore.core.models.enums.ERole;
import ec.llamagoexplore.core.payload.request.OrganizationRequest;
import ec.llamagoexplore.core.repository.AppointmentRepository;
import ec.llamagoexplore.core.repository.OrganizationRepository;
import ec.llamagoexplore.core.repository.RouteRepository;
import ec.llamagoexplore.core.repository.UserRepository;
import ec.llamagoexplore.core.utils.SessionUtils;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@AllArgsConstructor
public class AdminCompanyService {

    private final OrganizationRepository organizationRepository;
    private final OrganizationService organizationService;
    private final AppointmentRepository appointmentRepository;
    private final RouteRepository routeRepository;
    private final UserRepository userRepository;

    public Organization getOrganization(){
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User userTmp = (User)authentication.getPrincipal();
        Optional<Organization> organization =  organizationRepository.findById( userTmp.getOrganization().getId());
        return organization.orElse(null);
    }

    public Organization updateOrganization(OrganizationRequest organizationRequest){
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User userTmp = (User)authentication.getPrincipal();
        if(userTmp.getOrganization()!= null){
            // Activating or deactivating an organization is up to the system admin
            organizationRequest.setIsActive(null);
            return organizationService.updateOrganization(userTmp.getOrganization().getId(), organizationRequest);
        }
        return null;
    }

    public List<Appointment> getOrganizationAppointments() {
        User user = SessionUtils.getUserOnSession();
        List<Route> routeList = routeRepository.findByOrganization(user.getOrganization());
        List<Appointment> appointmentList = new ArrayList<>();
        // Every status, so the admin also sees upcoming confirmed visits and the history
        for(Route route : routeList){
            appointmentList.addAll(appointmentRepository.findByRoute(route));
        }
        appointmentList.sort(Comparator.comparing(Appointment::getEventDate, Comparator.nullsLast(Comparator.naturalOrder())));
        return appointmentList;
    }

    public Optional<Appointment> getOrganizationAppointment(String appointmentId) {
        User user = SessionUtils.getUserOnSession();

        Optional<Appointment> appointment =  appointmentRepository.findById(appointmentId);
        if(appointment.isPresent()&& user.getOrganization().getId().equals(appointment.get().getRoute().getOrganization().getId())){
            return appointment;
        }else {
            return Optional.empty();
        }
    }

    // Assigning a guide confirms a pending visit; a confirmed one can change its guide
    public Optional<Appointment> assignGuideAppointment(String idAppointment, String idTouristGuide) {
        User user = SessionUtils.getUserOnSession();
        Optional<Appointment> appointment = getOrganizationAppointment(idAppointment);
        if (appointment.isEmpty()) {
            return Optional.empty();
        }
        Appointment _appointment = appointment.get();
        if (!isOpen(_appointment)) {
            throw new CustomException("El agendamiento ya no admite cambios", HttpStatus.CONFLICT.value());
        }
        User guide = userRepository.findById(idTouristGuide)
                .filter(candidate -> candidate.getOrganization() != null
                        && candidate.getOrganization().getId().equals(user.getOrganization().getId())
                        && candidate.getRoles() != null
                        && candidate.getRoles().contains(ERole.TOURIST_GUIDE))
                .orElseThrow(() -> new CustomException("El guía no pertenece a tu organización", HttpStatus.BAD_REQUEST.value()));
        _appointment.setTouristGuide(guide);
        _appointment.setStatus(AppointmentStatus.CONFIRMED);
        _appointment.setUpdatedAt(Instant.now());
        return Optional.of(appointmentRepository.save(_appointment));
    }

    public Optional<Appointment> cancelAppointment(String idAppointment) {
        Optional<Appointment> appointment = getOrganizationAppointment(idAppointment);
        if (appointment.isEmpty()) {
            return Optional.empty();
        }
        Appointment _appointment = appointment.get();
        if (!isOpen(_appointment)) {
            throw new CustomException("El agendamiento ya no admite cambios", HttpStatus.CONFLICT.value());
        }
        _appointment.setStatus(AppointmentStatus.CANCELLED);
        _appointment.setUpdatedAt(Instant.now());
        return Optional.of(appointmentRepository.save(_appointment));
    }

    private boolean isOpen(Appointment appointment) {
        return appointment.getStatus() == AppointmentStatus.PENDING
                || appointment.getStatus() == AppointmentStatus.CONFIRMED;
    }
}
