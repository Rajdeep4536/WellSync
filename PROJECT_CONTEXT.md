# PROJECT_CONTEXT

## AI-First Quick Start

### Mandatory Runtime Rules
- Read this file first before any code generation or edits.
- Treat this file as the architecture/design source of truth.
- Avoid full-repo scans; inspect only files needed for the task.
- Reuse existing components/services/hooks before creating new ones.

### 30-Second Task Router

| If task is about... | Read first |
|---|---|
| Routing / app flow | `App.tsx`, `src/navigation/AppNavigator.tsx`, `src/navigation/AuthNavigator.tsx`, `src/navigation/types.ts` |
| Auth / login / verify email | `src/context/AuthContext.tsx`, `src/services/authService.ts`, `src/screens/auth/*` |
| Steps / pedometer / background tracking | `src/hooks/useSteps.ts`, `src/services/stepService.ts`, `android/app/src/main/java/com/vitaltrack/step/*`, `AndroidManifest.xml` |
| Cloud sync / Firestore | `src/hooks/useHealthSync.ts`, `src/services/firestoreService.ts`, `firestore.rules` |
| Google Fit sync | `src/services/googleFitService.ts` |
| UI consistency / styling | `src/theme/*`, `src/components/common/*` |
| Health state / history / goals | `src/store/useHealthStore.ts`, `src/store/types.ts`, `src/services/healthSelectors.ts` |
| Onboarding / splash | `src/screens/onboarding/OnboardingScreen.tsx`, `src/screens/SplashScreen.tsx` |

---

## 1) Project Overview

| Key | Value |
|---|---|
| App | `WellSync` (also references `VitalTrack`) |
| Domain | Mobile health tracking |
| Users | People tracking steps, hydration, and consistency |
| Value proposition | Local-first tracking + optional cloud + Google Fit reconciliation |
| Platforms | React Native app; Android has native foreground step service |

### Core features
- Step tracking (live + background on Android).
- Water tracking (presets, entries, goals).
- Goal progress, streaks, health score, trends/reports.
- Firebase auth (email/password + Google).
- Firestore sync with merge safety + offline tolerance.

### Core stack
- React Native (`0.84.0`) + React (`19.2.3`)
- Navigation: React Navigation (native stack + bottom tabs)
- State: Zustand (persisted) + React Context (auth/session)
- Data: Firebase Auth + Firestore
- Integrations: Google Sign-In, Google Fit, Android sensor native module

---

## 2) Architecture

### Frontend architecture
- Root shell in `App.tsx` with providers and flow gating.
- Feature modules under `src/modules`: `home`, `trends`, `water`, `settings`, `reports`, `analytics`.
- Shared primitives in `src/components/common`; domain cards/charts in `src/components/cards` and `src/components/charts`.

### Route gating sequence (actual)
1. Boot: wait for auth readiness + onboarding flag.
2. If onboarding incomplete -> `OnboardingScreen`.
3. Else if no user -> `AuthNavigator`.
4. Else if password user unverified -> `VerifyEmailScreen`.
5. Else -> `AppNavigator`.
6. `SplashScreen` overlays during boot until ready.

### Data architecture
- No custom backend service in repo.
- App writes directly to Firebase Auth + Firestore.
- Firestore tree is user-scoped:
  - `/users/{uid}`
  - `/users/{uid}/profile/main`
  - `/users/{uid}/dailyLogs/{date}`
  - `/users/{uid}/dailySteps/{date}`

### Integration architecture

| Layer | Responsibility |
|---|---|
| `AuthContext` | Session lifecycle, auth actions, route eligibility |
| `useHealthStore` | Canonical local health state + persistence |
| `useSteps` | Ingest steps (native events + polling + cache/fallback) |
| `useHealthSync` | Bootstrap + merge + listen + debounced cloud writes |
| Android native service | Sensor capture + notification + JS event emission |

---

## 3) Design System (Strict)

### Tokens (single source of truth)
- File: `src/theme/palette.ts`, `src/theme/typography.ts`, `src/theme/spacing.ts`, `src/theme/index.ts`.

