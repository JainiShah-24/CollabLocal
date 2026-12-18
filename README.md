# CollabLocal — your neighbourhood, one tap away.

CollabLocal is a registration-first hyperlocal marketplace for Vadodara. Customers find trusted neighbourhood vendors, local vendors publish their business with a Google Maps address, and influencers collaborate directly with local businesses at 0% commission.

> **Authentication comes first.** The first and only screen for a visitor is the registration / login page. Nothing else in the app is reachable without OTP verification. There is no guest login, demo login or role-switching bypass.

## Brand & theme

- **Name** — `CollabLocal` with the wordmark `CollabLocal.`
- **Unique logo** — a custom interlocking **C + L monogram** inside a rounded tangerine tile, with a marigold stroke and a mint spark (`src/components/Logo.tsx` + matching favicon in `index.html`).
- **Palette** — deep pine courtyard greens, warm ivory text, tangerine primary, marigold highlights, rose for creators and mint for trust/verification (`tailwind.config.js`, `src/index.css`).
- **Type** — Bricolage Grotesque for display, Instrument Serif italic accents on the auth hero, Plus Jakarta Sans for body.

## Auth-first flow

1. **Open the app** → full-screen auth page with brand story on the left and the auth card on the right.
2. **Register** → pick exactly one role:
   - **Customer** — lands on Discover after OTP.
   - **Local Vendor** — lands on the 3-step vendor registration form (business basics with category dropdown + **Other** custom category → Google Maps address, contact and **flexible AM/PM business-hours slots** → photos/offer/publish). Dashboard and other pages stay locked until published.
   - **Influencer** — lands on the creator registration form (Instagram ID, niche dropdown with **Other** + custom niche, optional **Facebook** and **YouTube** channels, reach, pitch, charges, collab types, categories, add/replace/remove photo). Workspace unlocks after publishing.
3. **Log in** → only mobile numbers that already completed registration can request an OTP. Unknown numbers get *"No account found for this number. Please register first."*
4. **One number = one role** → a number registered as a Local Vendor cannot register again as a Customer or Influencer (and vice versa). Duplicate signup is rejected in local mode, in the Supabase migration (`profiles.phone UNIQUE` + signup check) and in the UI, which offers a one-click switch to Log in. Logging in always restores the number's original role.
5. **Log out** → returns straight to the full-screen auth page. There is no Home page and no Home tab anywhere in the signed-in app.

## Google address for vendors

- Optional **Google Places Autocomplete** when `VITE_GOOGLE_MAPS_API_KEY` is configured (loads the Google Maps JS Places library, captures `place_id`, lat/lng and formatted address).
- Keyless fallback works out of the box: OpenStreetMap Nominatim lookup, manual editing, a live Google Maps embed preview and an **Open in Google Maps** deep link.
- Saved fields: `google_address`, `google_place_id`, `latitude`, `longitude`, `google_maps_url`, `address_source`. Vendor cards, vendor detail, onboarding preview and vendor dashboard all surface the address and map link.

## Role-aware windows

Each signed-in role sees only its own navigation and pages (enforced in the store, header/footer nav, App routing and page-level guards):

| Role | Navigation | Plans page | Notes |
| --- | --- | --- | --- |
| **Customer** | Discover, Dashboard, Plans, Profile | Customer plan switcher only (Pay-per-unlock ↔ ₹29/mo Customer Pass) | Never sees Influencers, Collabs or vendor/influencer plans. |
| **Influencer** | Profile, Dashboard, Local Vendors, Collabs, Plans | Influencer-only plans: Rising Creator (₹0), Creator Pro (₹149/mo), Campaign Studio (₹599/mo) | Cannot open the Influencers directory or see other influencers. Sends requests to vendors from Local Vendors. |
| **Local Vendor** | Dashboard, Profile, Influencers, Collabs, Plans | Vendor-only plans: Community Basic (₹0), Vendor Plus (₹99/mo), Business Growth (₹499/mo) | No Discover tab. Browses influencers and sends requests from Influencers. |

- **Editable profiles** — every role has a dedicated **Profile** page: account name, locality and role-specific details are editable while the OTP-verified mobile number stays read-only forever. Influencers can add/replace/remove their photo, switch niche (including Other + custom), add Facebook/YouTube links, reach, charges and bio. Vendors can add/replace/remove their business photo, edit category (including Other + custom), description and flexible multi-slot AM/PM business hours. Removed photos fall back to an initials/shop placeholder across all cards and dashboards.
- **Collabs page = accepted matches only** — pending requests live in the Dashboard (Incoming / Sent tabs) with Accept / Reject controls. When the receiving side accepts (vendor → influencer or influencer → vendor), the collaboration appears on the **Collabs** page for both sides with both matched profiles side by side. Pending and rejected requests never show there; completed collabs stay listed with their status.

## Run locally

