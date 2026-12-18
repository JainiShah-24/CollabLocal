from __future__ import annotations

from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.db import SupabaseREST, SupabaseRequestError
from app.main import app, get_db


class FakeDB:
    configured = True

    def __init__(self) -> None:
        self.vendors: list[dict[str, Any]] = []
        self.creators: list[dict[str, Any]] = []
        self.requests: dict[str, dict[str, Any]] = {}
        self.profiles: dict[str, dict[str, Any]] = {}
        self.posts: list[dict[str, Any]] = []
        self.reviews: list[dict[str, Any]] = []
        self.rpc_calls: list[tuple[str, dict[str, Any] | None]] = []
        self.status_error: str | None = None

    async def rpc(self, fn_name: str, params: dict[str, Any] | None = None) -> Any:
        self.rpc_calls.append((fn_name, params))
        if fn_name == "collablocal_backend_status":
            if self.status_error:
                raise SupabaseRequestError(self.status_error, status_code=404)
            return {"ok": True, "version": 4, "otpMode": "demo"}
        if fn_name == "collablocal_send_otp":
            return {"ok": True, "challengeId": "ch-1", "devOtp": "123456"}
        if fn_name == "collablocal_verify_otp":
            return {"ok": True, "account": {"id": "u-1", "name": "Priya", "role": "consumer"}}
        return {"ok": True}

    async def select(
        self,
        table: str,
        *,
        filters: dict[str, str] | None = None,
        order: str | None = None,
        limit: int | None = None,
    ) -> list[dict[str, Any]]:
        if table == "vendors":
            items = list(self.vendors)
            if filters and "owner_user_id" in filters:
                target = filters["owner_user_id"].split("eq.", 1)[1]
                items = [v for v in items if str(v.get("owner_user_id") or "") == target]
            return items
        if table == "creators":
            items = list(self.creators)
            if filters and "owner_user_id" in filters:
                target = filters["owner_user_id"].split("eq.", 1)[1]
                items = [c for c in items if str(c.get("owner_user_id") or "") == target]
            return items
        if table == "collab_requests":
            items = list(self.requests.values())
            if filters and "status" in filters:
                status = filters["status"].split(".", 1)[1]
                items = [item for item in items if item.get("status") == status]
            return items
        return []

    async def insert(self, table: str, row: dict[str, Any]) -> list[dict[str, Any]]:
        if table == "vendors":
            self.vendors.append(row)
            return [row]
        if table == "creators":
            self.creators.append(row)
            return [row]
        if table == "collab_requests":
            self.requests[row["id"]] = row
            return [row]
        return [row]

    async def update(self, table: str, row_id: str, patch: dict[str, Any]) -> list[dict[str, Any]]:
        if table == "collab_requests" and row_id in self.requests:
            self.requests[row_id].update(patch)
            return [self.requests[row_id]]
        if table == "vendors":
            for vendor in self.vendors:
                if vendor.get("id") == row_id:
                    vendor.update(patch)
                    return [vendor]
        if table == "creators":
            for creator in self.creators:
                if creator.get("id") == row_id:
                    creator.update(patch)
                    return [creator]
        return []

    async def get_by_id(self, table: str, row_id: str) -> dict[str, Any] | None:
        if table == "collab_requests":
            return self.requests.get(row_id)
        if table == "profiles":
            return self.profiles.get(row_id)
        return None

    async def delete_where(self, table: str, filters: dict[str, str]) -> list[dict[str, Any]]:
        def eq_id(value: str) -> str:
            return value.split("eq.", 1)[1]

        def in_ids(value: str) -> list[str]:
            return value.split("in.(", 1)[1].rstrip(")").split(",")

        if table == "profiles":
            row = self.profiles.pop(eq_id(filters["id"]), None)
            return [row] if row else []
        if table == "collab_requests":
            ids = in_ids(filters["or"].split(",", 1)[0])
            removed = [
                row
                for key, row in list(self.requests.items())
                if row.get("from_id") in ids or row.get("to_id") in ids
            ]
            for row in removed:
                self.requests.pop(row["id"], None)
            return removed
        if table == "vendors":
            before = len(self.vendors)
            if "or" in filters:
                return []
            if "id" in filters:
                target = eq_id(filters["id"])
                self.vendors = [v for v in self.vendors if v.get("id") != target]
            elif "owner_user_id" in filters:
                target = eq_id(filters["owner_user_id"])
                self.vendors = [v for v in self.vendors if v.get("owner_user_id") != target]
            return self.vendors[: max(0, before - len(self.vendors))]
        if table == "creators":
            before = len(self.creators)
            if "id" in filters:
                target = eq_id(filters["id"])
                self.creators = [c for c in self.creators if c.get("id") != target]
            elif "owner_user_id" in filters:
                target = eq_id(filters["owner_user_id"])
                self.creators = [c for c in self.creators if c.get("owner_user_id") != target]
            return self.creators[: max(0, before - len(self.creators))]
        if table == "collab_posts":
            target = eq_id(filters["posted_by_id"])
            removed = [p for p in self.posts if p.get("posted_by_id") == target]
            self.posts = [p for p in self.posts if p.get("posted_by_id") != target]
            return removed
        if table == "reviews":
            ids = in_ids(filters["target_id"])
            removed = [r for r in self.reviews if r.get("target_id") in ids]
            self.reviews = [r for r in self.reviews if r.get("target_id") not in ids]
            return removed
        return []


