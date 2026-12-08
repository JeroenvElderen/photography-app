# AtlasLens v0.5.0 — Supabase setup

The app runs in local demo mode when neither public Supabase environment variable is provided. When both are provided, it requires authentication and uses the cloud account rather than demo XP, photos or LensCoins.

## 1. Create a dedicated project
Create a fresh project at https://supabase.com/dashboard (choose a suitable EU region for your audience). Do not use the project of another business or application.

## 2. Install the schema
Open the project's SQL Editor. Copy the complete contents of `supabase/migrations/202612080001_atlaslens_accounts.sql` into a new query and run it once. It is a transactional initial migration, intended for a fresh project; do not rerun it on a populated project.

The schema creates profiles, private photo storage, progress, the LensCoin ledger, likes and bookmarks. RLS and explicit grants prevent authenticated clients from editing another person's private data or directly changing their own XP or coin balance. Published photos and display names are visible to signed-in community members. Signed media URLs are bearer URLs valid for one hour, so anyone given a link can view it until it expires.

Keep email confirmation enabled in Authentication. Configure the Auth Site URL to a real HTTPS page you control; confirmation opens in the browser, then the user returns to the app and signs in manually. Deep links, password reset and self-service account deletion are not yet implemented. Use test users only until these, abuse reporting, moderation, retention/deletion and privacy requirements are addressed.

## 3. Configure and install
In Codespaces, pull the commits, then run:
```bash
npm install
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill
npm run typecheck
npx expo-doctor
```
The dependency manifest has changed; npm install regenerates package-lock.json. Review and commit the updated lockfile before building. Do not commit credentials.

Create an ignored `.env.local` file with your project's URL and **publishable key** (the legacy anon key is also compatible):
```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```
Never put a service-role key, secret key, database password or access token in the mobile client. EXPO_PUBLIC values are bundled into the application; the publishable key is intentionally public and RLS enforces authorization. For TestFlight/EAS, set these same public values in the production EAS environment and ensure the production build profile uses it. Local .env.local is ignored and not guaranteed to be present in cloud builds.

## 4. Verify before TestFlight
- Create two separate confirmed test accounts.
- Confirm each begins at 0 XP and exactly 100 LC, even after signing out and in.
- Publish a photo; verify the object and database row exist, and XP rises by 20. Retry the same storage path and verify it does not award twice.
- Edit display name and bio; sign out and back in; verify persistence.
- Save and like the other test account's photo, then reload.
- Verify a regular authenticated user cannot insert into lenscoin_ledger, update account_progress, or publish another user's storage path.
- Verify demo competition entries do not spend a real wallet balance.
- Verify the photo view works, including horizontal images and expired/failed image URLs; use Sync account to refresh.
- Run TypeScript and Expo Doctor before `npx testflight`.

## Beta scope and limitations
The feed currently loads the most recent 100 photographs. Pagination and dedicated full-history portfolio queries are next. Signed media links are refreshed by sync; token persistence uses the Expo/Supabase AsyncStorage adapter, not an encrypted credential vault. The migration limits publishing to 20 photos per rolling 24-hour period and prevents duplicate storage-path awards, but does not detect duplicate image content or spam. Abandoned uploads require cleanup. Real competition creation, deadlines, voting, entry debits, cancellation refunds, verified awards, public comments, reporting, moderation, and the LensStore are not yet connected. Demo competition previews cannot spend real LC. Do not expose this beta to the general public until production controls are implemented and tested.

References: https://supabase.com/docs/guides/auth/quickstarts/react-native and https://supabase.com/docs/guides/storage/security/access-control