```bash
npm install
npm run dev
```

Open the printed local URL (default `http://localhost:5173`).

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm test            # Vitest (28 tests)
npm run build       # Production build
```

## Environment variables

Create/update `.env` in the project root (see `.env.example`):

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | for cloud mode | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | for cloud mode | Supabase anon/publishable key |
| `VITE_GOOGLE_MAPS_API_KEY` | optional | Enables Google Places Autocomplete for vendor addresses. Without it, keyless address lookup + Google Maps preview/link still work. |

### Google Maps API key (optional)

1. In Google Cloud Console enable **Maps JavaScript API** and **Places API**.
2. Create an API key and restrict it to your web origins (e.g. `http://localhost:5173`).
3. Put it in `.env` as `VITE_GOOGLE_MAPS_API_KEY=...` and restart the dev server.

## Supabase setup (cloud mode)

The app is wired for Supabase directly with the anon key. It probes the RPC `collablocal_backend_status` on load:

- **Probe succeeds** → `backend = 'supabase'`: OTP registration/login and marketplace data sync to Supabase.
- **Probe fails / migration not installed** → silently falls back to `backend = 'local'` using browser `localStorage` (`collablocal_state_v1`) with the same registration-first flow, seeds and Google address features. No error banner is shown.

### Activate cloud mode

The corrected migration is prepared at:

`supabase/migrations/20261215090000_collablocal_backend.sql`

It has **not** been applied to the remote project yet because this environment has no Supabase access token, service-role key or database password. To activate cloud mode:

**Option A — Supabase Dashboard (fastest)**

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Paste the full contents of `supabase/migrations/20261215090000_collablocal_backend.sql` and click **Run**. The script is idempotent and safe to re-run.
3. Reload the app. The footer pill switches from **Local demo mode** to **Supabase cloud**.

**What the corrected migration fixes**

- Creates the base marketplace tables (`vendors`, `collab_posts`, `collab_requests`, `reviews`) with `IF NOT EXISTS` before altering them, so it works even on a fresh project where the old script failed with `relation "public.vendors" does not exist`.
- Normalises legacy `uuid` columns that now store text (`collab_requests.post_id` must accept `'direct'`; `reviews.vendor_id` accepts UUIDs or seed ids) and drops dependent FKs before the type change.
- Adds `created_at` to every marketplace table (lists are ordered by it), and a unique index on `profiles.phone` even if an older `profiles` table existed.
- Guards boolean casts in `collablocal_update_profile` so malformed patches cannot throw.
- Adds `collablocal_delete_account(p_user_id)` for permanent account deletion (deletes the profile row plus linked vendor/creator/collab/review rows) and bumps the status RPC to version 3.
- Adds `collablocal_get_profile(p_user_id)` for refresh-safe session restore (status RPC version 4). Re-run the migration after pulling this update; until then the app falls back to an empty-patch `collablocal_update_profile` call so sessions still restore.
- Recreates unified permissive demo RLS policies + grants for all five marketplace tables.

**Option B — Supabase CLI**

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

### Database tables & RPCs

| Object | Notes |
| --- | --- |
| `profiles` | One registered account per mobile number: `name`, `phone` (unique), `role` (`consumer`/`vendor`/`creator`), `area`, `consumer_pass`, unlocked/saved vendor ids, `vendor_id`, `creator_id`, `profile_complete`. RLS enabled, no direct anon access. |
| `otp_challenges` | Short-lived OTP challenges (hashed code, 5 attempts, 5-minute expiry, single-use). RLS enabled, no direct anon access. |
| `creators` | Influencer profiles with public read/write policies matching the existing marketplace tables, including `facebook`, `youtube` and `plan` (`starter`/`creator_pro`/`campaign`). |
| `vendors` (extended) | Adds `owner_user_id`, `landmark`, `whatsapp`, `verification_level`, `plan`, `vendor_type`, `gallery`, `offers`, `hours` (structured AM/PM slots), `google_address`, `google_place_id`, `latitude`, `longitude`, `google_maps_url`, `address_source`. |
| `collab_posts`, `collab_requests`, `reviews` (extended) | Full two-way collab workflow and mutual review columns. |
| RPCs | `collablocal_backend_status()` (version 4), `collablocal_get_profile(p_user_id)`, `collablocal_send_otp(...)`, `collablocal_verify_otp(...)`, `collablocal_update_profile(...)`, `collablocal_delete_account(p_user_id)` — SECURITY DEFINER, executable by `anon`/`authenticated`. |

### Log out vs delete account

