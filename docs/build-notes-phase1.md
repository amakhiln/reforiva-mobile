# Phase 1 build notes

Decisions made while building the core app (plan: `plans/2026-12-06-core-app.md`), each with what it costs if wrong. Written from the build ledger.

## Rulings

- Ruling: work on main of a brand-new repo (no worktree) — repo had no history, owner chose native — cost: none.
- Task 2: Ruling: node:test files kept as-is (web uses node:test; no logic edits), test script = node --test src/lib + jest; coach.ts copied early with 2 import/env edits and a first src/data/client.ts, because huddle.ts imports coach types — cost: Task 3 must extend client.ts, not recreate
- Task 5: Ruling: universal links and email-template change deferred (no domain yet); custom scheme reforvia:// only, documented in docs/auth-links.md — cost: emails still open the web app until the owner sets a domain
- Task 5: Ruling: screens live in src/ui/auth with one-line route files in app/, because test files inside app/ become routes
- Task 6: Ruling: migration committed on branch delete-my-account in reforvia (not pushed, not merged, not applied) — owner applies; cost: delete button errors until 0032 is applied
- Task 7: Ruling: gate tests live in src/auth/gate.test.ts and src/ui/shell/AppGate.test.tsx (not app/_layout.test.tsx — files in app/ become routes); gate.test was written together with gate.ts, then mutation-checked (a broken rule fails) instead of watched RED — cost: weaker TDD evidence for that one file
- Task 8: Ruling: Today shows week progress as a text+bar (not the web Dial), and defers the skip control, Reset week, Via finish card and huddle offer (Phase 2) — cost: no way to mark a session skipped from the app yet; add as a follow-up task before launch
- Task 9: Ruling: deferred from the web workout screen — add exercise, swap/move/remove/retarget an exercise (ExerciseEditor), reset workout, Via finish summary, form guide — cost: those are web-only until a follow-up task; core logging, RIR, rest timer, notes, finish work
- Task 9: Ruling: RIR "clipping at font scale 2.0" is covered by maxFontSizeMultiplier=1.3 on the RIR labels (asserted in a test), not by a layout measurement; the real check is in Task 15's QA checklist — cost: unverified on a real device
- Task 9: Ruling: rest timer is in-app only (no local notification), as the plan said — cost: no alert if the app is backgrounded
- Task 10: Ruling: add-exercise and replace-exercise on the plan deferred (they need the exercise picker; Task 11 adds the exercise library views, a follow-up adds the picker) — cost: plan edits are sets, reps, order and remove only; Build-a-new-plan (huddle) is Phase 2
- Task 11: Ruling: exercise screen has stats and sessions but no trend chart yet — Task 12 adds LineChart and puts it on both screens; videos open in the system browser (no in-app video) — cost: none beyond that
- Task 12: Ruling: exercise-screen chart table pairs each point to its sets by date label (two sessions on one date would mismatch) — cost: cosmetic in the table only
- Task 13: Ruling: used the official @blobatar/react-native adapter instead of path (a) or (b) — it exists, is version-locked and renders the same elements; visual comparison against web not done (QA task)
- Task 13: Ruling: used the official @blobatar/react-native adapter instead of path (a) or (b) — it exists, is version-locked and renders the same elements; visual comparison against web not done (QA task). Also set jest testTimeout 20000: a cold transform cache made four screen tests time out at 5s (they passed warm)
- Task 14: Ruling: one question per screen (not a chat thread) because Phase 1 has no agent calls: no typed messages to Via, no "I heard X, save it?" offers, no past-answer bubbles (Review lets you edit any answer) — cost: less conversational than the web; Phase 2 can add the chat
- Task 14: Ruling: Via glides from the Hi screen to the intro with a Reanimated layout transition plus scale (no shared-element view transition on RN); the 3200 ms hold and reduced-motion fallback are kept — cost: unverified on a device; the real feel needs the QA pass
- Task 14: Ruling: tests for hooks/data were written alongside the code rather than watched RED first for intake data (module-missing was the only RED); the SetupScreen tests were RED first
- Task 15: Ruling: simulator/emulator run NOT done — this machine has no Xcode (no simctl) and no Android SDK. Done instead: tests, tsc, lint and `expo export --platform ios` (the whole route tree and Via bundle compile). docs/qa-checklist.md lists everything a person must walk — cost: nothing was seen running on a screen; bundle ids unset

- Final: self-review (no independent reviewer was dispatched). It found one real bug, fixed test-first: after setup finished, the app gate still held the old "not set up" status and would have sent the user back to Welcome in a loop. `announceSetup` now tells the gate the new status as soon as it is saved. Test: `AppGate.test.tsx`, "after setup finishes…".

## Deferred (not built in Phase 1)
Skip control and Reset week on Today; Via finish card; add/swap/move/remove exercise inside a workout; reset a workout; add/replace exercise in the plan; typed chat with Via and the "I heard X, save it?" offers; huddle, Coach, Nutrition, weekly review, push (all Phase 2); offline logging; universal links; bundle ids.

## Not verified
Nothing has run on a simulator or phone (no Xcode or Android SDK on the build machine). `docs/qa-checklist.md` is the list to walk. Also unverified: migration `0032` applied to the real database, the Supabase email templates for the app link, Via beside the web Via, the Hi→intro glide on a device.
