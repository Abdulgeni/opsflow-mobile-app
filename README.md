<div align="center">

<img src="docs/assets/banner.svg" alt="OpsFlow Mobile: an animated workflow moving through three approval stages to completion" width="100%">

<br>

[![CI](https://img.shields.io/github/actions/workflow/status/Abdulgeni/opsflow-mobile-app/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=1A1A1A&logo=githubactions&logoColor=white)](https://github.com/Abdulgeni/opsflow-mobile-app/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-C5A059?style=for-the-badge&labelColor=1A1A1A)](LICENSE)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK_58-C5A059?style=for-the-badge&logo=expo&logoColor=white&labelColor=1A1A1A)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-C5A059?style=for-the-badge&logo=react&logoColor=white&labelColor=1A1A1A)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6.0-C5A059?style=for-the-badge&logo=typescript&logoColor=white&labelColor=1A1A1A)
![Platform: Android](https://img.shields.io/badge/Platform-Android-C5A059?style=for-the-badge&logo=android&logoColor=white&labelColor=1A1A1A)

**Staff-only Android companion to the OpsFlow operations platform: approve workflows, manage properties, and get live updates and push alerts.**

[Overview](#overview) &nbsp;·&nbsp; [Features](#features) &nbsp;·&nbsp; [How it works](#how-it-works) &nbsp;·&nbsp; [Getting started](#getting-started) &nbsp;·&nbsp; [Configuration](#configuration) &nbsp;·&nbsp; [Building an APK](#building-an-installable-apk) &nbsp;·&nbsp; [Backend](#backend-dependency) &nbsp;·&nbsp; [Troubleshooting](#troubleshooting) &nbsp;·&nbsp; [Limitations](#known-limitations-and-roadmap)

<img src="docs/assets/divider.svg" alt="" width="100%">

</div>

## Overview

OpsFlow Mobile is a React Native app for OpsFlow staff. It extends the OpsFlow web platform with the parts of the job that happen away from a desk: acting on workflow approvals, checking properties and their maintenance requests, and being alerted when something needs attention.

**Who it is for.** Staff accounts with the Admin, Manager, Staff or Executive role. Client-portal accounts are refused at sign-in; clients use the web portal.

**What it needs.** A running OpsFlow API. The app has no data or logic of its own beyond what the API provides. The backend is a separate repository: [Abdulgeni/opsflow-test](https://github.com/Abdulgeni/opsflow-test) (NestJS). You point the app at it with one environment variable, `EXPO_PUBLIC_API_URL`.

> [!NOTE]
> Push notifications do not work in Expo Go. Running the whole app, including push, needs a development build and Firebase credentials. See [Getting started](#getting-started).

## Features

### Authentication and security

- Email and password sign-in. The JWT access token and the user profile are stored in Expo SecureStore, and the session is restored on launch.
- Automatic sign-out when the session expires: any `401` response received while a token is held clears the session.
- Client-portal accounts are refused after the API responds, and no session is stored for them.
- Sign-out removes the stored push token from the API (best effort), deletes the stored session, and clears the query cache.

### Properties

- Searchable list (350 ms debounce) with status filters: All, Available, Occupied, Under Maintenance, Decommissioned. Pull to refresh.
- Detail screen with address, type, status, maintenance requests and linked clients.
- Raise maintenance requests (Admin, Manager, Staff) and resolve them with a confirmation prompt (Admin, Manager).

### Workflows and approvals

- Workflow list with a progress bar, current stage and a status pill: Your action, Awaiting a role, Completed or Rejected. Filters: All, Needs my action (with a count), Completed.
- Per-stage role authority. Each stage names a role. Only that role, or an Admin, can approve or reject the current stage. Executive accounts cannot act, and nobody can act once a workflow is completed or rejected. Legacy stages stored as plain strings are treated as Manager-authorised.
- Approve with an optional note. Rejecting requires a reason, and the confirm button stays disabled until one is entered.
- Vertical stage tracker, a full audit trail (from stage, to stage, actor, time, comment) and a banner showing who rejected a workflow and why.
- Admin-only reopen of a rejected workflow, with a required reason.

<details>
<summary><b>Who can do what in the app</b></summary>

<br>

These checks decide which controls the app shows. The API remains the authority and can reject any request.

| Action | Admin | Manager | Staff | Executive |
| --- | :---: | :---: | :---: | :---: |
| Sign in | Yes | Yes | Yes | Yes |
| Raise a maintenance request | Yes | Yes | Yes | No |
| Resolve a maintenance request | Yes | Yes | No | No |
| Approve or reject a stage | Any stage | Own-role stages | Own-role stages | No |
| Reopen a rejected workflow | Yes | No | No | No |

</details>

### Real time

- One authenticated Socket.IO connection (WebSocket transport) is opened while you are signed in.
- On a workflow screen the app joins that workflow's room. New comments appear without a refresh and are de-duplicated against comments you posted yourself. Stage changes refresh the workflow and the list.
- A "Live" or "Connecting…" indicator shows the socket state, and the workflow is refetched after every reconnect.

### Notifications

- Push notifications through Expo and Firebase Cloud Messaging on Android, with a "Workflow alerts" notification channel set to maximum importance.
- Tapping a notification opens the related workflow and marks the notification as read.
- In-app inbox with unread markers, mark one or mark all as read, and a tab badge that updates live (shows 99+ above 99).
- Account screen shows the permission state, offers "Turn on" or "Open settings", and can send a test notification to your own device.

### Reliability

- 60 second request timeout, and readable messages for network failures and timeouts. Error messages from the API are passed through.
- Error boundary with a "Try again" button, and a retry button on every list and detail error state.
- Sign-in shows a cold-start hint after 6 seconds, for APIs hosted on servers that sleep.
- TanStack Query is configured with one retry and a 15 second stale time, and refetches when the app returns to the foreground.

<img src="docs/assets/divider.svg" alt="" width="100%">

## How it works

```mermaid
flowchart TB
    classDef app fill:#1A1A1A,stroke:#C5A059,color:#FAF9F6,stroke-width:2px
    classDef svc fill:#FAF9F6,stroke:#1A1A1A,color:#1A1A1A
    classDef ext fill:#F5E9D8,stroke:#C5A059,color:#1A1A1A

    subgraph Phone["Android phone"]
        APP["OpsFlow Mobile<br/>Expo + React Native"]:::app
        STORE[("SecureStore<br/>JWT and user")]:::svc
        APP --- STORE
    end

    subgraph Backend["OpsFlow backend (separate repo)"]
        API["NestJS API<br/>REST + Socket.IO"]:::svc
        DB[("Database")]:::svc
        API --> DB
    end

    EXPO["Expo Push Service"]:::ext
    FCM["Firebase Cloud Messaging"]:::ext

    APP -->|"REST + Bearer JWT<br/>(includes push token registration)"| API
    APP <-->|"WebSocket<br/>JWT in handshake"| API
    API -->|"send push"| EXPO
    EXPO --> FCM
    FCM -.->|"deliver to device"| APP
```

- **REST.** Every request goes through one client, [`src/lib/api.ts`](src/lib/api.ts). It adds the `Authorization: Bearer` header, enforces the 60 second timeout, and turns failures into readable errors. TanStack Query caches the results.
- **WebSocket.** [`src/lib/socket.ts`](src/lib/socket.ts) opens a Socket.IO connection and sends the JWT in the handshake. [`src/lib/live.ts`](src/lib/live.ts) and [`src/lib/notifications.ts`](src/lib/notifications.ts) turn server events into cache updates, so screens re-render without polling.
- **Push.** The app asks for permission, obtains an Expo push token and registers it with the API through an authenticated request ([`src/lib/push.ts`](src/lib/push.ts)). The API hands messages to the Expo Push Service, which delivers through FCM. A tap is routed by [`src/lib/notification-nav.ts`](src/lib/notification-nav.ts) to the workflow screen.

The database and the code that sends push messages belong to the backend repository and are not part of this app.

## Security model

- **The server is the authority.** Role checks in the app only decide which buttons are shown. Every action is a request the API can refuse, and the API's error message is shown to the user.
- **Token storage.** The JWT and user profile live in Expo SecureStore and are sent as a Bearer token. The app uses no other persistent storage for session data.
- **Expired sessions end cleanly.** A `401` while a token is held clears the session and returns you to sign-in.
- **Authenticated socket.** The WebSocket handshake carries the token, and the socket is disconnected when the signed-in area unmounts.
- **Push tokens follow the session.** Tokens are registered through authenticated requests and removed at sign-out. Removal waits at most 4 seconds, so an unreachable API can leave a token registered on the server.
- **No leftover data.** Sign-out clears the query cache, so the next person to sign in on the same phone does not see the previous user's data. The only build-time variable is `EXPO_PUBLIC_API_URL`; anything with that prefix is bundled into the app, so never put a secret in it.

## Tech stack

| Layer | Technology | Notes |
| --- | --- | --- |
| Framework | Expo SDK 58, React Native 0.88, React 19.3 | New architecture enabled |
| Language | TypeScript 6 | `strict` mode, `@/*` path alias to `src/*` |
| Navigation | Expo Router 58 | File-based routes, typed routes on |
| Server state | TanStack Query 5 | Caching, retries, optimistic inbox updates |
| Real time | socket.io-client 4 | WebSocket transport only |
| Notifications | expo-notifications, expo-device | FCM on Android through the Expo Push Service |
| Secure storage | expo-secure-store | JWT and user profile |
| Builds | expo-dev-client, EAS Build | Development, preview and production profiles |
| Tests | Jest 30 with `jest-expo` | Unit tests for pure logic |
| CI | GitHub Actions | Node 22 |

## Project structure

```text
.
├── .github/workflows/ci.yml     # typecheck, unit tests, expo-doctor
├── assets/                      # app icon, adaptive icon, splash, notification icon
├── docs/assets/                 # animated banner and divider used by this README
├── scripts/make-icons.js        # regenerates the icons in assets/images (uses sharp)
├── src/
│   ├── app/                     # Expo Router routes
│   │   ├── _layout.tsx          # query client, auth provider, auth gate, error boundary
│   │   ├── sign-in.tsx          # sign-in screen with the cold-start hint
│   │   └── (app)/               # signed-in area: 4 tabs, property/[id], workflow/[id]
│   ├── components/              # DecisionModal, StageTracker, Pill, StatusBadge
│   ├── constants/theme.ts       # colour palette and serif font
│   └── lib/                     # API client, auth, socket, push, notifications, workflow logic
│       └── __tests__/           # Jest tests (workflow-logic, format)
├── App.tsx                      # unused Expo template file; the entry point is index.ts
├── index.ts                     # imports expo-router/entry
├── app.json                     # Expo config: scheme, plugins, Android package, EAS project
├── eas.json                     # development, preview and production build profiles
├── google-services.json         # Firebase Android config (see Getting started)
├── .env.example                 # EXPO_PUBLIC_API_URL placeholder
├── .npmrc                       # legacy-peer-deps=true
├── .loop9-backup/               # leftover snapshot of an earlier src/; not used by the app
├── AGENTS.md                    # guidance for AI coding agents
├── LICENSE
├── package.json
└── tsconfig.json
```

The four tabs are Properties, Workflows, Inbox and Account.

<img src="docs/assets/divider.svg" alt="" width="100%">

## Getting started

### Prerequisites

| Requirement | Why |
| --- | --- |
| Node.js 22 | The version CI runs on. `package.json` sets no `engines` field. |
| npm | Install and scripts. `.npmrc` enables `legacy-peer-deps`. |
| A running OpsFlow API | See [Backend dependency](#backend-dependency). |
| Android Studio with an emulator or a phone with USB debugging | For local builds with `npm run android`. |
| An Expo account (alternative) | For cloud builds with EAS instead of a local Android toolchain. |
| A physical Android phone | Needed to test push. The app reports that push only works on a physical device. |

### Quick start (everything except push)

```bash
git clone https://github.com/Abdulgeni/opsflow-mobile-app.git
cd opsflow-mobile-app
npm install

cp .env.example .env.local        # then set EXPO_PUBLIC_API_URL inside it
npm run android                   # builds the development client and installs it
npx expo start --dev-client       # if Metro is not already running
```

Sign in with a staff account from your OpsFlow backend. The first `npm run android` generates a git-ignored `android/` folder and takes several minutes.

### Why Expo Go is not enough

Expo Go cannot receive remote push notifications in SDK 53 and later, and this app uses SDK 58. Expo Go also runs under its own app identity and a fixed set of native modules, so it cannot use your `google-services.json` or this app's Android package. That is why the project includes `expo-dev-client` and why you need a development build. See Expo's [push notification setup guide](https://docs.expo.dev/push-notifications/push-notifications-setup/).

### 1. Environment

```bash
cp .env.example .env.local
```

```ini
# .env.local
EXPO_PUBLIC_API_URL=https://your-backend.example.com
```

Use an address your phone can reach. `localhost` on a phone points at the phone itself, so for an API on your computer use its network address. Do not add a trailing slash.

> [!TIP]
> `.env.local` is git-ignored (`.env*.local`) and takes precedence over `.env`, which is tracked in this repository. Using `.env.local` keeps your URL out of commits. See Expo's [environment variables guide](https://docs.expo.dev/guides/environment-variables/).

### 2. Firebase and push credentials (only for push)

1. In the [Firebase console](https://console.firebase.google.com/), create a project and add an **Android app** whose package name matches `expo.android.package` in [`app.json`](app.json), currently `com.anonymous.opsflowmobile`. To use your own package name, change it in `app.json` and use the same one in Firebase.
2. Download `google-services.json` and replace the file in the repository root. `app.json` points at `./google-services.json`, and the build needs the file to exist.
3. Link the app to your own EAS project. The `extra.eas.projectId` in `app.json` belongs to the original author's project, so remove that entry first. Then `eas init` writes your own ID there, and the app reads it when it requests a push token:

   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```

4. Upload an FCM V1 service account key to EAS by following Expo's [FCM V1 credentials guide](https://docs.expo.dev/push-notifications/fcm-credentials/). The key is an upload to EAS; never commit it.

> [!WARNING]
> Do not commit your own `google-services.json`, service account keys or any credential. Keep them out of version control.

### 3. Run a development build

Pick one:

```bash
# A. Local build (needs the Android SDK and a device or emulator)
npm run android

# B. Cloud build with EAS, then install the resulting APK on your phone
npx eas-cli@latest build --profile development --platform android
```

Then start Metro and open the development build on your device:

```bash
npx expo start --dev-client
```

With a development build, the JavaScript bundle is produced by Metro on your computer, so `EXPO_PUBLIC_API_URL` is read from your local `.env.local` each time Metro starts.

To confirm push end to end, open the **Account** tab, tap **Turn on**, then **Send test notification**, and put the app in the background.

## Configuration

### Environment variables

| Name | Purpose | Example | Required |
| --- | --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Base URL of the OpsFlow API. Used for REST requests and for the Socket.IO connection. | `https://your-backend.example.com` | Yes |

The value is inlined into the JavaScript bundle when it is built. After you change it, restart Metro with `npx expo start --dev-client --clear`. For an installable APK it is set in [`eas.json`](eas.json); see [Building an installable APK](#building-an-installable-apk).

### Project files

| File | What to check |
| --- | --- |
| [`app.json`](app.json) | `android.package`, `android.googleServicesFile`, `extra.eas.projectId`, the `opsflow` URL scheme, and the `expo-notifications` plugin colour. |
| [`eas.json`](eas.json) | Build profiles: `development`, `preview` (APK, sets the API URL) and `production` (empty). |
| [`.env.example`](.env.example) | Template for local environment variables. |

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | `expo start`: starts Metro. Add `--dev-client` to target a development build. |
| `npm run android` | `expo run:android`: builds the app locally and installs it on a device or emulator. |
| `npm run ios` | `expo run:ios`: inherited from the Expo template. iOS is not configured or tested for this project. |
| `npm run web` | `expo start --web`: inherited from the Expo template. Web is not a supported target. |
| `npm run typecheck` | `tsc --noEmit` with `strict` TypeScript. |
| `npm test` | `jest` with the `jest-expo` preset. |
| `node scripts/make-icons.js` | Regenerates the icon files in `assets/images` (not an npm script; needs the `sharp` dev dependency). |

## Testing and CI

### What is covered

`npm test` runs 19 tests in two suites, both for pure logic with no device or network:

| Suite | Tests | Covers |
| --- | :---: | --- |
| [`workflow-logic.test.ts`](src/lib/__tests__/workflow-logic.test.ts) | 15 | Stage normalisation, current and final stage, who may act on a stage (including Admin, Executive and Client, and completed or rejected workflows), rejection lookup, role labels, reopen rules. |
| [`format.test.ts`](src/lib/__tests__/format.test.ts) | 4 | `timeAgo` wording, unit boundaries, the date fallback after a week and clock skew. |

Screens, components, the API client, authentication, the socket layer and push handling have no automated tests.

### Run locally

```bash
npm run typecheck
npm test
```

### What the workflow does

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request to `main`, on Ubuntu with Node 22 and an npm cache:

1. `npm ci`
2. `npm run typecheck`
3. `npm test -- --ci`
4. `npx expo-doctor`, which is allowed to fail (`continue-on-error`) and does not block the build.

The workflow does not build an APK.

## Building an installable APK

The `preview` profile in [`eas.json`](eas.json) builds an internally distributed Android APK:

```bash
npx eas-cli@latest build --profile preview --platform android
```

1. **Set the API URL first.** The profile sets `EXPO_PUBLIC_API_URL` in its `env` block. Replace that value with your own backend URL before building.
2. **Mind the baked-in URL.** The URL is compiled into the JavaScript bundle at build time. The project does not include `expo-updates`, so a changed backend URL needs a new build and a reinstall; there is no way to change it on an installed APK.
3. **Install.** Open the build link that EAS prints on your phone, download the APK and allow installation from that source.
4. **Push in the APK** needs your own `google-services.json` and an FCM V1 key uploaded to EAS, as in [Getting started](#2-firebase-and-push-credentials-only-for-push).

The `production` profile is an empty placeholder and no store submission is configured.

<img src="docs/assets/divider.svg" alt="" width="100%">

## Backend dependency

The app needs an OpsFlow API that implements the endpoints and events below. There is no backend code in this repository, so this contract is taken from the client code. Keep it in step with [Abdulgeni/opsflow-test](https://github.com/Abdulgeni/opsflow-test).

### REST endpoints

| Method | Path | Used for | Defined in |
| --- | --- | --- | --- |
| `POST` | `/auth/sign-in` | Sign in. Sends email and password, expects `accessToken` and `user`. | [`auth.tsx`](src/lib/auth.tsx) |
| `GET` | `/properties?search=&status=` | Property list. Accepts a bare array or `{ items }`. | [`properties.ts`](src/lib/properties.ts) |
| `GET` | `/properties/:id` | Property detail with maintenance requests and occupancy records. | [`properties.ts`](src/lib/properties.ts) |
| `POST` | `/properties/:id/maintenance` | Raise a maintenance request (`description`). | [`properties.ts`](src/lib/properties.ts) |
| `PATCH` | `/properties/maintenance/:requestId` | Resolve a maintenance request. | [`properties.ts`](src/lib/properties.ts) |
| `GET` | `/workflows` | Workflow list. | [`workflows.ts`](src/lib/workflows.ts) |
| `GET` | `/workflows/:id` | Workflow detail with transitions and comments. | [`workflows.ts`](src/lib/workflows.ts) |
| `POST` | `/workflows/:id/advance` | Approve (optional `comment`). | [`workflows.ts`](src/lib/workflows.ts) |
| `POST` | `/workflows/:id/reject` | Reject (`comment`). | [`workflows.ts`](src/lib/workflows.ts) |
| `POST` | `/workflows/:id/reopen` | Reopen a rejected workflow (`comment`). | [`workflows.ts`](src/lib/workflows.ts) |
| `POST` | `/workflows/:id/comments` | Post a comment (`body`). | [`workflows.ts`](src/lib/workflows.ts) |
| `GET` | `/notifications` | Inbox list. | [`notifications.ts`](src/lib/notifications.ts) |
| `GET` | `/notifications/unread-count` | Unread badge, expects `{ count }`. | [`notifications.ts`](src/lib/notifications.ts) |
| `PATCH` | `/notifications/:id/read` | Mark one notification as read. | [`notifications.ts`](src/lib/notifications.ts) |
| `PATCH` | `/notifications/read-all` | Mark all as read. | [`notifications.ts`](src/lib/notifications.ts) |
| `POST` | `/notifications/push-token` | Register an Expo push token (`token`, `platform`). | [`push.ts`](src/lib/push.ts) |
| `POST` | `/notifications/push-token/remove` | Remove a push token at sign-out (`token`). | [`push.ts`](src/lib/push.ts) |
| `POST` | `/notifications/push-test` | Send a test push to the signed-in user. | [`account.tsx`](src/app/(app)/(tabs)/account.tsx) |

All requests except sign-in send `Authorization: Bearer <JWT>`. Error bodies are read for a `message` (string or array) and an optional `code`.

### WebSocket (Socket.IO)

The client connects to `EXPO_PUBLIC_API_URL` with the WebSocket transport only (no HTTP long-polling fallback) and passes `{ token }` as the handshake `auth`.

| Direction | Event | Used for |
| --- | --- | --- |
| Client to server | `joinWorkflow` (workflow id) | Subscribe to one workflow. |
| Client to server | `leaveWorkflow` (workflow id) | Unsubscribe when leaving the screen. |
| Server to client | `comment:new` | A new comment. Ignored if it belongs to another workflow. |
| Server to client | `workflow:updated` | The workflow changed. Refreshes the detail and the list. |
| Server to client | `notification:new` | Refreshes the inbox and the unread badge. |

Push messages are expected to carry `data` with `type: "workflow"`, the workflow `id`, and optionally a `notificationId`, which the app uses to deep-link and to mark the notification as read ([`notification-nav.ts`](src/lib/notification-nav.ts)).

## Troubleshooting

<details>
<summary><b>Push notifications do not arrive</b></summary>

<br>

Work through these in order:

1. You are on a physical phone running a development build or an installed APK, not Expo Go and not an emulator.
2. In the **Account** tab, notifications show as On. If the OS has blocked them for good, the button reads "Open settings" and you must enable them there.
3. `google-services.json` was created for the same package name as `expo.android.package`.
4. An FCM V1 key is uploaded to your EAS project, and `extra.eas.projectId` in `app.json` is your own project.
5. Tap **Send test notification**, then lock the screen or background the app. A foreground notification is shown as a banner.
6. On some Android makers, aggressive battery optimisation stops background delivery. Exempt the app from battery restrictions in the phone's settings.

</details>

<details>
<summary><b>The live indicator stays on "Connecting…"</b></summary>

<br>

The app uses the WebSocket transport only, with no long-polling fallback. Check that the API is reachable from the phone, that its host or proxy allows WebSocket connections, and that your session is still valid. Metro logs `Socket connect error:` with the reason. Pull to refresh still works while the socket is down.

</details>

<details>
<summary><b>The first sign-in is very slow</b></summary>

<br>

If the API runs on a host that sleeps when idle, the first request wakes it. After 6 seconds the sign-in screen shows a "Waking up the server" hint, and the request is allowed up to 60 seconds. Wait for it, or retry once the server is awake.

</details>

<details>
<summary><b>"Can't reach the server. Check your internet connection."</b></summary>

<br>

The request failed before any response arrived. Check that the phone has network access, that `EXPO_PUBLIC_API_URL` is set (when it is missing, the app cannot form a valid address), that it is not `localhost`, and that it has no trailing slash. After editing the variable, restart Metro with `npx expo start --dev-client --clear`.

</details>

<details>
<summary><b>"The server took too long to respond."</b></summary>

<br>

A request exceeded the 60 second timeout. Try again. If it keeps happening, check the API's health and logs.

</details>

<details>
<summary><b>An error about push notifications in Expo Go</b></summary>

<br>

Expo Go does not support push notifications in SDK 53 and later. Use a development build instead; see [Why Expo Go is not enough](#why-expo-go-is-not-enough).

</details>

<details>
<summary><b>"The mobile app is for OpsFlow staff"</b></summary>

<br>

You signed in with a client-portal account. The app only accepts staff roles. Use the web portal for client accounts.

</details>

<details>
<summary><b>I changed the backend URL but the APK still uses the old one</b></summary>

<br>

`EXPO_PUBLIC_API_URL` is compiled into the bundle at build time. Update it in `eas.json` (or your environment), then build and install a new APK.

</details>

## Known limitations and roadmap

### Known limitations

- **Android only.** There is no iOS build profile, push credential or testing. The `ios` and `web` scripts come from the Expo template and are not supported.
- **No offline support.** There is no persisted cache and no queued actions. Every screen needs a connection to the API.
- **Limited tests.** Only pure logic is covered. There are no component, integration or end-to-end tests.
- **No linter.** ESLint is not configured, and there is no `lint` script.
- **Live updates cover workflows and the inbox only.** The property screens do not receive socket events and update on refresh.
- **Push token handling.** The token is registered on launch and when the signed-in area opens, and removed at sign-out with a 4 second limit. The app does not process Expo push receipts or clean up stale tokens; whether the backend does was not verified.
- **Release configuration is incomplete.** The Android package name is still the template placeholder, the `production` EAS profile is empty, there are no over-the-air updates, and no store submission is set up.
- **English and light theme only.** There is no localisation, and the app is fixed to the light interface style.
- **Repository hygiene.** `.env` and `google-services.json` are committed. `.env` holds only the API URL, and the Firebase file belongs to the original author's Firebase project. If you fork the project, replace both with your own and keep them out of version control. `App.tsx` and the `.loop9-backup/` folder are leftovers that the app does not use.

### Roadmap

These follow from the gaps above. They are proposals, not a schedule.

- [ ] iOS support (build profile, APNs credentials, device testing)
- [ ] Offline cache with TanStack Query persistence
- [ ] Component and end-to-end tests
- [ ] ESLint and a `lint` script in CI
- [ ] Over-the-air updates and a production release profile
- [ ] Push receipt handling and stale-token cleanup (with the backend)

<img src="docs/assets/divider.svg" alt="" width="100%">

## Credits and license

Created by **Abdulgeni Abdulaziz**. This app extends the OpsFlow platform created during an internship at GoldenAge Technology PLC. The backend lives at [Abdulgeni/opsflow-test](https://github.com/Abdulgeni/opsflow-test).

Released under the MIT License. See [`LICENSE`](LICENSE).
