# QA checklist: Phase 1 (core app)

Not run yet. This machine has no Xcode or Android SDK, so no simulator was available when the code was written. Everything
below needs a person with a simulator, an emulator or a real phone. Record what failed under each item.

## Before you start
- [ ] `cp .env.example .env` and fill `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` (the publishable key only; never the secret key).
- [ ] Apply `reforvia/supabase/migrations/0032_delete_my_account.sql` (branch `delete-my-account` in `reforvia`) before testing account deletion. Use a throwaway account.
- [ ] Build: `npx eas build --profile development --platform ios` (simulator) or `--platform android`; then `npx expo start --dev-client`.
- [ ] Bundle ids are not set. EAS asks for them on the first build; pick them before the first store build (`ios.bundleIdentifier`, `android.package` in `app.json`).

## Every screen, in light and dark
Sign in, sign up, forgot password, reset password, Welcome (Hi, intro, each question, review, done), Today, workout, Plan, History, exercise page, Progress, More, delete account.
- [ ] Nothing is cut off, no horizontal scroll, text is readable on both themes.
- [ ] Text at the largest system size (iOS Larger Text, Android font scale 2.0): the RIR row (0 1 2 3 4+) stays reachable and not clipped, buttons still readable.
- [ ] A small phone (iPhone SE size, 320 pt wide): the RIR row and the weight/reps fields fit.
- [ ] The keyboard never covers the field you are typing in (workout sets, setup typed answers, plan sets/reps, sign-in).
- [ ] VoiceOver / TalkBack: tabs, buttons and inputs are named; the chart can be stepped through and the table view reads.

## Flows
- [ ] Sign up with a new address, then sign in; an unconfirmed address shows the confirm message with a resend button.
- [ ] Forgot password: the neutral message; the email link (custom scheme `reforvia://auth/confirm?...`, see `auth-links.md`) opens the app, verifies once, goes to Set a new password, and other devices are signed out.
- [ ] A link opened on a different device than the one that asked works. A link opened with the app not installed: note what happens (needs the universal link).
- [ ] First launch after sign up goes to Welcome; "Not now" lands on Today with the "Finish setting up" link; finish setup, reopen, answers are kept.
- [ ] A birth year under 18 keeps nothing and says why.
- [ ] Health check: "None of these" continues; a yes to the heart line shows the doctor note; only the result is stored (check `intake_profile.answers`).
- [ ] Today: start a workout, back out, Resume; double-tap Start sends one request (watch the network or the database for a single workout).
- [ ] Workout: log a set, RIR tap sets and clears, rest timer shows, ±15s, Skip; exercise marks done after the planned sets; notes save; Finish returns to Today and Today shows it done.
- [ ] **Airplane mode while logging a set:** the typed numbers stay, the row says it couldn't save, turn the network back on, tap the tick again, the set saves (once).
- [ ] Background the app for a few minutes, reopen: still signed in, nothing blank.
- [ ] Kill the app mid-workout and reopen: the workout resumes with its logged sets.
- [ ] Plan: change sets/reps (invalid value is put back with the help text), move up/down, remove with confirm, switch to another plan (asks first), Restore default plan.
- [ ] History: pages load ("Load more"), tapping opens the workout. Exercise page: stats, chart (touch to read a value), table view, form guide with image credits.
- [ ] Progress: weekly volume chart and personal bests; empty state for a new account.
- [ ] Delete account (throwaway only): type DELETE, account and data gone, back at sign-in; signing in again fails.

## Via
- [ ] Compare Via with the web app's Via side by side (light and dark): same face, colours and size.
- [ ] Hi screen: Via lands, text fades in, after ~3 s it moves to the introduction by itself; with "Reduce Motion" on, it waits for a tap and nothing animates.
- [ ] The glide from Hi to the introduction feels calm, not jumpy.

## Known gaps (from the build ledger; not bugs to file)
Skip control and Reset week on Today, Via finish card, add/swap/move/remove exercises inside a workout, reset a workout, add/replace exercise in the plan, huddle ("Build a new plan"), Coach, Nutrition, weekly review, push notifications, offline logging, universal links.

## Launch splash
- [ ] Cold start (development build, not Expo Go): the faint R shows at once, then a warm glow rises, an orange tile blooms, the R is traced in bold, the waypoint dot lights with a ring, then it fades into the app (about 2 s).
- [ ] The hand-over from the native splash to the animated one does not jump or flash (same R, same place), in light and dark.
- [ ] Reduce Motion on: the finished mark shows at once, then a plain fade.
- [ ] Slow network: the finished mark holds until sign-in status is known, and lets go after 8 s at most.
- [ ] Android 12+: note how the system splash icon looks next to the animated one.

## Today and Welcome (revamp)
- [ ] Today: greeting by name (or plain), the progress ring fills on arrival, the week strip shows done / today / planned / rest, the gradient session card, a calm Done card, a Rest day card; pull to refresh; the skeleton shows while loading.
- [ ] Welcome: Hi on the glow, glide to the intro with the three-stop route and the gradient button; each question slides in (from the left when going back); the Continue bar stays pinned and rises above the keyboard; choice cards tick with a light haptic; the review is grouped by section; Done has the glow burst and Go to Today.
- [ ] Both: light and dark, Reduce Motion, largest text size, small phone.