#### Color tokens (primary subset)
`background #020306`, `surface #0F1317`, `border #2A2F36`, `text #F8F8F8`, `textMuted #808080`, `primary #F94144`, `primaryDark #D31B00`, `accent #DD4115`, `success #31AA40`, `water #008DC1`, `blue #3080FF`, `cyan #00D2EF`.

#### Typography tokens
`hero 36`, `heading 28`, `title 18`, `body 14`, `caption 12`, `micro 10`.

#### Spacing tokens
`xxs 4`, `xs 8`, `sm 12`, `md 16`, `lg 20`, `xl 24`, `xxl 32`.

#### Shape and elevation
- Radius: `xs/sm/md/lg/xl/pill`.
- Shadow: `theme.shadow.card`.

### UI pattern contract
- Dark, card-first visual language.
- Border + radius + subtle shadow on cards.
- Gradients for high-emphasis actions/accents only.
- Use `Screen`/`SafeScreen` for layout consistency.

### Theme mode
- Dark mode only in current implementation (including nav theme).

---

## 4) Components (High-Reuse Inventory)

| Component | Contract | Use by default when... |
|---|---|---|
| `Screen` | `scrollable?`, `contentStyle?`, `children` | Building most feature screens |
| `SafeScreen` | `style?`, `edges?`, `children` | Safe-area wrapper needed |
| `GradientButton` | `title`, `variant`, `loading`, `fullWidth`, `leftSlot` | Any CTA/button action |
| `AnimatedCard` | `delay?`, `style?`, `children` | Any content card |
| `AnimatedPressable` | Pressable + scale/opacity affordance | Any custom tappable element |
| `SegmentedControl` | `options`, `value`, `onChange` | Range or mode toggles |
| `InputField` | `label`, `helperText?`, `errorText?`, `rightSlot?` | Forms |
| `ProgressBar` / `CircularProgress` | progress indicators | Goals, score, hydration |
| `CustomTabBar` | tab UI system | Bottom nav only |

### Domain components (preferred)
- Steps/water/score/streak/status cards and chart components under `src/components/cards/*` and `src/components/charts/*`.

---

## 5) Functionality Mapping

### Step tracking
- JS: `useSteps` + `stepService`.
- Android native service:
  - `StepTrackingService` reads `TYPE_STEP_COUNTER`.
  - Handles day rollover, reboot counter reset, baseline logic.
  - Emits `StepServiceUpdate` and `onStepsUpdate`.
  - Runs foreground notification with goal progress.
- Fallback chain: native -> Google Fit (if available) -> local cache.

### Sync flow
- `useHealthSync` bootstraps goals + today + historical logs.
- Merge policy uses `max` (local/cloud/fit) for safety.
- Local store subscriptions debounce writes (`1200ms`).
- `saveDailyStepsMerged` uses Firestore transaction for conflict-safe step writes.

### Permissions
- Android runtime: `POST_NOTIFICATIONS`, `ACTIVITY_RECOGNITION`.
- Requested via `stepService`.

### Error strategy
- Human-readable message mapping via `formatErrorMessage`.
- Firestore retry (`withRetry`) with permission-denied short-circuit.
- Non-critical failures degrade gracefully (warn, continue locally).

---

## 6) Backend & Data Layer

### Services
- `authService`: provider auth + mapping + current user utilities.
- `firestoreService`: all Firestore reads/writes, normalization, retry, merge.
- `googleFitService`: authorization + step history reads + reconciliation.
- `storageService`: AsyncStorage wrapper (not Firebase Storage).

### Auth flow
1. Initialize providers.
2. Sign in (email/password or Google).
3. Map to `AuthUser`; ensure profile documents.
4. Gate unverified email-password users.
5. Logout stops background service and clears local store.

### Data models
- `AuthUser`: identity + verification/provider info.
- `HealthState`: current metrics + history + actions.
- `DailyLog`, `GoalSettings`, `WaterEntry`: daily data contract.

