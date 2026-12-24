from typing import Optional

from app.data.catalog import CATEGORIES, CATALOG_ITEMS
from app.models.catalog_item import CatalogItem


def get_catalog_items(
    category: Optional[str] = None,
    search: Optional[str] = None,
) -> list[CatalogItem]:
    """Return catalog items, optionally filtered by category name/slug or search text."""
    results = CATALOG_ITEMS

    if category:
        target = category.strip().lower()
        slug_map = {cat["slug"].lower(): cat["name"].lower() for cat in CATEGORIES}
        normalized_category = slug_map.get(target, target)
        results = [
            item for item in results if item.category.lower() == normalized_category
        ]

    if search:
        term = search.strip().lower()
        if term:
            results = [
                item
                for item in results
                if term in item.name.lower()
                or term in item.description.lower()
                or term in item.category.lower()
            ]

    return results


def get_categories() -> list[dict[str, object]]:
    """Return all product categories with item counts."""
    categories_with_counts: list[dict[str, object]] = []
    for cat in CATEGORIES:
        count = sum(1 for item in CATALOG_ITEMS if item.category == cat["name"])
        categories_with_counts.append({**cat, "count": count})
    return categories_with_counts


def get_catalog_item_by_id(item_id: int) -> Optional[CatalogItem]:
    """Return a single catalog item matching item_id, or None if not found."""
    for item in CATALOG_ITEMS:
        if item.id == item_id:
            return item
    return None
