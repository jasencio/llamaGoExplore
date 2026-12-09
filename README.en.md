# llamaGoExplore

**English** | [Español](README.md)

An ecotourism visit-planning application for discovering places and routes, scheduling visits, and connecting visitors with professional tourist guides.

<p align="center">
  <img src="docs/media/demo-turista.gif" width="300" alt="A tourist browses the operators, picks the Quilotoa crater loop and books a visit for Saturday">
</p>

<p align="center">
  <img src="docs/media/turista-explorar.jpg" width="180" alt="Tourist: places to visit">
  <img src="docs/media/turista-ruta.jpg" width="180" alt="Tourist: Quilotoa crater loop route details">
  <img src="docs/media/operadora-inicio.jpg" width="180" alt="Operator: bookings waiting for confirmation">
  <img src="docs/media/guia-inicio.jpg" width="180" alt="Guide: their next visit">
</p>

From left to right: two tourist screens, the operator's home and the guide's home, with the Ecuadorian demo data. The app's interface is in Spanish.

## Architecture

- `app/`: Expo and React Native client. Expo Router provides file-based navigation; Redux Toolkit manages application state; Axios communicates with the API.
- `api/`: Spring Boot REST API. Controllers expose HTTP endpoints, services implement business workflows, and Spring Data MongoDB persists application records.
- `docker/compose.yaml`: Local MongoDB, Redis, Mailpit, and S3-compatible storage (RustFS) for API development and testing.
- `.env.example`: Safe local configuration template. Copy it to `.env`; keep `.env` out of Git.

```mermaid
flowchart LR
    Visitor[Visitor / tourist] --> App[Expo mobile app]
    App --> API[Spring Boot API]
    API --> Mongo[(MongoDB)]
    API --> Redis[(Redis)]
    API --> Mailpit[Mailpit SMTP]
    API --> S3[S3 for uploaded images<br/>AWS in prod, RustFS locally]
    App -. loads images by public URL .-> S3
```

See [docs/FLOWS.en.md](docs/FLOWS.en.md) for screenshots of the app's flows for each role.

Redis is used for token blacklist operations. Mailpit catches email sent during local testing; inspect its inbox at `http://localhost:8025`.

Uploaded images (organization and route photos) are stored in S3 and saved with a public URL that the app loads directly. In production the API talks to AWS S3. With the `test` profile it talks to a local RustFS container through the optional `aws.endpoint` setting (`TEST_AWS_ENDPOINT`), which switches the S3 client to that endpoint with path-style URLs. When `aws.endpoint` is not set, the client uses AWS as before.

## Visit Scheduling Workflow

1. A visitor browses active organizations and their active routes, without signing in.
2. The visitor signs in as a tourist and selects a route, a date, a free time slot, and the group size. Only tourists can book; staff accounts do not see booking or "Mis visitas".
3. The API creates an appointment with `PENDING` status for the signed-in tourist.
4. An organization administrator assigns a professional guide, which confirms the appointment, or rejects it. They can later change the guide or cancel the visit.
5. The guide sees the visit among their assignments; the tourist follows its status in "Mis visitas" and can cancel it.

The API context path is `/api`. Main workflow endpoints include:

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/login` | Sign in and receive an access token and a refresh token |
| `POST` | `/api/auth/refresh` | Exchange a refresh token for new tokens |
| `POST` | `/api/user/session/logout` | Sign out and revoke the refresh token |
| `GET` | `/api/explorer/organizations` | Browse active organizations |
| `GET` | `/api/explorer/organizations/{organizationId}/routes` | Browse active routes at an organization |
| `POST` | `/api/explorer/appointments` | Schedule a visit |
| `GET` | `/api/explorer/appointments` | List the signed-in tourist's appointments |
| `DELETE` | `/api/explorer/appointments/{appointmentId}/cancel` | Cancel a tourist's appointment |
| `GET` | `/api/admin-company/appointments` | List the organization's appointments |
| `PATCH` | `/api/admin-company/appointments/{appointmentId}/assign-guide/{guideId}` | Assign or change the guide, confirming the appointment |
| `PATCH` | `/api/admin-company/appointments/{appointmentId}/cancel` | Reject or cancel an appointment from the organization |
| `POST` | `/api/admin/appointments/{appointmentId}/assignGuide` | Assign a guide to an appointment (older endpoint; the app uses `assign-guide`) |
| `GET` | `/api/tourist-guide/appointments` | List the signed-in guide's assigned appointments |

See the OpenAPI UI at `http://localhost:8080/api/swagger-ui/index.html` and the API specification at `http://localhost:8080/api/v3/api-docs`. The service status and release page is `http://localhost:8080/api/`.

