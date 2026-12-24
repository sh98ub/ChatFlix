import logging

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from app.routers.assistant import router as assistant_router
from app.routers.auth import router as auth_router
from app.routers.catalog import router as catalog_router
from app.routers.orders import router as orders_router
from app.services.auth_service import init_auth_db
from app.services.order_service import init_orders_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

app = FastAPI(title="ChatFlix")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

init_auth_db()
init_orders_db()

app.include_router(catalog_router)
app.include_router(assistant_router)
app.include_router(auth_router)
app.include_router(orders_router)
