# Database Schema & Design — ShopyCart Backend

> **For resume / portfolio documentation.**  
> This document explains the PostgreSQL schema, every index, and the rationale behind each design decision.

---

## Technology Stack

| Component | Choice | Reason |
|---|---|---|
| Database | PostgreSQL (Neon.tech) | JSONB support, full-text search, robust constraints, free tier |
| Driver | psycopg 3 (`psycopg[binary]`) | Only driver with Python 3.14 binary wheels |
| ORM | Django 5.1 ORM | Type-safe queries, migrations, admin integration |
| Connection URL | `postgresql+psycopg://...?sslmode=require` | Neon enforces TLS; psycopg3 prefix for django-environ |

---

## Schema Overview

```
auth_user              ← Django built-in
    │
    ├─── Cart (1:1)    ← one cart per user
    │        │
    │        └─── CartItem (N) ── Product (FK)
    │
    └─── Orders (N)    ← email field links orders to users

ecommerceapp_contact   ← independent contact form submissions
ecommerceapp_orderupdate ← order status timeline (order_id IntegerField, not FK)
```

---

## Tables

### `ecommerceapp_contact`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | BigSerial PK | NOT NULL | Auto |
| `name` | VARCHAR(50) | NOT NULL | Submitter name |
| `email` | VARCHAR(254) | NOT NULL | EmailField validated at app level |
| `desc` | TEXT | NOT NULL, max 500 chars | Message body |
| `phonenumber` | VARCHAR(20) | NOT NULL | Changed from IntegerField (international numbers start with `+`) |

**Indexes:** none (contact form is write-heavy, not queried by the frontend).

---

### `ecommerceapp_product`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | BigSerial PK | NOT NULL | Auto |
| `product_name` | VARCHAR(100) | NOT NULL | |
| `category` | VARCHAR(100) | NOT NULL, DEFAULT '' | **`db_index=True`** |
| `subcategory` | VARCHAR(50) | NOT NULL, DEFAULT '' | **`db_index=True`** |
| `price` | INTEGER | NOT NULL, DEFAULT 0, ≥ 0 | CheckConstraint + MinValueValidator |
| `desc` | VARCHAR(300) | NOT NULL | Short description |
| `image` | VARCHAR(100) | NOT NULL | Relative path under MEDIA_ROOT |

**Indexes:**

| Index name | Column(s) | Why |
|---|---|---|
| `ecommerceapp_product_category_idx` | `category` | Every product list page filters by category — high cardinality |
| `ecommerceapp_product_subcategory_idx` | `subcategory` | Used alongside category in drill-down navigation |

**Constraint:**

```sql
CONSTRAINT product_price_non_negative CHECK (price >= 0)
```
Prevents negative prices at the database level (defence-in-depth beyond the app-level `MinValueValidator`).

**Design note on `product_id`:** The original code had `product_id = models.AutoField` (missing `()`) — this was a reference to the class, not a field instance. Django never created a column for it. Removed; Django's auto-generated `id` (BigAutoField) serves as PK.

---

### `ecommerceapp_orders`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `order_id` | BigSerial PK | NOT NULL | |
| `items_json` | JSONB | NOT NULL, DEFAULT '[]' | Was `VARCHAR(5000)` — JSONB enables indexing, querying, validation |
| `amount` | INTEGER | NOT NULL, ≥ 0 | |
| `name` | VARCHAR(90) | NOT NULL | Customer name |
| `email` | VARCHAR(254) | NOT NULL | **`db_index=True`** — was `CharField`, now `EmailField` |
| `address1` | VARCHAR(200) | NOT NULL | |
| `address2` | VARCHAR(200) | NOT NULL, DEFAULT '' | |
| `city` | VARCHAR(100) | NOT NULL | |
| `state` | VARCHAR(100) | NOT NULL | |
| `zip_code` | VARCHAR(100) | NOT NULL | |
| `oid` | VARCHAR(150) | blank | Paytm order ID (set on payment callback) |
| `amountpaid` | VARCHAR(500) | nullable | Set by Paytm callback |
| `paymentstatus` | VARCHAR(20) | DEFAULT 'PENDING' | **`db_index=True`**, choices: PENDING/PAID/FAILED |
| `phone` | VARCHAR(30) | DEFAULT '' | |
| `created_at` | TIMESTAMPTZ | auto_now_add | |

**Indexes:**

| Index | Column | Why |
|---|---|---|
| `ecommerceapp_orders_email_idx` | `email` | Profile page: `WHERE email = ?` runs on every page load |
| `ecommerceapp_orders_paymentstatus_idx` | `paymentstatus` | Admin filtering by payment status; webhook callbacks |
| `ecommerceapp_orders_created_at_idx` | `created_at` | Ordering (default ordering is `-created_at`) |

