from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Role = Literal["consumer", "vendor", "creator"]
CollabRole = Literal["vendor", "creator"]
CollabType = Literal["Barter", "Paid", "Hybrid"]
CollabStatus = Literal["pending", "accepted", "rejected", "completed"]
VendorPlan = Literal["free", "plus", "growth"]
CreatorPlan = Literal["starter", "creator_pro", "campaign"]
AddressSource = Literal["google_places", "osm", "manual", "seed"]
VerificationLevel = Literal["unverified", "phone_verified", "location_checked"]
VendorType = Literal["street_cart", "home_based", "local_shop", "service_provider"]


class OtpSendRequest(BaseModel):
    phone: str = Field(min_length=10, max_length=20)
    purpose: Literal["signup", "login"]
    role: Role | None = None
    name: str | None = None
    area: str | None = None


class OtpVerifyRequest(BaseModel):
    challenge_id: str = Field(min_length=1)
    code: str = Field(min_length=4, max_length=10)


class VendorBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    owner_user_id: str | None = None
    name: str = Field(min_length=2)
    category: str = "Street Food"
    description: str = ""
    area: str = "Vadodara"
    landmark: str | None = None
    google_address: str | None = None
    google_place_id: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    google_maps_url: str | None = None
    address_source: AddressSource | None = None
    city: str = "Vadodara"
    phone: str = ""
    whatsapp: bool = False
    instagram: str | None = None
    rating: float = 0
    reviews: int = 0
    price_level: Literal[1, 2, 3] = 2
    image: str = ""
    gallery: list[str] = Field(default_factory=list)
    verified: bool = False
    verification_level: VerificationLevel | None = None
    plus: bool = False
    plan: VendorPlan = "free"
    tags: list[str] = Field(default_factory=list)
    open_time: str = ""
    hours: list[dict[str, Any]] = Field(default_factory=list)
    informal: bool = False
    vendor_type: VendorType | None = None
    offers: list[dict[str, Any]] = Field(default_factory=list)


class VendorCreate(VendorBase):
    id: str | None = None


class VendorUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    owner_user_id: str | None = None
    name: str | None = Field(default=None, min_length=2)
    category: str | None = None
    description: str | None = None
    area: str | None = None
    landmark: str | None = None
    google_address: str | None = None
    google_place_id: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    google_maps_url: str | None = None
    address_source: AddressSource | None = None
    city: str | None = None
    phone: str | None = None
    whatsapp: bool | None = None
    instagram: str | None = None
    rating: float | None = None
    reviews: int | None = None
    price_level: Literal[1, 2, 3] | None = None
    image: str | None = None
    gallery: list[str] | None = None
    verified: bool | None = None
    verification_level: VerificationLevel | None = None
    plus: bool | None = None
    plan: VendorPlan | None = None
    tags: list[str] | None = None
    open_time: str | None = None
    hours: list[dict[str, Any]] | None = None
    informal: bool | None = None
    vendor_type: VendorType | None = None
    offers: list[dict[str, Any]] | None = None


class CreatorBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    owner_user_id: str | None = None
    name: str = Field(min_length=2)
    niche: str = "Lifestyle & Home"
    followers: int = 0
    engagement: float = 0
    avg_views: str | None = None
    area: str = "Vadodara"
    instagram: str = ""
    facebook: str | None = None
    youtube: str | None = None
    phone: str | None = None
    image: str = ""
    bio: str = ""
    growth_pitch: str | None = None
    charges: str | None = None
    collab_types: list[CollabType] = Field(default_factory=list)
    collabs_done: int = 0
    rating: float = 0
    review_count: int = 0
    metrics_self_reported: bool = True
    categories: list[str] = Field(default_factory=list)
    plan: CreatorPlan = "starter"


class CreatorCreate(CreatorBase):
    id: str | None = None


class CreatorUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    owner_user_id: str | None = None
    name: str | None = Field(default=None, min_length=2)
    niche: str | None = None
    followers: int | None = None
    engagement: float | None = None
    avg_views: str | None = None
    area: str | None = None
    instagram: str | None = None
    facebook: str | None = None
    youtube: str | None = None
    phone: str | None = None
    image: str | None = None
    bio: str | None = None
    growth_pitch: str | None = None
    charges: str | None = None
    collab_types: list[CollabType] | None = None
    collabs_done: int | None = None
    rating: float | None = None
    review_count: int | None = None
    metrics_self_reported: bool | None = None
    categories: list[str] | None = None
    plan: CreatorPlan | None = None


class CollabRequestCreate(BaseModel):
    post_id: str = "direct"
    direction: Literal["vendor_to_creator", "creator_to_vendor", "post_reply"] | None = None
    from_id: str = ""
    from_name: str = Field(min_length=1)
    from_role: CollabRole
    to_id: str = ""
    to_name: str = Field(min_length=1)
    to_role: CollabRole
    collab_type: CollabType = "Barter"
    budget_or_offer: str | None = None
    message: str = ""

    @model_validator(mode="after")
    def validate_parties(self) -> "CollabRequestCreate":
        if self.from_role == self.to_role:
            raise ValueError("A collaboration needs one vendor and one creator.")
        return self
