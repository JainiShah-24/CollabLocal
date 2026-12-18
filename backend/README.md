# CollabLocal FastAPI backend

Separate Python backend for CollabLocal. It talks to Supabase with the **service-role key**, so that key stays on the server and is never shipped in the React bundle.

## Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env   # then fill SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
```

## Run

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API root: `http://127.0.0.1:8000/`
- Swagger docs: `http://127.0.0.1:8000/docs`
- Health: `http://127.0.0.1:8000/api/health`

> `GET /api/health` and `GET /` work even before Supabase is configured.
> Everything else returns `503` with a clear message until `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set in `backend/.env` and the Supabase migration has been run.

## Run tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pytest -q
```

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service health + whether Supabase is configured |
| `GET` | `/api/backend-status` | Probes Supabase RPC `collablocal_backend_status()` and reports if the migration is installed |
| `POST` | `/api/auth/send-otp` | Wraps `collablocal_send_otp` — `{ phone, purpose: "signup"\|"login", role?, name?, area? }` |
| `POST` | `/api/auth/verify-otp` | Wraps `collablocal_verify_otp` — `{ challenge_id, code }` |
| `DELETE` | `/api/profiles/{user_id}` | Permanent exit: deletes the `profiles` account row plus linked vendor/creator rows, collab requests, posts and reviews (`404` if the account is already gone) |
| `GET` | `/api/vendors` | List vendors (newest first) |
| `POST` | `/api/vendors` | Create a vendor (auto-generates `id` if omitted) |
| `PATCH` | `/api/vendors/{vendor_id}` | Update any vendor fields (e.g. photo, gallery, hours, plan) |
| `GET` | `/api/creators` | List creators / influencers |
| `POST` | `/api/creators` | Create a creator profile |
| `PATCH` | `/api/creators/{creator_id}` | Update any creator fields (photo, socials, niche, plan, …) |
| `GET` | `/api/collab-requests?status=` | List collab requests, optionally filtered by status |
| `POST` | `/api/collab-requests` | Create a collab request (always starts `pending`; direction derived from roles) |
| `POST` | `/api/collab-requests/{id}/accept` | `pending → accepted` |
| `POST` | `/api/collab-requests/{id}/reject` | `pending → rejected` |
| `POST` | `/api/collab-requests/{id}/complete` | `accepted → completed` |
| `GET` | `/api/collabs?role=vendor&profile_id=...&profile_name=...` | Accepted-only collaboration matches for one profile (mirrors the Collabs page filter in `src/lib/collabs.ts`) |

Field names in request/response JSON are the same snake_case names used by the Supabase tables (see `app/schemas.py` and `supabase/migrations/20261215090000_collablocal_backend.sql`).

## Notes

- Collaboration status transitions are enforced server-side: pending → accepted/rejected, accepted → completed (“End collaboration”), and terminal states cannot change (`409` otherwise).
- Contact reveal and review eligibility are enforced by the frontend helpers in `src/lib/collabs.ts`: vendor phone unlocks for an influencer only when a request between them is `accepted`/`completed`, and vendor/influencer reviews are accepted only for a `completed` collab (the backend RPC `collablocal_update_profile` and the FastAPI layer do not expose a public contact/review write path).
- Account deletion from the UI calls the SECURITY DEFINER RPC `collablocal_delete_account(p_user_id)` directly in cloud mode (or removes local demo rows in local mode). `DELETE /api/profiles/{user_id}` is the equivalent server-side endpoint for integrations that prefer the FastAPI layer. Plain **Log out** is session-only and never calls either.
- Refresh-safe sessions: the frontend caches the account id + page in `collablocal_state_v1` and re-validates it on load using `collablocal_get_profile(p_user_id)` (or the empty-patch `collablocal_update_profile` fallback on v3 databases).
- The frontend still works in local demo mode or directly against Supabase via the anon key; this backend is an optional/next-step server layer.
- Demo OTP: `POST /api/auth/send-otp` currently returns `devOtp` because the SQL RPC runs in demo OTP mode. Plug a real SMS provider here or in an Edge Function before production.
