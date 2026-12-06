# Reforvia mobile app: design

Status: draft for owner approval. Date: 2026-12-06.

## Intent and why

Reforvia is a personal workout tracker (Next.js PWA in `reforvia/web`, FastAPI + LangGraph agent in `reforvia/agent`, Supabase). The owner wants a proper store app to **sell**: logging is free, the AI (Coach chat, plan huddle, weekly review) is a paid subscription. The mobile app becomes the main product; the web app is kept running but no longer the focus.

## Goals

- iOS and Android app, built with Expo (React Native) and TypeScript.
- Feature parity with the PWA for logging, plan, history and progress, setup (Via intake), password reset.
- Free tier: all logging. Paid tier: Coach, Nutrition, plan huddle, weekly review, push.
- Subscriptions through the stores, handled by RevenueCat; entitlements enforced on the server.
- Store-ready: account deletion, privacy policy, health and AI disclosures.

## Non-goals (v1)

- Offline logging (owner chose online-only, "C"). The outbox idea stays a later option.
- Web purchases. Subscriptions are store-only; the web app stays free or invite-only.
- A shared package with the web app.
- A rewrite of the backend.

## Anti-goals

- Selling plans before the exercise tags and plan rules (`pool.py`, `week.py`) have had a qualified trainer review.
- Shipping content whose license does not allow commercial use.

## Constraints

- Backend unchanged in shape: Supabase auth, RLS (`user_id = (select auth.uid())`), RPCs; the agent on Render with the user's JWT. Never edit applied migrations; add new numbered ones.
- Agents never write plan or log data: propose, approve, apply (see `reforvia/CLAUDE.md`).
- `SUPABASE_SECRET_KEY` never reaches the app.
- Expo SDK: current stable (npm shows `expo` 58.1.1 on 2026-12-06). Pin it and check each library against it.
- Kilograms everywhere. Dark and light themes.

## Approaches considered

Client technology:
- **Expo / React Native (chosen by owner).** Reuses the TypeScript logic and Supabase JS; one codebase for both stores.
- Flutter: rewrite all logic in Dart, lose the existing tests.
- Native Swift and Kotlin: best feel, two codebases.
- Capacitor around the web app: fastest, still a webview.

Offline: outbox over SQLite (A), local-first engine (B), **online-only (C, chosen)**. C is the smallest start; the Sunday review, huddle and Coach already need the network.

Code sharing: **copy `web/src/lib` once and let it diverge (A, chosen)** versus a shared package (B). Mobile is the main product, so drift is acceptable. Recon: of ~40 files in `web/src/lib`, only `morph.ts` (browser view transitions) and `push.ts` (web push) use browser APIs; the rest are plain TypeScript with tests and can be copied. `coach.ts` uses `fetch` with a streaming reader, which needs Expo's streaming fetch on device.

## Decisions

1. **Order of work**
   1. Core app: auth (email and password, reset, account deletion), Today, workout logging with per-set RIR, plan and plan switching, history, progress, setup with Via.
   2. AI and paywall: Coach chat (SSE), huddle, weekly review, push (Expo notifications replaces web push), RevenueCat, entitlements and quotas on the agent.
   3. Launch prep: privacy policy, terms, data-safety forms, license review, trainer review, TestFlight and Play internal testing, submission.
2. **Navigation and structure:** Expo Router. Ported logic in `src/lib/`; screens in `app/`.
3. **Via:** the web app uses `blobatar` (2.7.0). Check whether it can render to SVG for `react-native-svg`; if not, port the drawing. Motion with Reanimated, replacing view transitions. Respect reduced motion.
4. **Entitlements:** RevenueCat is the source for purchases; a server-side `entitlements` record (written from RevenueCat webhooks) is what the agent and any paid RPC check. The client never gates alone. Free users get a clear paywall, not an error.
5. **Cost control:** the existing daily limits (`HUDDLE_DAILY_LIMIT`, Coach message limit) become per-tier quotas.
6. **Auth:** Supabase email and password, as on web, with the `token_hash` links for confirm and reset opened through universal links or a deep link.

## Risks and checks before launch

- **Licenses:** wger exercise library (CC-BY-SA, attribution and share-alike) and IFCT 2017 food data. Verify commercial use and obligations first; this may force content changes. Not yet verified.
- **Trainer review** of `pool.py` and `week.py` (see `reforvia/CLAUDE.md`).
- **Store rules:** Apple account deletion, privacy labels, health data; Google data safety; AI-generated content disclosure; no medical claims. Fees: 15 to 30%. Accounts: $99 per year (Apple), $25 once (Google).
- **Hosting:** Render and Supabase free tiers (cold starts, limits) are not enough for paying users.
- **Library fit:** confirm each Expo library against the pinned SDK before adopting it.

## Left to the builder

Folder layout details, UI component library choice, state management and data fetching approach, test setup (Jest and React Native Testing Library), EAS build profiles, and the exact RevenueCat product and entitlement names.

## Open questions for the owner

- Pricing and trial length (needed before the paywall task, not before step 1).
- Name and bundle ids for the stores.
- Is a fresh start acceptable for existing web users' data, or must their accounts carry over unchanged (they should: same Supabase project)?
