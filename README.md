# llamaGoExplore

An ecotourism visit-planning application for discovering places and routes, scheduling visits, and connecting visitors with professional tourist guides.

## Architecture

- `app/`: Expo and React Native client. Expo Router provides file-based navigation; Redux Toolkit manages application state; Axios communicates with the API.
- `api/`: Spring Boot REST API. Controllers expose HTTP endpoints, services implement business workflows, and Spring Data MongoDB persists application records.
- `docker/compose.yaml`: Local MongoDB, Redis, and Mailpit services for API development and testing.
- `.env.example`: Safe local configuration template. Copy it to `.env`; keep `.env` out of Git.

```mermaid
flowchart LR
    Visitor[Visitor / tourist] --> App[Expo mobile app]
    App --> API[Spring Boot API]
    API --> Mongo[(MongoDB)]
    API --> Redis[(Redis)]
    API --> Mailpit[Mailpit SMTP]
    API --> S3[AWS S3 for uploaded images]
```

Redis is used for token blacklist operations. Mailpit catches email sent during local testing; inspect its inbox at `http://localhost:8025`. The test profile uses placeholder AWS settings. Image-upload workflows that contact S3 need valid credentials.

## Visit Scheduling Workflow

1. A visitor browses active organizations and their active routes.
2. The visitor signs in, selects a route, date, start and end times, and group size.
3. The API creates an appointment with `PENDING` status for the signed-in tourist.
4. An organization administrator assigns a professional guide.
5. The visitor and organization can review the appointment; the visitor can cancel it.

The API context path is `/api`. Main workflow endpoints include:

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/login` | Sign in and receive a token |
| `GET` | `/api/explorer/organizations` | Browse active organizations |
| `GET` | `/api/explorer/organizations/{organizationId}/routes` | Browse active routes at an organization |
| `POST` | `/api/explorer/appointments` | Schedule a visit |
| `GET` | `/api/explorer/appointments` | List the signed-in tourist's appointments |
| `DELETE` | `/api/explorer/appointments/{appointmentId}/cancel` | Cancel a tourist's appointment |
| `POST` | `/api/admin/appointments/{appointmentId}/assignGuide` | Assign a guide to an appointment |

See the OpenAPI UI at `http://localhost:8080/api/swagger-ui/index.html` and the API specification at `http://localhost:8080/api/v3/api-docs`. The service status and release page is `http://localhost:8080/api/`.

## Run Locally

From the repository root, create a local environment file and start the dependencies:

```bash
cp .env.example .env
docker compose -f docker/compose.yaml --env-file .env up -d
docker compose -f docker/compose.yaml --env-file .env ps
```

MongoDB and Redis use named volumes, so their data survives normal stops and restarts. Stop the services without deleting data with:

```bash
docker compose -f docker/compose.yaml --env-file .env down
```

Do not add `-v` unless you intend to delete the MongoDB and Redis volumes.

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

The test profile connects to MongoDB at `localhost:27017`, Redis at `localhost:6379`, and Mailpit SMTP at `localhost:1025`. `SEED_WORKFLOW_DATA=true` enables the optional demo-data migration. The seed accounts and records are for local testing only.

Start the Expo app in another terminal:

```bash
cd app
npm ci
EXPO_PUBLIC_API_URL=http://localhost:8080/api npx expo start
```

For an Android emulator, the API host is usually `10.0.2.2` instead of `localhost`. For a physical device, use the development computer's LAN IP address.

## Test the Scheduling API

With the API and Docker services running, sign in as the seeded tourist:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"workflow.tourist@example.com","password":"Tourist123!"}'
```

Use the returned token as `Authorization: Bearer <token>` when creating an appointment. The demo route ID is `workflow-route-1`:

```bash
event_date=$(date -u -d '+14 days' '+%Y-%m-%dT00:00:00.000Z')
curl -X POST http://localhost:8080/api/explorer/appointments \
  -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' \
  -d "{\"routeId\":\"workflow-route-1\",\"eventDate\":\"$event_date\",\"eventTimeInit\":\"09:00\",\"eventTimeEnd\":\"12:00\",\"groupSize\":2}"
```

The seeded demo accounts are:

| Role | Email | Password |
|---|---|---|
| System administrator | `workflow.system.admin@example.com` | `SystemAdmin123!` |
| Organization administrator | `workflow.admin@example.com` | `Admin123!` |
| Professional guide | `workflow.guide@example.com` | `Guide123!` |
| Tourist | `workflow.tourist@example.com` | `Tourist123!` |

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

To add a migration:

1. Create a class under `api/src/main/java/ec/llamagoexplore/core/migrations/`.
2. Implement `MongoMigration` and register the class with `@Component`.
3. Use the next unique version, such as `V004`, and provide a description.
4. Make `apply()` safe to retry if the operation partially completes. Check for existing data before creating it, and avoid destructive changes to user data.
5. Start the API against a test database and verify the migration record and resulting data before using it elsewhere.

Do not edit a migration version that has already been applied to a shared database; add a new version for follow-up changes.
