from __future__ import annotations

from typing import Any

import httpx


class BackendNotConfiguredError(RuntimeError):
    """Raised when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are missing."""


class SupabaseRequestError(RuntimeError):
    """Raised when Supabase rejects a request or cannot be reached."""

    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code


class SupabaseREST:
    """Small async Supabase REST/RPC client using the service-role key.

    The service-role key must only ever live on the server (backend/.env).
    It bypasses RLS, so every endpoint in this API is responsible for its own
    validation and state-transition checks.
    """

    def __init__(self, url: str, service_role_key: str, timeout: float = 15.0) -> None:
        self.base_url = (url or "").strip().rstrip("/")
        self.service_role_key = (service_role_key or "").strip()
        self.timeout = timeout

    @property
    def configured(self) -> bool:
        return bool(self.base_url and self.service_role_key)

    def _headers(self, prefer: str | None = None) -> dict[str, str]:
        headers = {
            "apikey": self.service_role_key,
            "Authorization": f"Bearer {self.service_role_key}",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    def _ensure_configured(self) -> None:
        if not self.configured:
            raise BackendNotConfiguredError(
                "Supabase is not configured for the backend. "
                "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env."
            )

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, str] | None = None,
        json_body: Any = None,
        prefer: str | None = None,
    ) -> Any:
        self._ensure_configured()
        url = f"{self.base_url}/rest/v1/{path.lstrip('/')}"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.request(
                    method,
                    url,
                    params=params,
                    json=json_body,
                    headers=self._headers(prefer),
                )
        except httpx.HTTPError as exc:
            raise SupabaseRequestError(f"Could not reach Supabase: {exc}") from exc

        if response.status_code >= 400:
            detail = response.text.strip() or f"Supabase returned HTTP {response.status_code}"
            raise SupabaseRequestError(detail, status_code=response.status_code)

        if not response.content:
            return None
        return response.json()

    async def rpc(self, fn_name: str, params: dict[str, Any] | None = None) -> Any:
        return await self._request("POST", f"rpc/{fn_name}", json_body=params or {})

    async def select(
        self,
        table: str,
        *,
        filters: dict[str, str] | None = None,
        order: str | None = None,
        limit: int | None = None,
    ) -> list[dict[str, Any]]:
        params: dict[str, str] = {"select": "*"}
        if filters:
            params.update(filters)
        if order:
            params["order"] = order
        if limit is not None:
            params["limit"] = str(limit)
        data = await self._request("GET", table, params=params)
        return data if isinstance(data, list) else []

    async def insert(self, table: str, row: dict[str, Any]) -> list[dict[str, Any]]:
        data = await self._request(
            "POST",
            table,
            json_body=row,
            prefer="return=representation",
        )
        return data if isinstance(data, list) else []

    async def update(self, table: str, row_id: str, patch: dict[str, Any]) -> list[dict[str, Any]]:
        data = await self._request(
            "PATCH",
            table,
            params={"id": f"eq.{row_id}"},
            json_body=patch,
            prefer="return=representation",
        )
        return data if isinstance(data, list) else []

    async def get_by_id(self, table: str, row_id: str) -> dict[str, Any] | None:
        rows = await self.select(table, filters={"id": f"eq.{row_id}"}, limit=1)
        return rows[0] if rows else None

    async def delete_where(self, table: str, filters: dict[str, str]) -> list[dict[str, Any]]:
        """Deletes every row matching PostgREST filters and returns the removed rows."""
        if not filters:
            raise ValueError("delete_where requires at least one filter.")
        data = await self._request(
            "DELETE",
            table,
            params=filters,
            prefer="return=representation",
        )
        return data if isinstance(data, list) else []
