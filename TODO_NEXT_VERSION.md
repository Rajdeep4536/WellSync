# WellSync – work for the next version

Last updated: 4 Oct 2026. The current Play build is versionCode 5 (1.0.4), on branch `feature/ui-revamp-v1.0.3`.

## Included in versionCode 5
- [x] **Trends "this week" uses calendar days** (`src/modules/trends/screens/TrendsScreen.tsx`). It now means today plus the 6 days before, last week is the 7 days before that, and "Best day" shows the correct weekday. Shipped in versionCode 5.

## To do
1. **Step counting on Android 13 and older without a fitness app** (about 1–2 hours; needs a real Android 13 or older phone to test)
   - Read the phone's step sensor (TYPE_STEP_COUNTER) in `StepTrackingService.kt`. It must keep a daily starting count and handle midnight and phone restarts.
   - In JS, choose one source: Health Connect on Android 14+, or when a fitness app already writes to it; the phone sensor otherwise. Never add the two together.
   - Today these users see 0 steps.
2. **Active minutes are too high:** `MINUTES_PER_STEP = 0.032` in `src/utils/health.ts` turns 8,000 steps into 256 minutes on Home, while Reports uses `steps / 120`, which gives 67. Make both use one realistic formula (about 100–120 steps per active minute).
3. **Real Android home-screen widget** (native AppWidgetProvider). For now the "Add Home Widget" card only opens an explanation screen.
4. **Review the alerts and auth-theme round:** QA rounds 2–3 and the three behaviour reviews were skipped to save tokens. On a phone, check sign-in, sign-up, forgot password, logout → Cancel, delete account → Cancel, and the water reminder save toast, in light and dark.
5. **Small cleanups found during review**
   - Pause the looping Trends sparkline dot and the water wave animations when the screen isn't visible.
   - Remove dead code: `AnalyticsScreen.tsx`, `healthService.getStepsRange`/`getStepsByDate`, and the unused `distanceKm` in `src/hooks/useSteps.ts`.
   - Health score shows "Improving +5" at a score of 0, and the Weight card shows 100% when current weight equals the target. Both are existing logic.
   - Reports wording changed ("Goal Met" became "Goal / days met"). Change it back if the old wording is wanted.
6. **Firebase Console:** set the project's public-facing name to "WellSync" so password-reset emails say WellSync instead of "vitaltrack".
7. **Release steps**
   - Merge `feature/ui-revamp-v1.0.3` into `main`, or open a pull request.
   - Bump versionCode, build with `cd android && ./gradlew bundleRelease` (don't run `clean` first), and upload with `play-store/release-notes.txt`.
   - Keep 12 or more testers opted in for 14 days, then apply for production.

## Reminders
- Upload key: `android/app/wellsync-upload.keystore`, with the password in `~/.gradle/gradle.properties`. Keep the backup in Google Drive.
- After changing signing keys, add the new SHA-1 and SHA-256 to the Firebase WellSync app.
