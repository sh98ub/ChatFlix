from pydantic import BaseModel, Field


class BagItem(BaseModel):
    id: int
    name: str
    price: float
    image: str
    quantity: int = Field(..., ge=1)
