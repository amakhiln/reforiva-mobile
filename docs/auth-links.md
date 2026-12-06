# Email links for the mobile app

The app opens `reforvia://auth/confirm?token_hash=…&type=email|recovery` (route `app/auth/confirm.tsx`). It works on any device, as on web.

**Not done, needs the owner:** the email templates in Supabase (and `reforvia/supabase/templates/`) still link to the web app's `/auth/confirm`. Email clients often refuse a custom `reforvia://` link, so the real fix is a universal link / Android app link on a domain you own that opens the app when installed and the web page otherwise. That needs the domain, `associatedDomains` (iOS) and `intentFilters` (Android) in `app.json`, and the `apple-app-site-association` and `assetlinks.json` files. Until then, testing uses the custom scheme: `npx uri-scheme open "reforvia://auth/confirm?token_hash=X&type=recovery" --ios`.