@pytest.fixture()
def fake_db() -> FakeDB:
    db = FakeDB()
    app.dependency_overrides[get_db] = lambda: db
    yield db
    app.dependency_overrides.clear()


@pytest.fixture()
def unconfigured_db() -> SupabaseREST:
    db = SupabaseREST("", "")
    app.dependency_overrides[get_db] = lambda: db
    yield db
    app.dependency_overrides.clear()


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


def test_health_works_without_supabase_config(client: TestClient, unconfigured_db: SupabaseREST) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is True
    assert body["service"] == "collablocal-api"
    assert body["backend"] == "unconfigured"


def test_marketplace_endpoint_returns_503_when_not_configured(
    client: TestClient, unconfigured_db: SupabaseREST
) -> None:
    response = client.get("/api/vendors")
    assert response.status_code == 503
    assert "SUPABASE_URL" in response.json()["detail"]


def test_backend_status_reports_completed_or_missing_migration(
    client: TestClient, fake_db: FakeDB
) -> None:
    ok = client.get("/api/backend-status")
    assert ok.status_code == 200
    assert ok.json()["migrationInstalled"] is True
    assert ok.json()["rpc"]["version"] == 4

    fake_db.status_error = "Could not find the function public.collablocal_backend_status"
    missing = client.get("/api/backend-status")
    assert missing.status_code == 200
    assert missing.json()["ok"] is False
    assert missing.json()["migrationInstalled"] is False


def test_send_otp_wraps_supabase_rpc(client: TestClient, fake_db: FakeDB) -> None:
    response = client.post(
        "/api/auth/send-otp",
        json={
            "phone": "9811100001",
            "purpose": "signup",
            "role": "consumer",
            "name": "Priya Mehta",
            "area": "Alkapuri",
        },
    )
    assert response.status_code == 200
    assert response.json()["devOtp"] == "123456"
    fn_name, params = fake_db.rpc_calls[-1]
    assert fn_name == "collablocal_send_otp"
    assert params == {
        "p_phone": "9811100001",
        "p_purpose": "signup",
        "p_role": "consumer",
        "p_name": "Priya Mehta",
        "p_area": "Alkapuri",
    }


def test_verify_otp_wraps_supabase_rpc(client: TestClient, fake_db: FakeDB) -> None:
    response = client.post("/api/auth/verify-otp", json={"challenge_id": "ch-1", "code": "123456"})
    assert response.status_code == 200
    assert response.json()["account"]["name"] == "Priya"
    fn_name, params = fake_db.rpc_calls[-1]
    assert fn_name == "collablocal_verify_otp"
    assert params == {"p_challenge_id": "ch-1", "p_code": "123456"}


def test_create_and_patch_vendor(client: TestClient, fake_db: FakeDB) -> None:
    created = client.post(
        "/api/vendors",
        json={
            "name": "Meena Pet Care",
            "category": "Pet Grooming",
            "area": "Gotri",
            "phone": "9811100002",
            "hours": [
                {
                    "fromHour": "9",
                    "fromMinute": "00",
                    "fromPeriod": "AM",
                    "toHour": "1",
                    "toMinute": "00",
                    "toPeriod": "PM",
                }
            ],
        },
    )
    assert created.status_code == 201
    vendor = created.json()
    assert vendor["id"]
    assert vendor["name"] == "Meena Pet Care"
    assert vendor["plan"] == "free"

    patched = client.patch(
        f"/api/vendors/{vendor['id']}",
        json={"image": "", "gallery": [], "plan": "plus"},
    )
    assert patched.status_code == 200
    assert patched.json()["image"] == ""
    assert patched.json()["plan"] == "plus"

    missing = client.patch("/api/vendors/does-not-exist", json={"image": ""})
    assert missing.status_code == 404


def test_create_creator_rejects_unknown_fields(client: TestClient, fake_db: FakeDB) -> None:
    response = client.post(
        "/api/creators",
        json={"name": "Riya Creator", "niche": "Pet & Lifestyle Vlogger", "unknown": True},
    )
    assert response.status_code == 422


