from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.models.catalog_item import CatalogItem
from app.services.catalog_service import (
    get_catalog_item_by_id,
    get_catalog_items,
    get_categories,
)

router = APIRouter(prefix="/api/catalog", tags=["Catalog"])


@router.get("", response_model=list[CatalogItem])
def list_catalog(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
) -> list[CatalogItem]:
    """Return catalog items, optionally filtered by category or search query."""
    return get_catalog_items(category=category, search=search)


@router.get("/categories")
def list_categories() -> list[dict[str, object]]:
    """Return all available categories and their product counts."""
    return get_categories()


@router.get("/{item_id}", response_model=CatalogItem)
def get_catalog_item(item_id: int) -> CatalogItem:
    """Return a single catalog item by ID, or 404 if not found."""
    item = get_catalog_item_by_id(item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item
