from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime, date
from decimal import Decimal

# --- Profile & Auth Schemas ---
class ProfileBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    role: str = "owner"
    avatar_url: Optional[str] = None

class ProfileOut(ProfileBase):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

class LoginRequest(BaseModel):
    email: EmailStr
    password: Optional[str] = "demo123"

class ShiftUserRequest(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    role: Optional[str] = "owner"
    fresh_workspace: Optional[bool] = False
    restaurant_name: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: ProfileOut
    restaurants: List[Dict[str, Any]] = []

# --- Restaurant & Outlet Schemas ---
class OutletBase(BaseModel):
    name: str
    city: Optional[str] = None
    address: Optional[str] = None
    code: Optional[str] = None
    outlet_code: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    contact_person: Optional[str] = None
    contact_phone: Optional[str] = None
    notes: Optional[str] = None
    platforms: List[str] = ["zomato", "swiggy"]
    platform_outlet_ids: Dict[str, str] = {}
    is_active: bool = True

class OutletCreate(BaseModel):
    name: str
    city: str
    address: str
    restaurant_id: Optional[str] = None
    code: Optional[str] = None
    outlet_code: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    contact_person: Optional[str] = None
    contact_phone: Optional[str] = None
    notes: Optional[str] = None
    platforms: List[str] = ["zomato", "swiggy"]
    platform_outlet_ids: Dict[str, str] = {}

class OutletUpdate(BaseModel):
    name: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    code: Optional[str] = None
    outlet_code: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    contact_person: Optional[str] = None
    contact_phone: Optional[str] = None
    notes: Optional[str] = None
    platforms: Optional[List[str]] = None
    platform_outlet_ids: Optional[Dict[str, str]] = None
    is_active: Optional[bool] = None

class OutletOut(OutletBase):
    id: str
    restaurant_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    orders_count: int = 0
    discrepancies_count: int = 0
    total_difference_amount: float = 0.0

    model_config = {"from_attributes": True}

class RestaurantBase(BaseModel):
    name: str
    legal_entity: Optional[str] = None
    currency: str = "INR"
    is_demo: bool = False
    settings: Dict[str, Any] = {}

class RestaurantOut(RestaurantBase):
    id: str
    created_at: datetime
    outlets: List[OutletOut] = []

    model_config = {"from_attributes": True}

# --- Commercial Terms Schemas ---
class CommercialTermsBase(BaseModel):
    platform: str = "all"
    name: str
    version: int = 1
    effective_from: date
    effective_to: Optional[date] = None
    commission_rate: Decimal = Field(default=Decimal("0.2000"), ge=0, le=1)
    commission_basis: str = "gross_order_value"
    fixed_fee_per_order: Decimal = Field(default=Decimal("0.00"), ge=0)
    payment_gateway_fee_rate: Decimal = Field(default=Decimal("0.0200"), ge=0, le=1)
    gst_rate: Decimal = Field(default=Decimal("0.1800"), ge=0, le=1)
    discount_funding_platform_share: Decimal = Field(default=Decimal("0.0000"), ge=0, le=1)
    discount_funding_restaurant_share: Decimal = Field(default=Decimal("1.0000"), ge=0, le=1)
    cancellation_refund_restaurant_burden: Decimal = Field(default=Decimal("1.0000"), ge=0, le=1)
    terms_metadata: Dict[str, Any] = {}
    is_active: bool = True

class CommercialTermsOut(CommercialTermsBase):
    id: str
    restaurant_id: str
    outlet_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