def test_collab_request_accept_moves_to_collabs_and_enforces_transitions(
    client: TestClient, fake_db: FakeDB
) -> None:
    created = client.post(
        "/api/collab-requests",
        json={
            "from_id": "v-1",
            "from_name": "Meena Pet Care",
            "from_role": "vendor",
            "to_id": "c-1",
            "to_name": "Riya Creator",
            "to_role": "creator",
            "collab_type": "Barter",
            "message": "Would love to collaborate.",
        },
    )
    assert created.status_code == 201
    collab = created.json()
    assert collab["status"] == "pending"
    assert collab["direction"] == "vendor_to_creator"

    # Pending requests never appear on the accepted-only Collabs endpoint.
    assert client.get("/api/collabs", params={"role": "creator", "profile_id": "c-1"}).json() == []

    accepted = client.post(f"/api/collab-requests/{collab['id']}/accept")
    assert accepted.status_code == 200
    assert accepted.json()["status"] == "accepted"

    creator_collabs = client.get(
        "/api/collabs", params={"role": "creator", "profile_id": "c-1"}
    ).json()
    vendor_collabs = client.get(
        "/api/collabs", params={"role": "vendor", "profile_id": "v-1"}
    ).json()
    assert len(creator_collabs) == 1
    assert len(vendor_collabs) == 1
    assert client.get("/api/collabs", params={"role": "vendor", "profile_id": "other"}).json() == []

    # Accepted cannot be rejected afterwards.
    assert client.post(f"/api/collab-requests/{collab['id']}/reject").status_code == 409

    completed = client.post(f"/api/collab-requests/{collab['id']}/complete")
    assert completed.status_code == 200
    assert completed.json()["status"] == "completed"
    # Completed collabs stay visible.
    assert (
        len(client.get("/api/collabs", params={"role": "creator", "profile_id": "c-1"}).json()) == 1
    )

    # A rejected request never appears on Collabs.
    second = client.post(
        "/api/collab-requests",
        json={
            "from_id": "c-1",
            "from_name": "Riya Creator",
            "from_role": "creator",
            "to_id": "v-1",
            "to_name": "Meena Pet Care",
            "to_role": "vendor",
            "collab_type": "Paid",
        },
    ).json()
    assert second["direction"] == "creator_to_vendor"
    assert client.post(f"/api/collab-requests/{second['id']}/reject").status_code == 200
    assert (
        len(client.get("/api/collabs", params={"role": "creator", "profile_id": "c-1"}).json()) == 1
    )
    pending_only = client.get("/api/collab-requests", params={"status": "pending"}).json()
    assert pending_only == []


def test_collab_request_requires_one_vendor_and_one_creator(
    client: TestClient, fake_db: FakeDB
) -> None:
    response = client.post(
        "/api/collab-requests",
        json={
            "from_name": "A",
            "from_role": "vendor",
            "to_name": "B",
            "to_role": "vendor",
        },
    )
    assert response.status_code == 422


def test_delete_profile_removes_account_and_linked_rows(
    client: TestClient, fake_db: FakeDB
) -> None:
    fake_db.profiles["u-1"] = {"id": "u-1", "vendor_id": "v-1", "creator_id": None}
    fake_db.profiles["u-2"] = {"id": "u-2", "vendor_id": None, "creator_id": None}
    fake_db.vendors.append({"id": "v-1", "owner_user_id": "u-1", "name": "Meena Pet Care"})
    fake_db.vendors.append({"id": "v-2", "owner_user_id": "u-2", "name": "Other Vendor"})
    fake_db.posts.append({"id": "p-1", "posted_by_id": "u-1"})
    fake_db.reviews.append({"id": "r-1", "target_id": "v-1"})
    fake_db.requests["req-1"] = {"id": "req-1", "from_id": "v-1", "to_id": "c-9", "status": "accepted"}
    fake_db.requests["req-2"] = {"id": "req-2", "from_id": "v-2", "to_id": "c-9", "status": "accepted"}

    response = client.delete("/api/profiles/u-1")
    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is True
    assert body["deleted"]["profiles"] == 1
    assert body["deleted"]["vendors"] == 1
    assert body["deleted"]["collab_requests"] == 1
    assert body["deleted"]["collab_posts"] == 1
    assert body["deleted"]["reviews"] == 1

    assert "u-1" not in fake_db.profiles
    assert "u-2" in fake_db.profiles
    assert [v["id"] for v in fake_db.vendors] == ["v-2"]
    assert list(fake_db.requests) == ["req-2"]

    # Deleting an account that no longer exists reports 404 (repeated click).
    assert client.delete("/api/profiles/u-1").status_code == 404