## Sessions

Signing in returns a short-lived access token (`token`, 30 minutes) and a refresh token (`refreshToken`, 30 days). Requests send the access token as `Authorization: Bearer <token>`. When it expires the API answers `401`, and the app calls `POST /api/auth/refresh` with `{"refreshToken": "..."}` to get a new pair and retry the request, so users keep browsing without signing in again.

- Each refresh replaces the refresh token and restarts its 30 days, so a session only ends after 30 days without using the app. The app then shows the login with "Tu sesión expiró".
- Refresh tokens are stored hashed in the `refresh_tokens` collection, which a TTL index (migration `V005`) cleans up after they expire. Reusing a refresh token that was already replaced revokes every token of that sign-in, since it may have been stolen.
- Signing out revokes the refresh token; changing the password or deleting the account revokes all of the user's refresh tokens.
- The app keeps the refresh token in the device's secure storage (`expo-secure-store`), not in the persisted Redux state.
- Durations come from `security.jwt.access-expiration-minutes` and `security.jwt.refresh-expiration-days`. Override them in the test profile with `TEST_JWT_ACCESS_MINUTES` and `TEST_JWT_REFRESH_DAYS`, for example `TEST_JWT_ACCESS_MINUTES=1` to try token renewal without waiting.

## Roles and Access

Each management area of the API belongs to one role, enforced in `SecurityConfiguration` from the roles in the access token. The app shows each role only its own options, and the API rejects the rest.

| Paths | Access | Used for |
|---|---|---|
| `/auth/**`, `/user/session/logout` | Public | Sign in, sign up, token refresh, password recovery, sign out |
| `GET /explorer/organizations/**`, `GET /explorer/routes/**` | Public | Guests browsing places and routes |
| `/explorer/appointments/**` | `TOURIST` | Booking and following visits |
| Other `/explorer/**`, `/user/**` | Any signed-in user | Profile and profile photo |
| `/config/**`, `/role/**` | `ADMIN_SYSTEM` | Managing users and organizations |
| `/admin-company/**`, `/admin/**` | `ADMIN_COMPANY` | Managing their own organization: profile, routes, guides and appointments |
| `/tourist-guide/**` | `TOURIST_GUIDE` | The guide's assigned appointments |
| Anything else | Public | Status page and API docs |

Requests without a valid access token to a protected path get `401` (`"Inicia sesión para continuar"`), which tells the app to refresh its token or ask the user to sign in. Requests with a role that does not own the path get `403` (`"No tienes permiso para esta acción"`).

System administrators do not use the organization tools: those endpoints work on the user's own organization, and system administrators have none.

Each user has one role. The only combination allowed is organization administrator plus guide, for people who run a small operator and also lead its visits; `PUT /config/user/{id}` rejects any other combination with `400`. Organization administrators and guides must belong to an organization. New accounts created from sign-up are tourists.

In the app, tourists and guests open on "Explorar" and tourists have a "Mis visitas" tab. Staff accounts (guides and administrators) open on an "Inicio" tab with what needs them instead: bookings to confirm for organization administrators, the next visit for guides, and user and organization counts for system administrators.

## Run Locally

From the repository root, create a local environment file and start the dependencies:

```bash
cp .env.example .env
docker compose -f docker/compose.yaml --env-file .env up -d
docker compose -f docker/compose.yaml --env-file .env ps
```

This starts:

| Service | Address | Notes |
|---|---|---|
| MongoDB | `localhost:27017` | |
| Redis | `localhost:6379` | |
| Mailpit | SMTP `localhost:1025`, inbox `http://localhost:8025` | |
| RustFS (S3 API) | `http://<host>:9000` | Listens on all interfaces so a phone on the LAN can load images |
| RustFS console | `http://localhost:9001` | Sign in with `test-access-key` / `test-secret-key` to browse uploaded images |

