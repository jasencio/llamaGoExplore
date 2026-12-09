# App Flows

[Español](FLOWS.md) | **English**

The main screens of llamaGoExplore, one section per role. The screenshots were taken on an Android emulator running the app in Expo Go against the local API with the Ecuadorian demo data (`SEED_WORKFLOW_DATA=true`); see the [README](../README.en.md) for how to run it. The app's interface is in Spanish.

| Role | Signs in with | What they do |
|---|---|---|
| [Guest](#guest) | — | Browse places and routes, sign in or create an account |
| [Tourist](#tourist) | `turista@llamagoexplore.ec` | Book visits and follow their status |
| [Operator](#operator) | `operador@llamagoexplore.ec` | Confirm bookings by assigning a guide; manage routes, guides and the organization profile |
| [Guide](#guide) | `guia@llamagoexplore.ec` | See their next visit and every visit assigned to them |
| [System administrator](#system-administrator) | `sistema@llamagoexplore.ec` | Manage organizations and users |

The passwords are in the [README](../README.en.md#test-the-scheduling-api).

## Guest

Anyone can browse places and routes without an account. Booking asks them to sign in or sign up.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/invitado-ruta.jpg" width="240" alt="Laguna de Limpiopungo route details for a guest"><br><sub><b>1.</b> Route: details, meeting point, and a prompt to sign in to book</sub></td>
    <td align="center" width="33%"><img src="screenshots/invitado-registro.jpg" width="240" alt="Sign-up screen"><br><sub><b>2.</b> Create an account (new accounts are tourists)</sub></td>
    <td width="33%"></td>
  </tr>
</table>

## Tourist

A tourist picks a route, a day, a free time slot and the group size. The booking stays pending until the operator assigns a guide. The [README GIF](../README.en.md) shows this whole flow.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/turista-reserva.jpg" width="240" alt="Booking form"><br><sub><b>1.</b> Booking: day, free time slots and group size</sub></td>
    <td align="center" width="33%"><img src="screenshots/turista-mis-visitas.jpg" width="240" alt="Mis visitas tab"><br><sub><b>2.</b> "Mis visitas": next visit first, then upcoming and history</sub></td>
    <td align="center" width="33%"><img src="screenshots/turista-visita-confirmada.jpg" width="240" alt="Confirmed visit details"><br><sub><b>3.</b> A confirmed visit with its guide and next steps</sub></td>
  </tr>
</table>

## Operator

Staff accounts open on "Inicio", which shows what needs them, and cannot book. Assigning a guide confirms a pending booking; the operator can also reject it, change the guide or cancel a confirmed visit.

<table>
  <tr>
    <td align="center" width="33%"><img src="media/operadora-inicio.jpg" width="240" alt="Operator home"><br><sub><b>1.</b> Inicio: bookings waiting for confirmation</sub></td>
    <td align="center" width="33%"><img src="screenshots/operadora-agendamientos.jpg" width="240" alt="Booking list"><br><sub><b>2.</b> Bookings: to confirm, confirmed and history</sub></td>
    <td align="center" width="33%"><img src="screenshots/operadora-reserva-pendiente.jpg" width="240" alt="Pending booking"><br><sub><b>3.</b> A pending booking: reject it or assign a guide</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/operadora-asignar-guia.jpg" width="240" alt="Choosing a guide"><br><sub><b>4.</b> Pick a guide; this confirms the booking</sub></td>
    <td align="center"><img src="screenshots/operadora-reserva-confirmada.jpg" width="240" alt="Confirmed booking"><br><sub><b>5.</b> Confirmed: change the guide or cancel the visit</sub></td>
    <td align="center"><img src="screenshots/operadora-rutas.jpg" width="240" alt="Route list"><br><sub><b>6.</b> Routes, filtered by active and inactive</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/operadora-editar-ruta.jpg" width="240" alt="Route edit form"><br><sub><b>7.</b> Edit a route: photo, details, duration and distance</sub></td>
    <td align="center"><img src="screenshots/operadora-guias.jpg" width="240" alt="Guide list"><br><sub><b>8.</b> Guides with their upcoming visits</sub></td>
    <td></td>
  </tr>
</table>

## Guide

Guides open on their next visit and see every visit assigned to them.

<table>
  <tr>
    <td align="center" width="33%"><img src="media/guia-inicio.jpg" width="240" alt="Guide home"><br><sub><b>1.</b> Inicio: the next visit and directions</sub></td>
    <td align="center" width="33%"><img src="screenshots/guia-asignaciones.jpg" width="240" alt="Mis asignaciones"><br><sub><b>2.</b> "Mis asignaciones": upcoming and history</sub></td>
    <td width="33%"></td>
  </tr>
</table>

## System administrator

System administrators manage organizations and users. Each user has one role; the only combination allowed is organization administrator plus guide, and both need an organization.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/sistema-organizaciones.jpg" width="240" alt="Organization list"><br><sub><b>1.</b> Organizations, filtered by status</sub></td>
    <td align="center" width="33%"><img src="screenshots/sistema-usuarios.jpg" width="240" alt="User list"><br><sub><b>2.</b> Users with their role</sub></td>
    <td align="center" width="33%"><img src="screenshots/sistema-usuario.jpg" width="240" alt="User with two roles"><br><sub><b>3.</b> A user with the allowed combination: administrator and guide</sub></td>
  </tr>
</table>