- **Log out** (header icon, mobile menu, footer) is session-only: it clears the current session and returns to the full-screen auth page. The registered account and all data stay intact.
- **Delete account** lives in **Profile → Delete account permanently** (also linked from the footer). It opens the confirmation dialog **“Are you sure you really want to exit?”**
  - **No, stay as it is** closes the dialog and leaves the account, page and data unchanged.
  - **Yes, delete account** permanently removes the registered account entry — and its linked vendor/influencer profile, collab requests, posts and reviews — then returns to the full-screen auth page. In local demo mode this removes the rows from `collablocal_state_v1`; in Supabase mode it calls `collablocal_delete_account`.
- Sessions survive a page refresh: the signed-in account and current page are cached in `collablocal_state_v1`, then re-validated against Supabase on load.

### Collaboration, contact & review rules

- Customers never see collaboration UI (no request buttons, no collab sections), only their own Discover / Dashboard / Plans / Profile experience.
- On the Collabs page only `accepted` and `completed` requests appear, for both request directions, and duplicate request ids are de-duplicated so cards never overlap. Each accepted card has an **End collaboration** button; ending moves the request to `completed` (also available in the Dashboard).
- Vendor phone/contact details stay locked for influencers until a request between that vendor and influencer is `accepted` (or `completed`). Customers keep the normal free/₹9 unlock and Consumer Pass.
- Influencers and vendors can rate/review each other only after a collaboration is `completed`; direct review entry was removed from vendor/influencer profile views. Customers can still review vendors directly from the vendor detail view.

### Demo OTP & demo-mode notes

- No SMS provider is configured. Both local and cloud modes show the generated OTP in an on-screen **Demo SMS** card with an **Autofill code** button. For production, replace `devOtp` in `collablocal_send_otp` with a real SMS/Edge Function (Twilio, MSG91, etc.) and stop returning the code.
- Payments (contact unlocks, Customer Pass, vendor plans) are simulated; no real payment is collected.
- Marketplace tables keep public read/write policies for this hackathon build. Before production, move writes behind Supabase Auth/ownership policies or RPCs. The `collablocal_update_profile` RPC is intentionally callable with the anon key in the same demo model — add real auth/session checks before launch.
- Seed marketplace listings (vendors, creators, briefs, reviews) live in the frontend and are merged with cloud rows; seed records are not login accounts.
- In local mode, **Reset local demo data** in the footer clears registered local accounts and restores seeds.

## FastAPI backend (`backend/`)

A separate Python FastAPI service lives in `backend/`. It talks to Supabase with the **service-role key** (server-side only, in `backend/.env`) and exposes REST endpoints for health, migration status, OTP, vendors, creators, collaboration requests and the accepted-only Collabs filter.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env   # fill SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Swagger docs: `http://127.0.0.1:8000/docs`
- Health (works before Supabase is configured): `http://127.0.0.1:8000/api/health`
- Tests: `cd backend; .\.venv\Scripts\Activate.ps1; pytest -q`

See `backend/README.md` for the full endpoint table. The React frontend does not depend on this service yet; it still runs in local mode or direct Supabase cloud mode.

## Project structure

```
backend/
  app/
    main.py                FastAPI app + all endpoints
    config.py              env settings (backend/.env)
    db.py                  async Supabase REST/RPC client (service-role key)
    schemas.py             Pydantic request models
  tests/test_api.py        pytest suite (TestClient + fake Supabase store)
  requirements.txt         runtime dependencies
  requirements-dev.txt     + pytest
  .env.example             SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CORS_ORIGINS
src/
  App.tsx                  auth gate + role-guarded page rendering (no Home page)
  components/
    AddressPicker.tsx      Google Places autocomplete / keyless lookup / map preview
    BusinessHoursEditor.tsx flexible multi-slot AM/PM hours editor
    Logo.tsx               unique C+L monogram + CollabLocal wordmark
    Shell.tsx              role-specific header + footer for signed-in members
    ui.tsx                 shared UI primitives (incl. PhotoOrFallback)
  lib/
    address.ts             Google Maps URL/embed helpers
    collabs.ts             accepted-only / pending collaboration selectors
    navigation.ts          role navigation windows (ROLE_NAV)
    phone.ts               phone normalization/validation/masking/routing
    seed.ts                public seed marketplace data
    store.ts               Zustand store: accounts, OTP, role page guards, profile edits, plans
    supabase.ts            client, row mappers, RPC + table sync
    *.test.ts              Vitest tests
  pages/
    AuthPage.tsx           first screen: register/login with role + OTP
    OnboardingPage.tsx     vendor 3-step + influencer registration forms
    DiscoverPage.tsx       Local Vendor listing (Customer + Influencer)
    CreatorsPage.tsx       Influencer directory (Local Vendor only)
    CollabsPage.tsx        accepted collaborations with both matched profiles
    DashboardPage.tsx      role dashboards, requests accept/reject, offers, reviews
    PricingPage.tsx        role-filtered plans (Customer / Influencer / Vendor)
    ProfilePage.tsx        editable profile + photo + hours per role
  test/setup.ts            jsdom setup
supabase/migrations/       SQL migrations
```
