# Myjp backend setup

Use a dedicated Myjp staging project and a separate Myjp production project. Confirm the project reference in the dashboard before running commands. The existing static desk runs without credentials. The build copies the pinned Supabase SDK to the same origin.

## Configure staging

1. On a Myjp project with email/password Auth enabled, set the Auth site URL and confirmation redirect allowlist to the staging HTTPS origin. Configure the project's email sender for hosted confirmation emails. The local test stack used email autoconfirm.
2. Apply `migrations/20261202205000_account_desk.sql` using the Supabase migration workflow against that project. The migration requires the standard Auth schema, `anon`, `authenticated`, and `service_role`. Enable the Data API for the public schema. All user-facing tables have RLS and explicit grants. Browser writes use the signed-in user's JWT.
3. Generate a fresh EC P-256 VAPID key pair using Web Crypto or a trusted VAPID key generator. The private key format for the function is a JSON Web Key with `kty`, `crv`, `x`, `y`, and `d`. The public key format for the browser and function is base64url of the 65-byte uncompressed EC point. Keep private material in the project's secret manager.
4. Set the function secrets `MYJP_VAPID_PRIVATE_JWK`, `MYJP_VAPID_PUBLIC`, `MYJP_VAPID_SUBJECT` (an administrator mailto URI), and `MYJP_CRON_SECRET` (at least 32 random bytes encoded as text). The worker uses the platform-provided server-only `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_URL`.
5. Deploy the function `myjp-reminders` to the staging reference. Its `verify_jwt = false` setting allows the scheduler's own bearer credential. The handler checks that secret before querying any data. In Supabase Vault, create `myjp_project_url` with the exact staging project URL and `myjp_cron_secret` with the same scheduler credential. Run `schedule.sql` as the project administrator to install the named minute job. Monitor Cron and Edge Function logs. To stop scheduling, run `select cron.unschedule('myjp-daily-reminders');`.
6. Set the static site's build variables `MYJP_SUPABASE_URL`, `MYJP_PUBLISHABLE_KEY` and `MYJP_VAPID_PUBLIC`. Run `npm ci && npm run build` and serve `public/`. The generated browser config contains only those three values. An empty config keeps the desk local. Use HTTPS or loopback for service workers.
7. Check Home → Study account. Sign in, import guest history once, log study, and sign in on another device. Under Study account enable push on a supported device. The reminder time comes from the desk's bell. Close every Myjp tab before the scheduled minute and check the OS notification. Repeat with ten minutes already synced, with push disabled, and after sign-out. Test on each supported OS. iOS users may need to install the site on the Home Screen before their browser exposes PushManager.
8. After staging acceptance and production authorization, repeat with separate production project references, origins, Vault entries, VAPID credentials and scheduler secret. Never copy staging account data. Deploy the migration and function before enabling the browser integration. To fall back to the local app, disable Cron and build with the three public variables unset. Retain the backend and local data.

## Data and delivery behavior

Account state and offline operations are cached per project and account on this browser. Signed-out users see the guest desk. Import is explicit and preserves the original local record. Guest daily totals become dated import records because historical session boundaries are unavailable. Later saved study durations have individual stable IDs. Field-level updates and operation receipts support retries and independent edits from multiple devices. A later synced edit wins if two devices change the same field. Timer starts belong to one device. Name, stage, goals, checklist items, lesson progress and reminder time sync across devices.

A push subscription opts in one device. Time and schedule zone belong to the account. Enabling push sets the schedule zone to that device's IANA time zone. Opening an enrolled device after its zone changes updates the schedule on its next sync. Disable removes the device registration. Sign-out first removes push registration on an enrolled device, which requires connectivity. Study edits made offline stay queued in that account's cache.

The worker sends a payload-free, VAPID-authenticated request. The browser supplies the fixed reminder text. Only supported provider routes at Google FCM, Mozilla and Apple are accepted; redirects are never followed. The scheduler claims each endpoint and local date at most once, with a ten-minute catch-up window. A transient send failure releases the claim for retry. A crash after claiming can miss one alert, and an ambiguous provider response can duplicate a delivery attempt. The service worker uses a stable notification tag. The server suppresses delivery at 600,000 synced milliseconds on that study day. Offline work is visible to the scheduler after sync. The calendar export remains available for other browsers.

## Verification

With a disposable local Supabase stack and the migration applied, build the static site with that stack's URL and publishable key. Serve it on loopback. Python browser tests use Playwright and Chromium. Use dedicated test accounts.

```sh
npm ci && npm run build
node --test tests/web_push.mjs
deno test --allow-env tests/edge_auth.ts
deno check supabase/functions/myjp-reminders/index.ts
psql "$MYJP_LOCAL_TEST_DATABASE_URL" -f tests/backend.sql
MYJP_URL=http://localhost:4301 python tests/account_sync.py
MYJP_URL=http://localhost:4301 python tests/worker_push.py
```

The SQL test uses a transaction and rolls back. The account test creates local disposable users. With a public VAPID build value, it also exercises enable, disable and sign-out cleanup using an emulated browser subscription against the real database. The worker test injects a browser event with the Myjp tabs closed. A hosted staging run is required to verify Vault, Cron, function deployment, a real push-provider subscription, and delivery to a physical device. Supabase documents [password Auth](https://supabase.com/docs/guides/auth/passwords), [API keys](https://supabase.com/docs/guides/getting-started/api-keys), and [scheduled Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions).
