# llamaGoExplore

[English](README.en.md) | **Español**

**llamaGoExplore es una app móvil para reservar visitas de ecoturismo.** Une en un mismo lugar a los turistas que quieren conocer el Ecuador con las operadoras y los guías que los llevan, desde el Cotopaxi hasta el bosque nublado de Mindo.

<p align="center">
  <img src="docs/media/demo-turista.gif" width="300" alt="Una turista explora las operadoras, elige la vuelta al cráter del Quilotoa y reserva una visita para el sábado">
</p>

## Para quién es

**Para el turista.** Explora operadoras y rutas sin necesidad de crear una cuenta: ve la descripción, la distancia, la duración y la dificultad de cada caminata, y los horarios de atención. Cuando se decide, elige la fecha, un horario libre y el número de personas, y sigue el estado de su reserva en "Mis visitas".

**Para la operadora de turismo.** Recibe las reservas en la app y las confirma asignando a uno de sus guías, o las rechaza. Mantiene al día su perfil, sus fotos, sus horarios y sus rutas, y puede cambiar el guía o cancelar una visita cuando haga falta.

**Para el guía.** Abre la app y ve su próxima visita y todas las que tiene asignadas, con la ruta, la fecha y el tamaño del grupo.

**Para emprendimientos pequeños y comunitarios.** Una misma persona puede administrar la operadora y guiar las visitas, algo común en el turismo comunitario.

<p align="center">
  <img src="docs/media/turista-explorar.jpg" width="180" alt="Turista: lugares para visitar">
  <img src="docs/media/turista-ruta.jpg" width="180" alt="Turista: detalle de la ruta Vuelta al cráter del Quilotoa">
  <img src="docs/media/operadora-inicio.jpg" width="180" alt="Operadora: reservas que esperan confirmación">
  <img src="docs/media/guia-inicio.jpg" width="180" alt="Guía: su próxima visita">
</p>

## Pruébala

La versión de demostración trae tres operadoras ecuatorianas de ejemplo con seis rutas:

| Operadora | Lugar | Rutas |
|---|---|---|
| Llama Andina Expediciones | Parque Nacional Cotopaxi | Refugio José Rivas y glaciar del Cotopaxi; Laguna de Limpiopungo |
| Kawsay Quilotoa Turismo Comunitario | Zumbahua, Cotopaxi | Vuelta al cráter del Quilotoa; Descenso a la laguna del Quilotoa |
| Nube Verde Mindo | Mindo, Pichincha | Sendero de las cascadas; Observación de aves al amanecer |