**`items_json` migration note:** Changed from `CharField(5000)` to `JSONField`. When migrating existing SQLite data via `loaddata`, each value must be **valid JSON** (not a Python dict `repr`). Verify with:
```python
import json; json.loads(your_items_json_value)
```

---

### `ecommerceapp_orderupdate`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `update_id` | BigSerial PK | NOT NULL | |
| `order_id` | INTEGER | NOT NULL | **`db_index=True`** — IntegerField (not FK) by design |
| `update_desc` | TEXT | NOT NULL, max 5000 | Status description |
| `delivered` | BOOLEAN | NOT NULL, DEFAULT false | |
| `timestamp` | TIMESTAMPTZ | auto_now_add | Was DateField — TIMESTAMPTZ retains time precision |

**Why `order_id` is not a ForeignKey:** The Paytm integration sets a composite `oid` string (e.g. `"123ShopyCart"`) separately. The `order_id` here is looked up by stripping the suffix. A FK would be cleaner — left as-is to avoid breaking existing logic; can be migrated in Phase 2.

**Index:**

| Index | Column | Why |
|---|---|---|
| `ecommerceapp_orderupdate_order_id_idx` | `order_id` | Every profile/order-detail page queries `WHERE order_id = ?` |

---

### `ecommerceapp_cart`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | BigSerial PK | NOT NULL | |
| `user_id` | INTEGER FK | NOT NULL, UNIQUE | OneToOne → `auth_user` |
| `created_at` | TIMESTAMPTZ | auto_now_add | |
| `updated_at` | TIMESTAMPTZ | auto_now | Triggers on any cart item change |

**Indexes:** `user_id` is automatically indexed (UNIQUE + FK).

---

### `ecommerceapp_cartitem`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | BigSerial PK | NOT NULL | |
| `cart_id` | INTEGER FK | NOT NULL | → `ecommerceapp_cart` |
| `product_id` | INTEGER FK | NOT NULL | → `ecommerceapp_product` |
| `quantity` | INTEGER | NOT NULL, ≥ 1 | PositiveIntegerField |

**Constraints:**

```sql
UNIQUE (cart_id, product_id)   -- one row per product per cart
```

**Indexes:** `cart_id` and `product_id` are automatically indexed as FKs. The unique constraint creates an additional index on `(cart_id, product_id)`.

---

## SQLite → PostgreSQL Migration

### Prerequisites
- Neon project created, connection string copied.
- `psycopg[binary]` installed in the venv.

### Step-by-step

```powershell
# From repo root, with venv activated:

# 1. Export all current data from SQLite
cd backend
python manage.py dumpdata `
  --natural-foreign --natural-primary `
  --exclude auth.permission `
  --exclude contenttypes `
  -o sqlite_dump.json
cd ..

# 2. Update backend/.env — set DATABASE_URL to your Neon string:
#    DATABASE_URL=postgresql+psycopg://USER:PASS@HOST/DB?sslmode=require

# 3. Run Django migrations against the new Postgres DB (creates all tables)
.\venv\Scripts\python.exe backend\manage.py migrate

# 4. Load the SQLite data into Postgres
.\venv\Scripts\python.exe backend\manage.py loaddata backend\sqlite_dump.json

# 5. Verify
.\venv\Scripts\python.exe backend\manage.py check --database default
.\venv\Scripts\python.exe backend\manage.py shell -c "from ecommerceapp.models import Product; print(Product.objects.count(), 'products')"
```

### If `loaddata` fails on `items_json`

The `items_json` field changed from `CharField` to `JSONField`. If existing values aren't valid JSON:

```python
# Run this in the SQLite shell BEFORE dumping:
import sqlite3, json
conn = sqlite3.connect('db.sqlite3')
for row in conn.execute("SELECT order_id, items_json FROM ecommerceapp_orders"):
    try:
        json.loads(row[1])
    except Exception as e:
        print(f"Order {row[0]} has invalid JSON: {e!r}")
```

Fix any invalid rows, then re-dump.

---

## Index Strategy Summary

| Table | Column | Index type | Read pattern |
|---|---|---|---|
| Product | category | B-tree | `WHERE category = ?` |
| Product | subcategory | B-tree | `WHERE subcategory = ?` |
| Orders | email | B-tree | `WHERE email = ?` (per-user order list) |
| Orders | paymentstatus | B-tree | `WHERE paymentstatus = ?` |
| Orders | created_at | B-tree | `ORDER BY created_at DESC` |
| OrderUpdate | order_id | B-tree | `WHERE order_id = ?` |
| CartItem | (cart_id, product_id) | Unique B-tree | `WHERE cart_id = ? AND product_id = ?` |

**Not indexed (intentional):**
- `Contact` — write-only table, never queried by the frontend.
- `Cart.user_id` — covered by the UNIQUE constraint index.
- `Product.price` — range queries use a sequential scan with the CheckConstraint; consider a partial index later if price-range filtering becomes slow at scale.