The one-shot `s3-init` service creates the `test-bucket` bucket and makes its objects publicly readable, so the app can show images without signed URLs. The S3 credentials and bucket default to the values the `test` profile expects; if you change `S3_ACCESS_KEY`, `S3_SECRET_KEY`, or `S3_BUCKET`, change `TEST_AWS_ACCESS_KEY`, `TEST_AWS_SECRET_KEY`, and `TEST_AWS_BUCKET_NAME` to match.

MongoDB, Redis, and RustFS use named volumes, so their data survives normal stops and restarts. Stop the services without deleting data with:

```bash
docker compose -f docker/compose.yaml --env-file .env down
```

Do not add `-v` unless you intend to delete the MongoDB, Redis, and S3 volumes.

Start the API in a separate terminal:

```bash
cd api
source "$HOME/.sdkman/bin/sdkman-init.sh"
export JAVA_HOME="$HOME/.sdkman/candidates/java/current"
set -a
source ../.env
set +a
SPRING_PROFILES_ACTIVE=test SEED_WORKFLOW_DATA=true sh ./mvnw spring-boot:run
```

The test profile connects to MongoDB at `localhost:27017` (database `llamagoexplore_test`), Redis at `localhost:6379`, Mailpit SMTP at `localhost:1025`, and S3 at `http://localhost:9000`. `SEED_WORKFLOW_DATA=true` enables the optional demo-data migrations, including demo images. The seed accounts and records are for local testing only.

Start the Expo app in another terminal. The app requires Node.js 22 (see `app/.nvmrc`):

```bash
cd app
nvm use
npm ci
EXPO_PUBLIC_API_URL=http://localhost:8080/api npx expo start
```

For an Android emulator, the API host is usually `10.0.2.2` instead of `localhost`. For a physical device, use the development computer's LAN IP address.

### Images on a phone or emulator

The S3 endpoint is also used to build each image's public URL, and that URL is stored in MongoDB. With the default `http://localhost:9000`, the stored URLs only work on the development computer. To see images on a device, set the endpoint in `.env` before the images are uploaded:

```bash
# Physical device on the same Wi-Fi: the computer's LAN IP
TEST_AWS_ENDPOINT=http://192.168.1.10:9000
# Android emulator
TEST_AWS_ENDPOINT=http://10.0.2.2:9000
```

Images uploaded with a different endpoint keep their old URL. To regenerate the demo images with a new endpoint, stop the API, delete the `V004` record from the `mongo_migrations` collection, and start the API again with `SEED_WORKFLOW_DATA=true`. If the device cannot load an image URL in its browser, check that the computer's firewall allows ports `8080` and `9000`.

The Android app uses the identifier `com.llamagoexplore.app`. The `app/android` directory is generated and not tracked; after changing native settings in `app/app.json`, regenerate it with `npx expo prebuild --clean --platform android`.

## Test the Scheduling API

With the API and Docker services running, sign in as the seeded tourist:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"turista@llamagoexplore.ec","password":"Turista123!"}'
```

Use the returned `token` as `Authorization: Bearer <token>` when creating an appointment. When it expires, get a new one with the returned `refreshToken`:

```bash
curl -X POST http://localhost:8080/api/auth/refresh \
  -H 'Content-Type: application/json' \
  -d '{"refreshToken":"<refreshToken>"}'
```

The demo route ID is `workflow-route-1`:

```bash
event_date=$(date -u -d '+14 days' '+%Y-%m-%dT00:00:00.000Z')
curl -X POST http://localhost:8080/api/explorer/appointments \
  -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' \
  -d "{\"routeId\":\"workflow-route-1\",\"eventDate\":\"$event_date\",\"eventTimeInit\":\"09:00\",\"eventTimeEnd\":\"12:00\",\"groupSize\":2}"