Puedes entrar con cualquiera de las [cuentas de demostración](#cuentas-de-demostración) para ver la app desde el lado de cada persona. Las capturas de cada flujo están en [docs/FLOWS.md](docs/FLOWS.md).

---

Desde aquí, el documento es para el equipo técnico: cómo está construida la app y cómo ejecutarla.

## Arquitectura

- `app/`: cliente en Expo y React Native. Expo Router maneja la navegación basada en archivos; Redux Toolkit maneja el estado de la aplicación; Axios se comunica con la API.
- `api/`: API REST en Spring Boot. Los controladores exponen los endpoints HTTP, los servicios implementan los flujos de negocio y Spring Data MongoDB guarda los registros de la aplicación.
- `docker/compose.yaml`: MongoDB, Redis, Mailpit y almacenamiento compatible con S3 (RustFS) locales para desarrollar y probar la API.
- `.env.example`: plantilla segura de configuración local. Cópiala a `.env`; no subas `.env` a Git.

```mermaid
flowchart LR
    Visitor[Visitante / turista] --> App[App móvil Expo]
    App --> API[API Spring Boot]
    API --> Mongo[(MongoDB)]
    API --> Redis[(Redis)]
    API --> Mailpit[Mailpit SMTP]
    API --> S3[S3 para imágenes subidas<br/>AWS en producción, RustFS en local]
    App -. carga imágenes por URL pública .-> S3
```

Redis se usa para la lista negra de tokens. Mailpit atrapa los correos enviados durante las pruebas locales; revisa su bandeja en `http://localhost:8025`.

Las imágenes subidas (fotos de organizaciones y rutas) se guardan en S3 con una URL pública que la app carga directamente. En producción la API se conecta a AWS S3. Con el perfil `test` se conecta a un contenedor local de RustFS mediante el ajuste opcional `aws.endpoint` (`TEST_AWS_ENDPOINT`), que hace que el cliente S3 use ese endpoint con URLs de tipo path-style. Si `aws.endpoint` no está definido, el cliente usa AWS como antes.

## Flujo de agendamiento de visitas

1. Un visitante explora las organizaciones activas y sus rutas activas, sin iniciar sesión.
2. El visitante inicia sesión como turista y elige una ruta, una fecha, un horario libre y el tamaño del grupo. Solo los turistas pueden reservar; las cuentas del personal no ven la reserva ni "Mis visitas".
3. La API crea una cita con estado `PENDING` para el turista que inició sesión.
4. Un administrador de organización asigna un guía profesional, lo que confirma la cita, o la rechaza. Más adelante puede cambiar el guía o cancelar la visita.
5. El guía ve la visita entre sus asignaciones; el turista sigue su estado en "Mis visitas" y puede cancelarla.

El context path de la API es `/api`. Los principales endpoints del flujo son:

| Método | Ruta | Uso |
|---|---|---|
| `POST` | `/api/auth/login` | Iniciar sesión y recibir un token de acceso y un refresh token |
| `POST` | `/api/auth/refresh` | Cambiar un refresh token por tokens nuevos |
| `POST` | `/api/user/session/logout` | Cerrar sesión y revocar el refresh token |
| `GET` | `/api/explorer/organizations` | Explorar las organizaciones activas |
| `GET` | `/api/explorer/organizations/{organizationId}/routes` | Explorar las rutas activas de una organización |
| `POST` | `/api/explorer/appointments` | Agendar una visita |
| `GET` | `/api/explorer/appointments` | Listar las citas del turista que inició sesión |
| `DELETE` | `/api/explorer/appointments/{appointmentId}/cancel` | Cancelar una cita del turista |
| `GET` | `/api/admin-company/appointments` | Listar las citas de la organización |
| `PATCH` | `/api/admin-company/appointments/{appointmentId}/assign-guide/{guideId}` | Asignar o cambiar el guía, confirmando la cita |
| `PATCH` | `/api/admin-company/appointments/{appointmentId}/cancel` | Rechazar o cancelar una cita desde la organización |
| `POST` | `/api/admin/appointments/{appointmentId}/assignGuide` | Asignar un guía a una cita (endpoint antiguo; la app usa `assign-guide`) |
| `GET` | `/api/tourist-guide/appointments` | Listar las citas asignadas al guía que inició sesión |

La interfaz de OpenAPI está en `http://localhost:8080/api/swagger-ui/index.html` y la especificación de la API en `http://localhost:8080/api/v3/api-docs`. La página de estado y versión del servicio es `http://localhost:8080/api/`.

## Sesiones

Al iniciar sesión se recibe un token de acceso de corta duración (`token`, 30 minutos) y un refresh token (`refreshToken`, 30 días). Las peticiones envían el token de acceso como `Authorization: Bearer <token>`. Cuando caduca, la API responde `401` y la app llama a `POST /api/auth/refresh` con `{"refreshToken": "..."}` para obtener un par nuevo y repetir la petición, así los usuarios siguen navegando sin volver a iniciar sesión.

- Cada renovación reemplaza el refresh token y reinicia sus 30 días, así que una sesión solo termina después de 30 días sin usar la app. Entonces la app muestra el login con "Tu sesión expiró".
- Los refresh tokens se guardan hasheados en la colección `refresh_tokens`, que un índice TTL (migración `V005`) limpia cuando caducan. Reutilizar un refresh token que ya fue reemplazado revoca todos los tokens de ese inicio de sesión, porque podría haber sido robado.
- Cerrar sesión revoca el refresh token; cambiar la contraseña o eliminar la cuenta revoca todos los refresh tokens del usuario.
- La app guarda el refresh token en el almacenamiento seguro del dispositivo (`expo-secure-store`), no en el estado persistido de Redux.
- Las duraciones vienen de `security.jwt.access-expiration-minutes` y `security.jwt.refresh-expiration-days`. En el perfil test se pueden cambiar con `TEST_JWT_ACCESS_MINUTES` y `TEST_JWT_REFRESH_DAYS`, por ejemplo `TEST_JWT_ACCESS_MINUTES=1` para probar la renovación de tokens sin esperar.

## Roles y acceso

Cada área de gestión de la API pertenece a un rol, y `SecurityConfiguration` lo aplica según los roles del token de acceso. La app muestra a cada rol solo sus propias opciones, y la API rechaza el resto.

| Rutas | Acceso | Uso |
|---|---|---|
| `/auth/**`, `/user/session/logout` | Público | Iniciar sesión, registrarse, renovar tokens, recuperar la contraseña, cerrar sesión |
| `GET /explorer/organizations/**`, `GET /explorer/routes/**` | Público | Invitados explorando lugares y rutas |
| `/explorer/appointments/**` | `TOURIST` | Reservar y seguir visitas |
| Otras `/explorer/**`, `/user/**` | Cualquier usuario con sesión | Perfil y foto de perfil |
| `/config/**`, `/role/**` | `ADMIN_SYSTEM` | Gestionar usuarios y organizaciones |
| `/admin-company/**`, `/admin/**` | `ADMIN_COMPANY` | Gestionar su propia organización: perfil, rutas, guías y citas |
| `/tourist-guide/**` | `TOURIST_GUIDE` | Las citas asignadas al guía |
| Todo lo demás | Público | Página de estado y documentación de la API |

Las peticiones a una ruta protegida sin un token de acceso válido reciben `401` (`"Inicia sesión para continuar"`), lo que le indica a la app que renueve su token o pida al usuario iniciar sesión. Las peticiones con un rol al que no le pertenece la ruta reciben `403` (`"No tienes permiso para esta acción"`).

Los administradores del sistema no usan las herramientas de organización: esos endpoints trabajan sobre la organización del propio usuario, y los administradores del sistema no tienen ninguna.

Cada usuario tiene un rol. La única combinación permitida es administrador de organización más guía, para quienes manejan un operador pequeño y además dirigen sus visitas; `PUT /config/user/{id}` rechaza cualquier otra combinación con `400`. Los administradores de organización y los guías deben pertenecer a una organización. Las cuentas nuevas creadas desde el registro son turistas.

En la app, los turistas y los invitados abren en "Explorar" y los turistas tienen la pestaña "Mis visitas". Las cuentas del personal (guías y administradores) abren en cambio en la pestaña "Inicio", con lo que necesita su atención: reservas por confirmar para los administradores de organización, la próxima visita para los guías, y el número de usuarios y organizaciones para los administradores del sistema.

## Ejecutar en local

Desde la raíz del repositorio, crea un archivo de entorno local e inicia las dependencias:

```bash
cp .env.example .env
docker compose -f docker/compose.yaml --env-file .env up -d
docker compose -f docker/compose.yaml --env-file .env ps
```

Esto inicia:

| Servicio | Dirección | Notas |
|---|---|---|
| MongoDB | `localhost:27017` | |
| Redis | `localhost:6379` | |
| Mailpit | SMTP `localhost:1025`, bandeja `http://localhost:8025` | |
| RustFS (API S3) | `http://<host>:9000` | Escucha en todas las interfaces para que un teléfono en la red local pueda cargar imágenes |
| Consola de RustFS | `http://localhost:9001` | Entra con `test-access-key` / `test-secret-key` para ver las imágenes subidas |

El servicio `s3-init`, que se ejecuta una sola vez, crea el bucket `test-bucket` y hace que sus objetos se puedan leer públicamente, para que la app muestre las imágenes sin URLs firmadas. Las credenciales y el bucket de S3 tienen por defecto los valores que espera el perfil `test`; si cambias `S3_ACCESS_KEY`, `S3_SECRET_KEY` o `S3_BUCKET`, cambia `TEST_AWS_ACCESS_KEY`, `TEST_AWS_SECRET_KEY` y `TEST_AWS_BUCKET_NAME` para que coincidan.

MongoDB, Redis y RustFS usan volúmenes con nombre, así que sus datos se conservan al detener y reiniciar normalmente. Detén los servicios sin borrar los datos con:

```bash
docker compose -f docker/compose.yaml --env-file .env down
```

No agregues `-v` salvo que quieras borrar los volúmenes de MongoDB, Redis y S3.

Inicia la API en otra terminal:

```bash
cd api
source "$HOME/.sdkman/bin/sdkman-init.sh"
export JAVA_HOME="$HOME/.sdkman/candidates/java/current"
set -a
source ../.env
set +a
SPRING_PROFILES_ACTIVE=test SEED_WORKFLOW_DATA=true sh ./mvnw spring-boot:run
```

El perfil test se conecta a MongoDB en `localhost:27017` (base de datos `llamagoexplore_test`), a Redis en `localhost:6379`, a Mailpit SMTP en `localhost:1025` y a S3 en `http://localhost:9000`. `SEED_WORKFLOW_DATA=true` activa las migraciones opcionales de datos de demostración, incluidas las imágenes de demostración. Las cuentas y registros de demostración son solo para pruebas locales.

Inicia la app de Expo en otra terminal. La app necesita Node.js 22 (ver `app/.nvmrc`):

```bash
cd app
nvm use
npm ci
EXPO_PUBLIC_API_URL=http://localhost:8080/api npx expo start
```

En un emulador de Android, el host de la API suele ser `10.0.2.2` en lugar de `localhost`. En un dispositivo físico, usa la IP de red local de la computadora de desarrollo.

### Imágenes en un teléfono o emulador

El endpoint de S3 también se usa para armar la URL pública de cada imagen, y esa URL se guarda en MongoDB. Con el valor por defecto `http://localhost:9000`, las URLs guardadas solo funcionan en la computadora de desarrollo. Para ver las imágenes en un dispositivo, define el endpoint en `.env` antes de subir las imágenes:

```bash
# Dispositivo físico en la misma Wi-Fi: la IP de red local de la computadora
TEST_AWS_ENDPOINT=http://192.168.1.10:9000
# Emulador de Android
TEST_AWS_ENDPOINT=http://10.0.2.2:9000
```

Las imágenes subidas con otro endpoint mantienen su URL anterior. Para volver a generar las imágenes de demostración con un endpoint nuevo, detén la API, borra el registro `V004` de la colección `mongo_migrations` e inicia la API de nuevo con `SEED_WORKFLOW_DATA=true`. Si el dispositivo no puede abrir la URL de una imagen en su navegador, revisa que el firewall de la computadora permita los puertos `8080` y `9000`.

La app de Android usa el identificador `com.llamagoexplore.app`. La carpeta `app/android` se genera y no está en Git; después de cambiar ajustes nativos en `app/app.json`, vuelve a generarla con `npx expo prebuild --clean --platform android`.

## Probar la API de agendamiento

Con la API y los servicios de Docker en ejecución, inicia sesión como el turista de demostración:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"turista@llamagoexplore.ec","password":"Turista123!"}'
```

Usa el `token` que recibes como `Authorization: Bearer <token>` al crear una cita. Cuando caduque, obtén uno nuevo con el `refreshToken` que recibiste:

```bash
curl -X POST http://localhost:8080/api/auth/refresh \
  -H 'Content-Type: application/json' \
  -d '{"refreshToken":"<refreshToken>"}'
