# ChatFlix

ChatFlix is a full-stack e-commerce web app for everyday tech, fashion, home, beauty, and fitness essentials. It combines a simple **Angular** storefront (standalone components + signals), a Python FastAPI REST API, SQLite persistence (`chatflix.db`) for accounts and orders, `localStorage` bag persistence (`chatflix_bag`), validated checkout (`CF-xxxxxx`), an Orders history page (`/orders`), and an **app-only AI shopping assistant** with a conversation refresh button.

## Highlights & UI Theme

- **UI Theme:** Midnight Navy & Amber Gold (`#1E3A5F` primary, `#152A45` primary hover, `#F59E0B` accent, `#F8FAFC` page canvas, `#EBF1F6` tiles) defined in `frontend/src/styles.css`
- **Catalog:** 36 products across 5 departments (*Electronics*, *Fashion & Clothing*, *Home & Kitchen*, *Beauty & Cosmetics*, *Sports & Fitness*), with search, category filter, stock filter, price sorting, and related items
- **Accounts & Sessions:** Sign up, log in, and log out backed by SQLite (`users` and `sessions` tables), salted `PBKDF2-HMAC-SHA256` password hashing (200,000 iterations), and SHA-256-hashed 7-day bearer session tokens stored in `localStorage["chatflix_auth_token"]`
- **Shopping Bag & Checkout:** Client-side bag persisted under `localStorage["chatflix_bag"]` and validated demo checkout (`POST /api/orders`) that verifies live catalog prices & stock on the server, saves orders to SQLite (`CF-xxxxxx`), and links them to the signed-in user (guest checkout also supported)
- **Order History (`/orders`):** Signed-in users can view past orders newest-first with reference number, placed date, status badge, product thumbnails, line items linked to `/item/:id`, totals, and recipient info
- **ChatFlix Assistant:** Strict **app-only** shopping helper (`POST /api/assistant/message`) grounded in the live catalog, current bag (re-validated server-side), and last 5 orders for signed-in users. Includes prompt-injection protection, a deterministic offline rule-based fallback, and a **refresh button** in the chat header to restart the conversation (aborting any in-flight request via `AbortController`)

## Project Structure

```text
EasyCart/
├── backend/
│   ├── .env.example              # AI API & optional AUTH_DB_PATH config template
│   ├── requirements.txt          # fastapi, uvicorn, pydantic, httpx, python-dotenv
│   └── app/
│       ├── main.py               # FastAPI bootstrap, CORS (localhost:4200), DB init, routers
│       ├── data/
│       │   ├── catalog.py        # 5 categories & 36 in-memory CatalogItem records
│       │   └── chatflix.db       # SQLite database (users, sessions, orders, order_items)
│       ├── models/               # Pydantic schemas (catalog_item, bag_item, auth, order, assistant)
│       ├── routers/              # REST routers (catalog, auth, orders, assistant)
│       └── services/             # Business logic (catalog, auth, order, assistant)
├── frontend/
│   ├── angular.json              # Angular CLI configuration
│   ├── package.json              # Angular dependencies & npm scripts
│   ├── public/images/            # 36 product SVG illustrations
│   └── src/
│       ├── index.html            # Main HTML page
│       ├── main.ts               # App entry point
│       ├── styles.css            # Theme tokens, layout, responsive styles, chat & orders UI
│       ├── environments/
│       │   └── environment.ts    # Backend API URL (http://localhost:8000)
│       └── app/
│           ├── app.ts / app.html # Root shell (Header + router-outlet + HelpChat)
│           ├── app.routes.ts     # Routes: /, /category/:slug, /item/:id, /bag, /checkout, /orders, /login, /signup
│           ├── models.ts         # Shared TypeScript interfaces & formatPrice() helper
│           ├── components/       # header, product-tile, help-chat
│           ├── pages/            # shop, category, item, bag, checkout, orders, login, signup
│           └── services/         # catalog, auth, bag, orders, assistant services
├── HIGH_LEVEL_DIAGRAM.pdf        # High-Level Design (HLD) architecture & sequences
├── LOW_LEVEL_DIAGRAM.pdf         # Low-Level Design (LLD) modules, ER/SQLite, validations & APIs
├── Poster.jpg                    # Project overview poster
└── README.md
```

## REST API Overview

| Group | Method & Path | Auth | Description |
| --- | --- | --- | --- |
| Catalog | `GET /api/catalog` | Public | List products (optional `category`, `search` query params) |
| Catalog | `GET /api/catalog/categories` | Public | List all 5 categories with dynamic product counts |
| Catalog | `GET /api/catalog/{item_id}` | Public | Get a single product by ID (`404` if missing) |
| Auth | `POST /api/auth/signup` | Public | Register account & issue session token (`201`, `409` on duplicate email) |
| Auth | `POST /api/auth/login` | Public | Authenticate user & issue session token (`200`, `401` on invalid credentials) |
| Auth | `GET /api/auth/me` | Bearer | Return authenticated user profile |
| Auth | `POST /api/auth/logout` | Optional Bearer | Revoke the active session token |
| Orders | `POST /api/orders` | Optional Bearer | Validate items against live catalog & create demo order (`201`) |
| Orders | `GET /api/orders?limit=50` | Bearer | List user's past orders newest-first (`limit` `1..100`, default `50`) |
| Assistant | `POST /api/assistant/message` | Optional Bearer | App-only AI assistant reply with bag & signed-in order context |

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default |
| --- | --- | --- |
| `AI_API_KEY` | Bearer key for OpenAI-compatible AI endpoint (falls back to offline rules if unset) | — |
| `AI_BASE_URL` | Base URL for `/chat/completions` | — |
| `AI_MODEL` | Model identifier used for chat completions | — |
| `AI_TIMEOUT_SECONDS` | Request timeout for upstream AI calls | `20` |
| `AUTH_DB_PATH` | Optional custom path for the SQLite database file | `backend/app/data/chatflix.db` |

### Frontend (`frontend/src/environments/environment.ts`)

| Property | Description | Default |
| --- | --- | --- |
| `apiBaseUrl` | Base URL of the FastAPI backend | `http://localhost:8000` |

## Prerequisites

- Python
- Node.js and npm

## Backend Setup (Windows PowerShell)

Run these commands inside the `backend` folder:

1. Create a virtual environment:
   ```powershell
   python -m venv .venv
   ```
2. Activate the virtual environment:
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```
   *(If scripts are blocked, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, then answer `Y`.)*
3. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
4. Create your environment file:
   ```powershell
   copy .env.example .env
   ```
   Open `.env` and add your `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL`. *(If left blank, the assistant automatically uses its built-in app-only rule-based fallback.)*
5. Start the FastAPI server:
   ```powershell
   uvicorn app.main:app --reload --port 8000
   ```
   SQLite tables (`users`, `sessions`, `orders`, `order_items`) are created automatically on startup.

## Frontend Setup (Windows PowerShell)

In a second PowerShell window:

1. Move into `frontend` and install dependencies:
   ```powershell
   cd frontend
   npm install
   ```
2. Start the Angular dev server:
   ```powershell
   npm start
   ```
   *(This runs `ng serve` on port 4200.)*

## Open in Browser

- **Storefront:** http://localhost:4200
- **Orders History:** http://localhost:4200/orders *(requires login)*
- **Swagger API Docs:** http://localhost:8000/docs