```

The seeded demo accounts are:

| Role | Name | Email | Password |
|---|---|---|---|
| System administrator | Andrés Villacís | `sistema@llamagoexplore.ec` | `Sistema123!` |
| Administrator of Llama Andina Expediciones | Paola Herrera | `operador@llamagoexplore.ec` | `Operador123!` |
| Guide at Llama Andina Expediciones | Diego Chiluisa | `guia@llamagoexplore.ec` | `Guia123!` |
| Administrator and guide of Kawsay Quilotoa | Rosa Pilaguano | `quilotoa@llamagoexplore.ec` | `Operador123!` |
| Administrator and guide of Nube Verde Mindo | Jorge Andrade | `mindo@llamagoexplore.ec` | `Operador123!` |
| Tourist | María José Guamán | `turista@llamagoexplore.ec` | `Turista123!` |

The demo data has three Ecuadorian operators with six routes (Cotopaxi, Quilotoa and Mindo), in Spanish.

Run backend tests and the app checks with:

```bash
(cd api && sh ./mvnw test)
(cd app && npm run lint)
(cd app && npx jest --watchAll=false --runInBand)
```

## MongoDB Migrations

This backend uses MongoDB, so schema and seed changes are implemented as Java migrations rather than SQL scripts. Migrations implement `MongoMigration`, are discovered as Spring components, and run in version order when the application is ready. Successfully applied versions and timestamps are recorded in the `mongo_migrations` collection. A version is recorded only after its `apply()` method completes.

Current migrations:

- `V001SeedRolesMigration`: creates the application role records and a unique role-name index.
- `V002WorkflowIndexesMigration`: creates indexes for users, routes, and appointments.
- `V003WorkflowDemoMigration`: optionally seeds test accounts, an organization, a route, and appointments. It is enabled only with `SEED_WORKFLOW_DATA=true`.
- `V004WorkflowDemoImagesMigration`: optionally uploads the demo images in `api/src/main/resources/demo-images/` to S3 and sets them on the demo organization (`workflow-org-1`) and route (`workflow-route-1`). It is enabled only with `SEED_WORKFLOW_DATA=true` and needs the S3 service running; if the upload fails, the API does not finish starting and the migration is retried on the next start.
- `V005RefreshTokenIndexesMigration`: creates the indexes of the `refresh_tokens` collection, including the TTL index that deletes expired tokens.
- `V006RouteNumericFieldsMigration`: stores route distance and duration as plain numbers, without units.
- `V007SpanishDemoDataMigration`: optionally turns the demo data into Spanish with Ecuadorian places: it renames V003's operator, route and accounts (with new emails and passwords) and adds two more operators, six routes in all, and one administrator-and-guide account for each new operator. It is enabled only with `SEED_WORKFLOW_DATA=true`.
- `V008DemoPhotosMigration`: optionally uploads real photos of each place to S3 and sets them on the three operators and on routes 2 to 6. The photos come from Wikimedia Commons; their authors and licenses are in [`api/src/main/resources/demo-images/CREDITS.md`](api/src/main/resources/demo-images/CREDITS.md). It is enabled only with `SEED_WORKFLOW_DATA=true` and needs the S3 service running.

To add a migration:

1. Create a class under `api/src/main/java/ec/llamagoexplore/core/migrations/`.
2. Implement `MongoMigration` and register the class with `@Component`.
3. Use the next unique version, such as `V009`, and provide a description.
4. Make `apply()` safe to retry if the operation partially completes. Check for existing data before creating it, and avoid destructive changes to user data.
5. Start the API against a test database and verify the migration record and resulting data before using it elsewhere.

Do not edit a migration version that has already been applied to a shared database; add a new version for follow-up changes.

## License

llamaGoExplore is released under the MIT license with the Commons Clause. The official text is in Spanish in [LICENSE](LICENSE); [LICENSE.en](LICENSE.en) is an English translation, and the Spanish text prevails if they differ. In short:

- **You may** use, copy, modify and share the code free of charge, including within your own business.
- **You may not** sell it: you cannot charge for the software, or for a product or service whose value comes mainly from it, such as hosting it for others or paid support for it.
- For uses the license does not allow, such as reselling it or building it into a paid product, contact Javier Asencio (<asenciojav42@gmail.com>) for a commercial license.

The demo photos have their own licenses, listed in [`api/src/main/resources/demo-images/CREDITS.md`](api/src/main/resources/demo-images/CREDITS.md). This summary does not replace the license text.
