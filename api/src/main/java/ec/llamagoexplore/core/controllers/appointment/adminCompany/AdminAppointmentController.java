package ec.llamagoexplore.core.controllers.appointment.adminCompany;

import ec.llamagoexplore.core.models.Appointment;
import ec.llamagoexplore.core.payload.request.AssignGuideRequest;
import ec.llamagoexplore.core.services.AppointmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/appointments")
@RequiredArgsConstructor
public class AdminAppointmentController {
    
    private final AppointmentService appointmentService;

    @PostMapping("/{id}/assignGuide")
    public ResponseEntity<?> assignGuideAppointment(@PathVariable("id") String id, @RequestBody AssignGuideRequest assignGuideRequest) {
        try {
            Appointment appointment = appointmentService.assignGuideAppointment(id, assignGuideRequest.getIdTouristGuide());
            return new ResponseEntity<>(appointment, HttpStatus.OK);
        } catch (Exception e) {
            e.printStackTrace();
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