### Firestore rules
- Enforce authenticated user ownership: `request.auth.uid == userId` for `/users/{userId}` subtree.

---

## 7) State Management

### Split of concerns
- Auth/session state: `AuthContext`.
- Health domain state: Zustand persisted store (`vital-track-store-v2`).
- Derived metrics/series: `healthSelectors` + calculation utils.

### Core store actions
- `setSteps`, `addWater`, `setGoals`
- `hydrateDailyData` (`replace` or `max`)
- `checkAndHandleDayRollover`, `resetDaily`
- `markCloudSync`, `clearStore`

---

## 8) Security + Performance

### Security
- Firestore user isolation via security rules.
- No custom token persistence logic in app code.
- User-scoped guards in service functions.
- Email verification route gate for password users.

### Performance/resilience
- Debounced cloud writes.
- Lazy tab screens.
- Poll + native event hybrid for steps (12s poll interval).
- Defensive `try/catch` around native/cloud/integration paths.
- Session-level cloud disable fallback if permissions fail.

---

## 9) Development Rules (DO / DON'T)

### DO
- Use existing primitives (`Screen`, `AnimatedCard`, `GradientButton`, etc.).
- Keep UI in components/screens and side effects in hooks/services.
- Use theme tokens for color/spacing/type/radius.
- Route all Firestore operations through `firestoreService`.
- Preserve local-first behavior and merge safety.
- Keep route gating and verification logic intact unless task explicitly changes it.

### DON'T
- Don’t hardcode styles where tokens exist.
- Don’t call Firebase directly from presentational UI.
- Don’t add a second global state system.
- Don’t rename/remove native step event names without full bridge update.
- Don’t break `max` merge semantics for steps/water unless explicitly requested.

---

## 10) AI Operating Instructions

1. Read this file before any code work.
2. Open only task-relevant files.
3. Follow existing architecture boundaries.
4. Prefer extension over reinvention (reuse existing components/services).
5. Keep diffs minimal and pattern-consistent.
6. Run validation on touched files (lint/typecheck where applicable).

---

## 11) Folder Map

### Top-level
- `App.tsx`: root app shell + routing gate.
- `android/`: native Android integration (step service package).
- `firestore.rules`: Firestore access policy.
- `src/`: application code.

### `src/` folders
- `components/`: reusable UI primitives/cards/charts.
- `modules/`: feature screens by domain.
- `navigation/`: navigators + route types.
- `context/`: auth context.
- `hooks/`: orchestration hooks.
- `services/`: external integration + persistence services.
- `store/`: Zustand store + domain types.
- `theme/`: design tokens.
- `utils/`: formatting/calculation/error/date helpers.
- `screens/`: cross-module screens (auth, onboarding, splash).

### Android step package
- `StepTrackingService.kt`, `StepServiceModule.kt`, `StepEventBridge.kt`, `StepTrackingBootReceiver.kt`, `StepServicePackage.kt`.

---

## 12) Scalability Notes

### Safe extension points
- New domains -> `src/modules/<domain>`.
- New remote data pipelines -> `firestoreService` + `useHealthSync`.
- New derived analytics -> selectors/utils (avoid heavy screen logic).
- Store expansion -> additive schema + migration-safe persistence updates.

### Known architecture debt (intentional/observed)
- Separate `NavigationContainer` instances for auth and app flows.
- Some hardcoded style literals still bypass theme tokens in select screens/components.

---

## Critical Files Index

- App shell/routing: `App.tsx`
- Auth/session: `src/context/AuthContext.tsx`
- Main nav: `src/navigation/AppNavigator.tsx`
- Auth nav: `src/navigation/AuthNavigator.tsx`
- Health store: `src/store/useHealthStore.ts`
- Step ingestion: `src/hooks/useSteps.ts`
- Sync orchestration: `src/hooks/useHealthSync.ts`
- Native bridge wrapper: `src/services/stepService.ts`
- Firestore service: `src/services/firestoreService.ts`
- Google Fit service: `src/services/googleFitService.ts`
- Theme tokens: `src/theme/*`
- Firestore rules: `firestore.rules`
