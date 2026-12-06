# Ported from web

Copied from `reforvia/web/src/lib/` at commit `d728164` (2026-12-06), no logic edits:
alternatives, auth, chartMath, dates, huddle, intake, plans, progression, repTarget, rir, skips, steps, types, viaMoments, weekProgress, weekReview, workoutEdit (each with its test).

Tests here use `node:test` (as on web) and run with `node --test`; Jest ignores this folder.
`intake.ts` choices mirror `agent/coach/intake.py`: re-copy them together when either changes.
Edited: coach.ts (copied early because huddle.ts imports its types; `NEXT_PUBLIC_COACH_URL` became `EXPO_PUBLIC_COACH_URL`, the supabase import became `@/data/client`; streaming is Phase 2).
Not copied: morph.ts, push.ts (browser only), workoutBundle.ts, workouts.ts, supabase/.
To check drift: `diff -r` this folder against the web folder.
