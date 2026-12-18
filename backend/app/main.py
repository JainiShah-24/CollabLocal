from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import get_settings
from .db import BackendNotConfiguredError, SupabaseREST, SupabaseRequestError
from .schemas import (
    CollabRequestCreate,
    CollabRole,
    CollabStatus,
    CreatorCreate,
    CreatorUpdate,
    OtpSendRequest,
    OtpVerifyRequest,
    VendorCreate,
    VendorUpdate,
)

API_VERSION = "1.0.0"
SERVICE_NAME = "collablocal-api"

_settings = get_settings()

app = FastAPI(
    title="CollabLocal API",
    version=API_VERSION,
    description=(
        "Server-side FastAPI layer for CollabLocal. Uses the Supabase service-role key "
        "from backend/.env; never expose that key to the browser."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# pending -> accepted|rejected; accepted -> completed. Terminal states cannot change.
COLLAB_TRANSITIONS: dict[str, set[str]] = {
    "pending": {"accepted", "rejected"},
    "accepted": {"completed"},
    "completed": set(),
    "rejected": set(),
}


def get_db() -> SupabaseREST:
    settings = get_settings()
    return SupabaseREST(
        settings.supabase_url,
        settings.supabase_service_role_key,
        settings.request_timeout_seconds,
    )


@app.exception_handler(BackendNotConfiguredError)
async def handle_not_configured(_request: Request, exc: BackendNotConfiguredError) -> JSONResponse:
    return JSONResponse(status_code=503, content={"detail": str(exc)})


@app.exception_handler(SupabaseRequestError)
async def handle_supabase_error(_request: Request, exc: SupabaseRequestError) -> JSONResponse:
    return JSONResponse(status_code=502, content={"detail": str(exc)})


# ---------------------------------------------------------------------------
# Service health
# ---------------------------------------------------------------------------


@app.get("/", tags=["service"])
async def root() -> dict[str, Any]:
    return {
        "name": "CollabLocal API",
        "version": API_VERSION,
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health", tags=["service"])
async def health(db: SupabaseREST = Depends(get_db)) -> dict[str, Any]:
    return {
        "ok": True,
        "service": SERVICE_NAME,
        "version": API_VERSION,
        "backend": "supabase" if db.configured else "unconfigured",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/backend-status", tags=["service"])
async def backend_status(db: SupabaseREST = Depends(get_db)) -> dict[str, Any]:
    """Probes the Supabase migration RPC collablocal_backend_status()."""
    if not db.configured:
        return {
            "ok": False,
            "configured": False,
            "backend": "unconfigured",
            "migrationInstalled": False,
            "message": (
                "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env to connect Supabase."
            ),
        }
    try:
        status = await db.rpc("collablocal_backend_status")
    except SupabaseRequestError as exc:
        return {
            "ok": False,
            "configured": True,
            "backend": "supabase",
            "migrationInstalled": False,
            "message": str(exc),
        }
    payload = status if isinstance(status, dict) else {}
    return {
        "ok": bool(payload.get("ok")),
        "configured": True,
        "backend": "supabase",
        "migrationInstalled": bool(payload.get("ok")),
        "rpc": payload,
    }


# ---------------------------------------------------------------------------
# OTP auth (wraps the SECURITY DEFINER RPCs in the Supabase migration)
# ---------------------------------------------------------------------------


@app.post("/api/auth/send-otp", tags=["auth"])
async def send_otp(payload: OtpSendRequest, db: SupabaseREST = Depends(get_db)) -> dict[str, Any]:
    result = await db.rpc(
        "collablocal_send_otp",
        {
            "p_phone": payload.phone,
            "p_purpose": payload.purpose,
            "p_role": payload.role,
            "p_name": payload.name,
            "p_area": payload.area,
        },
    )
    data = result if isinstance(result, dict) else {}
    if not data.get("ok"):
        raise HTTPException(status_code=400, detail=data.get("error") or "Could not send OTP.")
    return data


@app.post("/api/auth/verify-otp", tags=["auth"])
async def verify_otp(payload: OtpVerifyRequest, db: SupabaseREST = Depends(get_db)) -> dict[str, Any]:
    result = await db.rpc(
        "collablocal_verify_otp",
        {
            "p_challenge_id": payload.challenge_id,
            "p_code": payload.code,
        },
    )
    data = result if isinstance(result, dict) else {}
    if not data.get("ok"):
        raise HTTPException(status_code=400, detail=data.get("error") or "Could not verify OTP.")
    return data


# ---------------------------------------------------------------------------
# Permanent exit: delete a registered account + everything linked to it
# ---------------------------------------------------------------------------


@app.delete("/api/profiles/{user_id}", tags=["profiles"])
async def delete_profile(user_id: str, db: SupabaseREST = Depends(get_db)) -> dict[str, Any]:
    """Deletes the account row from ``profiles`` plus linked vendor/creator data.

    Mirrors the SECURITY DEFINER RPC ``collablocal_delete_account`` used directly
    by the React app, but runs with the server-side service-role key.
    """
    profile = await db.get_by_id("profiles", user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Account not found.")

    vendor_id = str(profile.get("vendor_id") or "")
    creator_id = str(profile.get("creator_id") or "")
    # Also collect rows owned by this user even if profiles.vendor_id / creator_id
    # was never linked, so collab/review cleanup cannot leave orphans behind.
    owned_vendors = await db.select("vendors", filters={"owner_user_id": f"eq.{user_id}"})
    owned_creators = await db.select("creators", filters={"owner_user_id": f"eq.{user_id}"})
    linked_ids = {vendor_id, creator_id}
    linked_ids.update(str(row.get("id")) for row in owned_vendors if row.get("id"))
    linked_ids.update(str(row.get("id")) for row in owned_creators if row.get("id"))
    linked_ids.discard("")
    profile_ids = sorted(linked_ids)
    deleted: dict[str, int] = {
        "vendors": 0,
        "creators": 0,
        "collab_requests": 0,
        "collab_posts": 0,
        "reviews": 0,
        "profiles": 0,
    }

    if profile_ids:
        in_list = f"({','.join(profile_ids)})"
        removed = await db.delete_where(
            "collab_requests",
            {"or": f"(from_id.in.{in_list},to_id.in.{in_list})"},
        )
        deleted["collab_requests"] += len(removed)
        removed = await db.delete_where("reviews", {"target_id": f"in.{in_list}"})
        deleted["reviews"] += len(removed)

    removed = await db.delete_where("collab_posts", {"posted_by_id": f"eq.{user_id}"})
    deleted["collab_posts"] += len(removed)

    for table, profile_id, key in (
        ("vendors", vendor_id, "vendors"),
        ("creators", creator_id, "creators"),
    ):
        if profile_id:
            deleted[key] += len(await db.delete_where(table, {"id": f"eq.{profile_id}"}))
        deleted[key] += len(await db.delete_where(table, {"owner_user_id": f"eq.{user_id}"}))

    deleted["profiles"] += len(await db.delete_where("profiles", {"id": f"eq.{user_id}"}))
    return {"ok": True, "deleted": deleted}


# ---------------------------------------------------------------------------
# Vendors
# ---------------------------------------------------------------------------


@app.get("/api/vendors", tags=["vendors"])
async def list_vendors(db: SupabaseREST = Depends(get_db)) -> list[dict[str, Any]]:
    return await db.select("vendors", order="created_at.desc")


@app.post("/api/vendors", status_code=201, tags=["vendors"])
async def create_vendor(payload: VendorCreate, db: SupabaseREST = Depends(get_db)) -> dict[str, Any]:
    row = payload.model_dump(exclude_none=True)
    row.setdefault("id", str(uuid.uuid4()))
    created = await db.insert("vendors", row)
    return created[0] if created else row


@app.patch("/api/vendors/{vendor_id}", tags=["vendors"])
async def update_vendor(
    vendor_id: str, payload: VendorUpdate, db: SupabaseREST = Depends(get_db)
) -> dict[str, Any]:
    patch = payload.model_dump(exclude_unset=True)
    if not patch:
        raise HTTPException(status_code=400, detail="No fields to update.")
    updated = await db.update("vendors", vendor_id, patch)
    if not updated:
        raise HTTPException(status_code=404, detail="Vendor not found.")
    return updated[0]


# ---------------------------------------------------------------------------
# Creators / influencers
# ---------------------------------------------------------------------------


@app.get("/api/creators", tags=["creators"])
async def list_creators(db: SupabaseREST = Depends(get_db)) -> list[dict[str, Any]]:
    return await db.select("creators", order="created_at.desc")


@app.post("/api/creators", status_code=201, tags=["creators"])
async def create_creator(payload: CreatorCreate, db: SupabaseREST = Depends(get_db)) -> dict[str, Any]:
    row = payload.model_dump(exclude_none=True)
    row.setdefault("id", str(uuid.uuid4()))
    created = await db.insert("creators", row)
    return created[0] if created else row


@app.patch("/api/creators/{creator_id}", tags=["creators"])
async def update_creator(
    creator_id: str, payload: CreatorUpdate, db: SupabaseREST = Depends(get_db)
) -> dict[str, Any]:
    patch = payload.model_dump(exclude_unset=True)
    if not patch:
        raise HTTPException(status_code=400, detail="No fields to update.")
    updated = await db.update("creators", creator_id, patch)
    if not updated:
        raise HTTPException(status_code=404, detail="Creator not found.")
    return updated[0]


# ---------------------------------------------------------------------------
# Collaboration requests + accepted-only Collabs view
# ---------------------------------------------------------------------------


@app.get("/api/collab-requests", tags=["collabs"])
async def list_collab_requests(
    status: CollabStatus | None = None,
    db: SupabaseREST = Depends(get_db),
) -> list[dict[str, Any]]:
    filters = {"status": f"eq.{status}"} if status else None
    return await db.select("collab_requests", filters=filters, order="created_at.desc")


@app.post("/api/collab-requests", status_code=201, tags=["collabs"])
async def create_collab_request(
    payload: CollabRequestCreate, db: SupabaseREST = Depends(get_db)
) -> dict[str, Any]:
    direction = payload.direction or (
        "vendor_to_creator" if payload.from_role == "vendor" else "creator_to_vendor"
    )
    row: dict[str, Any] = {
        "id": str(uuid.uuid4()),
        "post_id": payload.post_id,
        "direction": direction,
        "from_id": payload.from_id,
        "from_name": payload.from_name,
        "from_role": payload.from_role,
        "to_id": payload.to_id,
        "to_name": payload.to_name,
        "to_role": payload.to_role,
        "collab_type": payload.collab_type,
        "budget_or_offer": payload.budget_or_offer,
        "message": payload.message,
        # New requests always start pending; only the receiving side may accept/reject.
        "status": "pending",
        "vendor_reviewed": False,
        "creator_reviewed": False,
    }
    created = await db.insert("collab_requests", row)
    return created[0] if created else row


async def _transition_collab(
    request_id: str, target_status: str, db: SupabaseREST
) -> dict[str, Any]:
    current = await db.get_by_id("collab_requests", request_id)
    if not current:
        raise HTTPException(status_code=404, detail="Collaboration request not found.")
    current_status = str(current.get("status") or "pending")
    if target_status not in COLLAB_TRANSITIONS.get(current_status, set()):
        raise HTTPException(
            status_code=409,
            detail=f"Cannot move collaboration from '{current_status}' to '{target_status}'.",
        )
    updated = await db.update("collab_requests", request_id, {"status": target_status})
    if not updated:
        raise HTTPException(status_code=404, detail="Collaboration request not found.")
    return updated[0]


@app.post("/api/collab-requests/{request_id}/accept", tags=["collabs"])
async def accept_collab_request(
    request_id: str, db: SupabaseREST = Depends(get_db)
) -> dict[str, Any]:
    return await _transition_collab(request_id, "accepted", db)


@app.post("/api/collab-requests/{request_id}/reject", tags=["collabs"])
async def reject_collab_request(
    request_id: str, db: SupabaseREST = Depends(get_db)
) -> dict[str, Any]:
    return await _transition_collab(request_id, "rejected", db)


@app.post("/api/collab-requests/{request_id}/complete", tags=["collabs"])
async def complete_collab_request(
    request_id: str, db: SupabaseREST = Depends(get_db)
) -> dict[str, Any]:
    return await _transition_collab(request_id, "completed", db)


@app.get("/api/collabs", tags=["collabs"])
async def list_accepted_collabs(
    role: CollabRole = Query(..., description="Profile role: vendor or creator"),
    profile_id: str = Query(..., description="Vendor id or creator id"),
    profile_name: str | None = Query(None, description="Optional fallback name match"),
    db: SupabaseREST = Depends(get_db),
) -> list[dict[str, Any]]:
    """Accepted-only collabs, matching src/lib/collabs.ts acceptedCollabsForProfile."""
    requests = await db.select("collab_requests", order="created_at.desc")

    def matches(party_role: Any, party_id: Any, party_name: Any) -> bool:
        if party_role != role:
            return False
        if str(party_id or "") == profile_id:
            return True
        return bool(profile_name) and str(party_name or "") == profile_name

    return [
        request
        for request in requests
        if request.get("status") in ("accepted", "completed")
        and (
            matches(request.get("from_role"), request.get("from_id"), request.get("from_name"))
            or matches(request.get("to_role"), request.get("to_id"), request.get("to_name"))
        )
    ]


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
