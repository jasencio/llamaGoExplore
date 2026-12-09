# llamaGoExplore App

Expo and React Native client for llamaGoExplore. Visitors browse organizations and routes and book visits; organization administrators manage routes, guides, and appointments; guides see their assignments; system administrators manage organizations and users.

See the [root README](../README.en.md) for the architecture, the local Docker services, and how to run the API, and [docs/FLOWS.en.md](../docs/FLOWS.en.md) for screenshots of each role's flows.

## Requirements

- Node.js 22 (`nvm use` reads `.nvmrc`)
- The API running locally (see the root README)

## Configuration

The app reads its settings from `app/.env`:

```bash
# API base URL, including the /api context path
EXPO_PUBLIC_API_URL=http://localhost:8080/api
EXPO_PUBLIC_ENVIRONMENT=development
```

Pick the API host for where the app runs:

| Where the app runs | `EXPO_PUBLIC_API_URL` |
|---|---|
| Web or iOS simulator | `http://localhost:8080/api` |
| Android emulator | `http://10.0.2.2:8080/api` |
| Physical device on the same Wi-Fi | `http://<computer LAN IP>:8080/api` |

Images come from the URLs stored by the API, not from this setting. To see them on an emulator or a phone, the API must also be started with a reachable S3 endpoint (`TEST_AWS_ENDPOINT`); see "Images on a phone or emulator" in the root README.

## Run

```bash
nvm use
npm ci
npx expo start
```

To build and run the native Android app (development build):

```bash
npm run android
```

The Android identifier is `com.llamagoexplore.app`. `android/` is generated and not tracked; after changing native settings in `app.json`, regenerate it with `npx expo prebuild --clean --platform android`.

## Checks

```bash
npm run lint
npx jest --watchAll=false --runInBand
```

## Project structure

| Path | Contents |
|---|---|
| `app/` | Screens, using Expo Router file-based routing. `index.tsx` opens the home; `home.tsx` is the home with tabs, open to guests; `login.tsx` and `signup.tsx` are the auth screens. Never put tests here: every file becomes a route |
| `app/home/admin/` | System administrator: organizations and users |
| `app/home/admin_organization/` | Organization administrator: organization profile, routes, guides, and appointments |
| `app/home/explorer/` | Visitor: browse routes and book appointments |
| `app/home/guides/` | Guide: assigned appointments |
| `screens/` | Tab screens used by `home.tsx`: Explore (`locations.tsx`), "Mis visitas" (`appointments.tsx`), the staff "Inicio" (`staffHome.tsx`), and profile |
| `hooks/` | `useCanBook` (only tourists book and see "Mis visitas") and `useNow` |
| `components/` | Shared UI: layout, loading overlays with Lottie, forms, and cards |
| `slices/`, `selectors/`, `store/` | Redux Toolkit state, persisted with `redux-persist` |
| `types/` | TypeScript models matching the API payloads |
| `utils/` | Axios client with silent token refresh (`axiosInstance.ts`), refresh token storage (`tokenStorage.ts`), and date, schedule and booking helpers |
| `__tests__/` | Jest tests, mirroring the source folders (e.g. `__tests__/utils/axiosInstance.test.ts` tests `utils/axiosInstance.ts`) |
| `docs/LOTTIE_GUIDE.md` | How to use the Lottie animations |
