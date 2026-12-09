# Flujos de la app

**Español** | [English](FLOWS.en.md)

Las pantallas principales de llamaGoExplore, una sección por rol. Las capturas se tomaron en un emulador de Android con la app en Expo Go, conectada a la API local con los datos de demostración de Ecuador (`SEED_WORKFLOW_DATA=true`). Para ejecutarla, consulta el [README](../README.md).

| Rol | Entra con | Qué hace |
|---|---|---|
| [Invitado](#invitado) | — | Explora lugares y rutas, inicia sesión o crea una cuenta |
| [Turista](#turista) | `turista@llamagoexplore.ec` | Reserva visitas y sigue su estado |
| [Operadora](#operadora) | `operador@llamagoexplore.ec` | Confirma reservas asignando un guía; gestiona rutas, guías y el perfil de la organización |
| [Guía](#guía) | `guia@llamagoexplore.ec` | Ve su próxima visita y todas las que tiene asignadas |
| [Administrador del sistema](#administrador-del-sistema) | `sistema@llamagoexplore.ec` | Gestiona organizaciones y usuarios |

Las contraseñas están en el [README](../README.md#cuentas-de-demostración).

## Invitado

Cualquiera puede explorar lugares y rutas sin cuenta. Para reservar, la app le pide iniciar sesión o registrarse.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/invitado-ruta.jpg" width="240" alt="Detalle de la ruta Laguna de Limpiopungo para un invitado"><br><sub><b>1.</b> Ruta: detalles, punto de encuentro y un aviso para iniciar sesión y agendar</sub></td>
    <td align="center" width="33%"><img src="screenshots/invitado-registro.jpg" width="240" alt="Pantalla para crear una cuenta"><br><sub><b>2.</b> Crear cuenta (las cuentas nuevas son de turista)</sub></td>
    <td width="33%"></td>
  </tr>
</table>

## Turista

La turista elige una ruta, un día, un horario libre y el número de personas. La reserva queda pendiente hasta que la operadora le asigna un guía. El [GIF del README](../README.md) muestra este recorrido completo.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/turista-reserva.jpg" width="240" alt="Formulario para agendar una visita"><br><sub><b>1.</b> Agendar: día, horarios libres y tamaño del grupo</sub></td>
    <td align="center" width="33%"><img src="screenshots/turista-mis-visitas.jpg" width="240" alt="Pestaña Mis visitas"><br><sub><b>2.</b> "Mis visitas": la próxima primero, luego las siguientes y el historial</sub></td>
    <td align="center" width="33%"><img src="screenshots/turista-visita-confirmada.jpg" width="240" alt="Detalle de una visita confirmada"><br><sub><b>3.</b> Una visita confirmada, con su guía y los siguientes pasos</sub></td>
  </tr>
</table>

## Operadora

Las cuentas del personal abren en "Inicio", con lo que necesita su atención, y no pueden reservar. Al asignar un guía, la reserva queda confirmada; la operadora también puede rechazarla, cambiar el guía o cancelar una visita confirmada.

<table>
  <tr>
    <td align="center" width="33%"><img src="media/operadora-inicio.jpg" width="240" alt="Inicio de la operadora"><br><sub><b>1.</b> Inicio: reservas que esperan confirmación</sub></td>
    <td align="center" width="33%"><img src="screenshots/operadora-agendamientos.jpg" width="240" alt="Lista de agendamientos"><br><sub><b>2.</b> Agendamientos: por confirmar, confirmadas e historial</sub></td>
    <td align="center" width="33%"><img src="screenshots/operadora-reserva-pendiente.jpg" width="240" alt="Reserva pendiente"><br><sub><b>3.</b> Una reserva pendiente: rechazarla o asignar un guía</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/operadora-asignar-guia.jpg" width="240" alt="Elegir un guía"><br><sub><b>4.</b> Elegir el guía; esto confirma la reserva</sub></td>
    <td align="center"><img src="screenshots/operadora-reserva-confirmada.jpg" width="240" alt="Reserva confirmada"><br><sub><b>5.</b> Confirmada: cambiar el guía o cancelar la visita</sub></td>
    <td align="center"><img src="screenshots/operadora-rutas.jpg" width="240" alt="Lista de rutas"><br><sub><b>6.</b> Rutas, filtradas por activas e inactivas</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/operadora-editar-ruta.jpg" width="240" alt="Formulario para editar una ruta"><br><sub><b>7.</b> Editar una ruta: foto, datos, duración y distancia</sub></td>
    <td align="center"><img src="screenshots/operadora-guias.jpg" width="240" alt="Lista de guías"><br><sub><b>8.</b> Guías, con sus próximas visitas</sub></td>
    <td></td>
  </tr>
</table>

## Guía

El guía abre la app en su próxima visita y ve todas las que tiene asignadas.

<table>
  <tr>
    <td align="center" width="33%"><img src="media/guia-inicio.jpg" width="240" alt="Inicio del guía"><br><sub><b>1.</b> Inicio: la próxima visita y cómo llegar</sub></td>
    <td align="center" width="33%"><img src="screenshots/guia-asignaciones.jpg" width="240" alt="Mis asignaciones"><br><sub><b>2.</b> "Mis asignaciones": próximas e historial</sub></td>
    <td width="33%"></td>
  </tr>
</table>

## Administrador del sistema

El administrador del sistema gestiona organizaciones y usuarios. Cada usuario tiene un rol; la única combinación permitida es administrador de organización más guía, y los dos necesitan una organización.

<table>
  <tr>
    <td align="center" width="33%"><img src="screenshots/sistema-organizaciones.jpg" width="240" alt="Lista de organizaciones"><br><sub><b>1.</b> Organizaciones, filtradas por estado</sub></td>
    <td align="center" width="33%"><img src="screenshots/sistema-usuarios.jpg" width="240" alt="Lista de usuarios"><br><sub><b>2.</b> Usuarios, con su rol</sub></td>
    <td align="center" width="33%"><img src="screenshots/sistema-usuario.jpg" width="240" alt="Detalle de un usuario con dos roles"><br><sub><b>3.</b> Un usuario con la combinación permitida: administradora y guía</sub></td>
  </tr>
</table>
