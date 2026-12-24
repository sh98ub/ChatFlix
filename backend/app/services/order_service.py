import secrets
from datetime import datetime, timezone
from typing import Optional

from app.models.order import CreateOrderRequest, OrderItemRecord, OrderRecord
from app.services.auth_service import get_db_connection, init_auth_db
from app.services.catalog_service import get_catalog_item_by_id


def init_orders_db() -> None:
    init_auth_db()
    with get_db_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_ref TEXT NOT NULL UNIQUE,
                user_id INTEGER,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL,
                mobile TEXT NOT NULL,
                address TEXT NOT NULL,
                total REAL NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL,
                item_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                price REAL NOT NULL,
                quantity INTEGER NOT NULL,
                FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
            )
            """
        )


def _generate_order_ref(conn) -> str:
    for _ in range(10):
        code = 100000 + secrets.randbelow(900000)
        ref = f"CF-{code}"
        existing = conn.execute(
            "SELECT 1 FROM orders WHERE order_ref = ?",
            (ref,),
        ).fetchone()
        if existing is None:
            return ref
    return f"CF-{secrets.token_hex(4).upper()}"


def create_order(
    payload: CreateOrderRequest,
    user_id: Optional[int] = None,
) -> OrderRecord:
    init_orders_db()

    resolved_items: list[OrderItemRecord] = []
    total = 0.0
    for entry in payload.items:
        catalog_item = get_catalog_item_by_id(entry.id)
        if catalog_item is None:
            raise ValueError(f"Catalog item {entry.id} was not found.")
        if not catalog_item.in_stock:
            raise ValueError(f"{catalog_item.name} is currently out of stock.")
        line_total = catalog_item.price * entry.quantity
        total += line_total
        resolved_items.append(
            OrderItemRecord(
                item_id=catalog_item.id,
                name=catalog_item.name,
                price=catalog_item.price,
                quantity=entry.quantity,
            )
        )

    total = round(total, 2)
    status_label = "Confirmed"
    now_iso = datetime.now(timezone.utc).isoformat()

    with get_db_connection() as conn:
        order_ref = _generate_order_ref(conn)
        cursor = conn.execute(
            """
            INSERT INTO orders (
                order_ref, user_id, full_name, email, mobile, address, total, status, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order_ref,
                user_id,
                payload.full_name,
                payload.email,
                payload.mobile,
                payload.address,
                total,
                status_label,
                now_iso,
            ),
        )
        order_id = int(cursor.lastrowid)
        conn.executemany(
            """
            INSERT INTO order_items (order_id, item_id, name, price, quantity)
            VALUES (?, ?, ?, ?, ?)
            """,
            [
                (order_id, item.item_id, item.name, item.price, item.quantity)
                for item in resolved_items
            ],
        )

    return OrderRecord(
        order_ref=order_ref,
        full_name=payload.full_name,
        email=payload.email,
        total=total,
        status=status_label,
        created_at=now_iso,
        items=resolved_items,
    )


def get_orders_for_user(user_id: int, limit: int = 5) -> list[OrderRecord]:
    init_orders_db()
    safe_limit = max(1, min(limit, 100))

    with get_db_connection() as conn:
        order_rows = conn.execute(
            """
            SELECT id, order_ref, full_name, email, total, status, created_at
            FROM orders
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, safe_limit),
        ).fetchall()

        if not order_rows:
            return []

        order_ids = [int(row["id"]) for row in order_rows]
        placeholders = ",".join("?" for _ in order_ids)
        item_rows = conn.execute(
            f"""
            SELECT order_id, item_id, name, price, quantity
            FROM order_items
            WHERE order_id IN ({placeholders})
            ORDER BY id ASC
            """,
            order_ids,
        ).fetchall()

    items_by_order: dict[int, list[OrderItemRecord]] = {oid: [] for oid in order_ids}
    for row in item_rows:
        items_by_order[int(row["order_id"])].append(
            OrderItemRecord(
                item_id=int(row["item_id"]),
                name=row["name"],
                price=float(row["price"]),
                quantity=int(row["quantity"]),
            )
        )

    return [
        OrderRecord(
            order_ref=row["order_ref"],
            full_name=row["full_name"],
            email=row["email"],
            total=float(row["total"]),
            status=row["status"],
            created_at=row["created_at"],
            items=items_by_order.get(int(row["id"]), []),
        )
        for row in order_rows
    ]
