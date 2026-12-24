import re
from pydantic import BaseModel, Field, field_validator

EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
MOBILE_PATTERN = re.compile(r"^\d{10}$")


class OrderItemInput(BaseModel):
    id: int
    quantity: int = Field(ge=1, le=99)


class CreateOrderRequest(BaseModel):
    full_name: str
    email: str
    mobile: str
    address: str
    items: list[OrderItemInput] = Field(min_length=1, max_length=50)

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned or len(cleaned) > 100:
            raise ValueError("Full name is required (max 100 characters).")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not EMAIL_PATTERN.match(cleaned):
            raise ValueError("Please enter a valid email address.")
        return cleaned

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, value: str) -> str:
        cleaned = value.strip()
        if not MOBILE_PATTERN.match(cleaned):
            raise ValueError("Mobile number must be exactly 10 digits.")
        return cleaned

    @field_validator("address")
    @classmethod
    def validate_address(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned or len(cleaned) > 500:
            raise ValueError("Delivery address is required (max 500 characters).")
        return cleaned


class OrderItemRecord(BaseModel):
    item_id: int
    name: str
    price: float
    quantity: int


class OrderRecord(BaseModel):
    order_ref: str
    full_name: str
    email: str
    total: float
    status: str
    created_at: str
    items: list[OrderItemRecord]
