# PROJECT_CONTEXT_QUICKSTART

## 2-Minute Orientation

- App boot + route gating starts in `App.tsx`.
- Auth/session lifecycle lives in `src/context/AuthContext.tsx`.
- Main app navigation is in `src/navigation/AppNavigator.tsx`.
- Health state is centralized in `src/store/useHealthStore.ts`.
- Remote sync orchestration is `src/hooks/useHealthSync.ts`.
- Step ingestion is `src/hooks/useSteps.ts` + `src/services/stepService.ts`.

---

## Where To Edit For Common Tasks

| Task | Primary files | Notes |
|---|---|---|
| Change onboarding UI/flow | `src/screens/onboarding/OnboardingScreen.tsx` | Keep `HAS_SEEN_ONBOARDING_KEY` behavior intact |
| Change splash intro | `src/screens/SplashScreen.tsx` | Overlay shown until app ready |
| Update auth screens | `src/screens/auth/*`, `src/navigation/AuthNavigator.tsx` | Preserve verify-email gate |
| Add a tab screen | `src/navigation/AppNavigator.tsx`, `src/modules/<feature>/screens/*` | Add route type in `src/navigation/types.ts` |
| Add a new feature module | `src/modules/<feature>/` | Follow existing feature folder pattern |
| Add/modify card UI | `src/components/cards/*`, `src/components/common/*` | Reuse `AnimatedCard`, `GradientButton` |
| Change global visual style | `src/theme/*` | Use tokens, avoid hardcoded literals |
| Update step tracking behavior | `src/hooks/useSteps.ts`, `src/services/stepService.ts`, Android native step package | Keep fallback + permission flow |
| Change cloud sync logic | `src/hooks/useHealthSync.ts`, `src/services/firestoreService.ts` | Preserve merge safety (`max`) |
| Change Google Fit behavior | `src/services/googleFitService.ts` | Keep local/cloud/fit merge approach |
| Change Firestore schema/rules | `src/services/firestoreService.ts`, `firestore.rules` | Maintain per-user auth boundaries |

---

## Golden Rules Before Editing

1. Read `PROJECT_CONTEXT.md` first.
2. Reuse existing components before creating new ones.
3. Use `theme` tokens (`palette`, `spacing`, `typography`, `radius`) for styles.
4. Keep business logic in hooks/services, not UI components.
5. Preserve local-first behavior when cloud sync fails.
6. Never bypass user-scoped Firestore operations.

---

## High-Risk Areas (Change Carefully)

| Area | Risk |
|---|---|
| `App.tsx` route gating | Can break onboarding/auth/verify/main flow |
| `useHealthSync.ts` | Can cause data regressions, loops, or sync storms |
| `useHealthStore.ts` | Can break daily reset/history integrity |
| Native step service (`android/.../step/*`) | Can break background updates/notification |
| `firestore.rules` | Can block all cloud access if incorrect |

---

## Fast Debug Map

### Login works but app stays blocked
- Check `requiresEmailVerification` flow:
  - `src/context/AuthContext.tsx`
  - `src/screens/auth/VerifyEmailScreen.tsx`
  - `App.tsx`

### Steps not updating
- Check:
  - `src/hooks/useSteps.ts`
  - `src/services/stepService.ts`
  - Android service + manifest permissions in `android/app/src/main/AndroidManifest.xml`

### Cloud sync missing
- Check:
  - `src/hooks/useHealthSync.ts`
  - `src/services/firestoreService.ts`
  - `firestore.rules`

### UI consistency drift
- Check token usage:
  - `src/theme/*`
  - shared primitives in `src/components/common/*`

---

## Add-New-Feature Checklist

- Create module under `src/modules/<feature>/screens`.
- Add typed route(s) in `src/navigation/types.ts`.
- Mount screen in navigator (`AppNavigator` or nested stack).
- Use existing shared components for layout/actions.
- Add state fields/actions in `useHealthStore` only if truly global.
- Add service methods in `src/services/*` for external I/O.
- Keep Firestore writes user-scoped and merge-safe.

---

## AI Agent Micro-Instructions

- Read `PROJECT_CONTEXT.md` + this file before code edits.
- Inspect only relevant files for the requested change.
- Prefer minimal diffs that fit existing patterns.
- Do not introduce a new state manager or style system.
- Validate touched files with lint/type checks.