```

El ID de la ruta de demostración es `workflow-route-1`:

```bash
event_date=$(date -u -d '+14 days' '+%Y-%m-%dT00:00:00.000Z')
curl -X POST http://localhost:8080/api/explorer/appointments \
  -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' \
  -d "{\"routeId\":\"workflow-route-1\",\"eventDate\":\"$event_date\",\"eventTimeInit\":\"09:00\",\"eventTimeEnd\":\"12:00\",\"groupSize\":2}"
```

### Cuentas de demostración

| Rol | Nombre | Correo | Contraseña |
|---|---|---|---|
| Administrador del sistema | Andrés Villacís | `sistema@llamagoexplore.ec` | `Sistema123!` |
| Administradora de Llama Andina Expediciones | Paola Herrera | `operador@llamagoexplore.ec` | `Operador123!` |
| Guía de Llama Andina Expediciones | Diego Chiluisa | `guia@llamagoexplore.ec` | `Guia123!` |
| Administradora y guía de Kawsay Quilotoa | Rosa Pilaguano | `quilotoa@llamagoexplore.ec` | `Operador123!` |
| Administrador y guía de Nube Verde Mindo | Jorge Andrade | `mindo@llamagoexplore.ec` | `Operador123!` |
| Turista | María José Guamán | `turista@llamagoexplore.ec` | `Turista123!` |

Estas cuentas son solo para pruebas locales y demostraciones.

Ejecuta las pruebas del backend y las revisiones de la app con:

```bash
(cd api && sh ./mvnw test)
(cd app && npm run lint)
(cd app && npx jest --watchAll=false --runInBand)
```

## Migraciones de MongoDB

Este backend usa MongoDB, así que los cambios de esquema y de datos iniciales se implementan como migraciones en Java y no como scripts SQL. Las migraciones implementan `MongoMigration`, se descubren como componentes de Spring y se ejecutan en orden de versión cuando la aplicación está lista. Las versiones aplicadas con éxito y su fecha se registran en la colección `mongo_migrations`. Una versión se registra solo después de que su método `apply()` termina.

Migraciones actuales:

- `V001SeedRolesMigration`: crea los registros de roles de la aplicación y un índice único por nombre de rol.
- `V002WorkflowIndexesMigration`: crea índices para usuarios, rutas y citas.
- `V003WorkflowDemoMigration`: opcionalmente crea cuentas de prueba, una organización, una ruta y citas. Solo se activa con `SEED_WORKFLOW_DATA=true`.
- `V004WorkflowDemoImagesMigration`: opcionalmente sube a S3 las imágenes de demostración de `api/src/main/resources/demo-images/` y las asigna a la organización (`workflow-org-1`) y la ruta (`workflow-route-1`) de demostración. Solo se activa con `SEED_WORKFLOW_DATA=true` y necesita el servicio S3 en ejecución; si la subida falla, la API no termina de iniciar y la migración se reintenta en el siguiente inicio.
- `V005RefreshTokenIndexesMigration`: crea los índices de la colección `refresh_tokens`, incluido el índice TTL que borra los tokens caducados.
- `V006RouteNumericFieldsMigration`: guarda la distancia y la duración de las rutas como números, sin unidades.
- `V007SpanishDemoDataMigration`: opcionalmente pasa los datos de demostración a español con lugares de Ecuador: renombra la operadora, la ruta y las cuentas de V003 (con correos y contraseñas nuevos) y agrega dos operadoras más, seis rutas en total y una cuenta de administrador y guía por cada operadora nueva. Solo se activa con `SEED_WORKFLOW_DATA=true`.
- `V008DemoPhotosMigration`: opcionalmente sube a S3 fotos reales de cada lugar y las asigna a las tres operadoras y a las rutas 2 a 6. Las fotos vienen de Wikimedia Commons; sus autores y licencias están en [`api/src/main/resources/demo-images/CREDITS.md`](api/src/main/resources/demo-images/CREDITS.md). Solo se activa con `SEED_WORKFLOW_DATA=true` y necesita el servicio S3 en ejecución.

Para agregar una migración:

1. Crea una clase en `api/src/main/java/ec/llamagoexplore/core/migrations/`.
2. Implementa `MongoMigration` y registra la clase con `@Component`.
3. Usa la siguiente versión única, por ejemplo `V009`, y escribe una descripción.
4. Haz que `apply()` se pueda reintentar sin problemas si la operación queda a medias. Revisa si los datos ya existen antes de crearlos y evita cambios destructivos en los datos de los usuarios.
5. Inicia la API contra una base de datos de prueba y verifica el registro de la migración y los datos resultantes antes de usarla en otro lugar.

No edites una versión de migración que ya se aplicó en una base de datos compartida; agrega una versión nueva para los cambios posteriores.

## Licencia

llamaGoExplore se distribuye bajo la licencia [MIT con la Commons Clause](LICENSE). En resumen:

- **Puedes** usar, copiar, modificar y compartir el código gratis, también dentro de tu propio negocio.
- **No puedes** venderlo: no puedes cobrar por el software ni por un producto o servicio cuyo valor venga sobre todo de él, como alojarlo para otros o dar soporte pagado sobre él.
- Para usos que no permite la licencia, como revenderlo o integrarlo en un producto pagado, escribe a Javier Asencio (<asenciojav42@gmail.com>) para acordar una licencia comercial.

Las fotos de demostración tienen sus propias licencias, indicadas en [`api/src/main/resources/demo-images/CREDITS.md`](api/src/main/resources/demo-images/CREDITS.md). Este resumen no reemplaza al texto de la licencia: el texto oficial está en español en [LICENSE](LICENSE), y hay una traducción al inglés en [LICENSE.en](LICENSE.en). Si difieren, prevalece el texto en español.
