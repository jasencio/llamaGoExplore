# App Flows

Screenshots of the main flows in the llamaGoExplore app, one section per role. They were taken on an Android emulator (Pixel-size screen) running the app in Expo Go against the local API with the seeded demo data (`SEED_WORKFLOW_DATA=true`); see the [root README](../README.en.md) for how to run it. The app's interface is in Spanish.

> These screenshots still show the earlier English demo data ("Workflow Tours"). The demo data is now in Spanish with Ecuadorian operators (migrations V007 and V008), and the accounts below are the current ones. Up-to-date screenshots of the main screens are in [docs/media/](media/).

| Role | Signs in with | What they do |
|---|---|---|
| [Guest](#guest) | — | Browse places and routes, sign in or create an account |
| [Tourist](#tourist) | `turista@llamagoexplore.ec` | Book visits and follow their status |
| [Organization administrator](#organization-administrator) | `operador@llamagoexplore.ec` | Confirm bookings by assigning a guide; manage routes, guides and the organization profile |
| [Guide](#guide) | `guia@llamagoexplore.ec` | See their next visit and assigned visits |
| [System administrator](#system-administrator) | `sistema@llamagoexplore.ec` | Manage organizations and users |

## Guest

Anyone can browse places and routes without an account. Booking asks them to sign in.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/guest/01-explore.png" width="240" alt="Explore tab for a guest"><br><sub><b>1.</b> Explore: places to visit, with today's hours</sub></td>
    <td align="center" width="33%"><img src="screenshots/guest/02-organization.png" width="240" alt="Organization screen"><br><sub><b>2.</b> Organization: opening hours and its routes</sub></td>
    <td align="center" width="33%"><img src="screenshots/guest/03-route.png" width="240" alt="Route detail for a guest"><br><sub><b>3.</b> Route: details, meeting point, and a prompt to sign in to book</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/guest/04-login.png" width="240" alt="Login screen"><br><sub><b>4.</b> Sign in, or keep exploring without an account</sub></td>
    <td align="center"><img src="screenshots/guest/05-signup.png" width="240" alt="Sign-up screen"><br><sub><b>5.</b> Create an account (new accounts are tourists)</sub></td>
    <td align="center"><img src="screenshots/guest/06-forgot-password.png" width="240" alt="Forgot password screen"><br><sub><b>6.</b> Password recovery by email</sub></td>
  </tr>
</table>

## Tourist

A tourist picks a route, a day, a time slot and the group size. The booking stays pending until the organization assigns a guide.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/tourist/01-explore.png" width="240" alt="Explore tab for a tourist"><br><sub><b>1.</b> Explore, with a badge for upcoming visits</sub></td>
    <td align="center" width="33%"><img src="screenshots/tourist/02-route.png" width="240" alt="Route detail with booking button"><br><sub><b>2.</b> Route detail with "Agendar visita"</sub></td>
    <td align="center" width="33%"><img src="screenshots/tourist/03-booking.png" width="240" alt="Booking form"><br><sub><b>3.</b> Booking: day, free time slots and group size</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/tourist/04-booking-sent.png" width="240" alt="Booking sent"><br><sub><b>4.</b> Request sent, pending confirmation</sub></td>
    <td align="center"><img src="screenshots/tourist/05-my-visits.png" width="240" alt="My visits tab"><br><sub><b>5.</b> "Mis visitas": next visit first, upcoming and history</sub></td>
    <td align="center"><img src="screenshots/tourist/06-visit-detail.png" width="240" alt="Confirmed visit detail"><br><sub><b>6.</b> A confirmed visit with its guide and next steps</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/tourist/07-profile.png" width="240" alt="Profile tab"><br><sub><b>7.</b> Profile: photo, visit counts and personal data</sub></td>
    <td></td>
    <td></td>
  </tr>
</table>

## Organization administrator

Staff accounts open on "Inicio", which shows what needs them, instead of "Mis visitas"; they cannot book. Assigning a guide confirms a pending booking; the administrator can also reject it, change the guide or cancel a confirmed visit.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/org-admin/01-home.png" width="240" alt="Organization admin home"><br><sub><b>1.</b> Inicio: bookings waiting for confirmation</sub></td>
    <td align="center" width="33%"><img src="screenshots/org-admin/02-side-menu.png" width="240" alt="Side menu"><br><sub><b>2.</b> Side menu with the organization tools</sub></td>
    <td align="center" width="33%"><img src="screenshots/org-admin/03-appointments.png" width="240" alt="Appointment list"><br><sub><b>3.</b> Bookings: to confirm, confirmed and history</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/org-admin/04-appointment-detail.png" width="240" alt="Pending appointment"><br><sub><b>4.</b> A pending booking: reject or assign a guide</sub></td>
    <td align="center"><img src="screenshots/org-admin/05-assign-guide.png" width="240" alt="Assign guide sheet"><br><sub><b>5.</b> Pick a guide; this confirms the booking</sub></td>
    <td align="center"><img src="screenshots/org-admin/06-appointment-confirmed.png" width="240" alt="Confirmed appointment"><br><sub><b>6.</b> Confirmed: change the guide or cancel the visit</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/org-admin/07-routes.png" width="240" alt="Route list"><br><sub><b>7.</b> Routes, filtered by active and inactive</sub></td>
    <td align="center"><img src="screenshots/org-admin/08-route-detail.png" width="240" alt="Route detail"><br><sub><b>8.</b> Route detail: deactivate or edit</sub></td>
    <td align="center"><img src="screenshots/org-admin/09-route-edit.png" width="240" alt="Route edit form"><br><sub><b>9.</b> Edit a route: photo, details, duration and distance</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/org-admin/10-guides.png" width="240" alt="Guide list"><br><sub><b>10.</b> Guides with their upcoming visits</sub></td>
    <td align="center"><img src="screenshots/org-admin/11-guide-detail.png" width="240" alt="Guide detail"><br><sub><b>11.</b> A guide's upcoming visits</sub></td>
    <td align="center"><img src="screenshots/org-admin/12-organization-profile.png" width="240" alt="Organization profile"><br><sub><b>12.</b> The organization's profile and opening hours</sub></td>
  </tr>
</table>

## Guide

Guides open on their next visit and see every visit assigned to them.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/guide/01-home.png" width="240" alt="Guide home"><br><sub><b>1.</b> Inicio: the next visit and directions</sub></td>
    <td align="center" width="33%"><img src="screenshots/guide/02-assignments.png" width="240" alt="Assignment list"><br><sub><b>2.</b> "Mis asignaciones": upcoming and history</sub></td>
    <td align="center" width="33%"><img src="screenshots/guide/03-assignment-detail.png" width="240" alt="Assignment detail"><br><sub><b>3.</b> Visit detail: when, where and who</sub></td>
  </tr>
</table>

## System administrator

System administrators manage organizations and users. Each user has one role; the only combination allowed is organization administrator plus guide, and both need an organization.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/system-admin/01-home.png" width="240" alt="System admin home"><br><sub><b>1.</b> Inicio: users and active organizations</sub></td>
    <td align="center" width="33%"><img src="screenshots/system-admin/02-organizations.png" width="240" alt="Organization list"><br><sub><b>2.</b> Organizations, filtered by status</sub></td>
    <td align="center" width="33%"><img src="screenshots/system-admin/03-organization-detail.png" width="240" alt="Organization detail"><br><sub><b>3.</b> Organization detail: deactivate or edit</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/system-admin/04-organization-form.png" width="240" alt="Create organization form"><br><sub><b>4.</b> Create an organization: photo and details</sub></td>
    <td align="center"><img src="screenshots/system-admin/05-opening-hours.png" width="240" alt="Opening hours editor"><br><sub><b>5.</b> Opening hours for weekdays, Saturday and Sunday</sub></td>
    <td align="center"><img src="screenshots/system-admin/06-users.png" width="240" alt="User list"><br><sub><b>6.</b> Users, filtered by role</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/system-admin/07-user-detail.png" width="240" alt="User detail"><br><sub><b>7.</b> User detail with their role</sub></td>
    <td align="center"><img src="screenshots/system-admin/08-user-roles.png" width="240" alt="Changing a user's roles"><br><sub><b>8.</b> Changing roles: a summary shows the change before saving</sub></td>
    <td></td>
  </tr>
</table>
