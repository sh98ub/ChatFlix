from pydantic import BaseModel


class CatalogItem(BaseModel):
    id: int
    name: str
    category: str
    description: str
    price: float
    image: str
    in_stock: bool
