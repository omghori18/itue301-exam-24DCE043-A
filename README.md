# SwiftParcel — Courier Booking & Tracking System

**Course / Exam:** ITUE301 — Advanced Web Development Frameworks  
**Repository:** https://github.com/omghori18/itue301-exam-24DCE043-A

SwiftParcel is a full-stack courier booking, tracking, and hub-operations web application built with React, Vite, Express.js, MongoDB/Mongoose, JWT authentication, `node-cache` in-memory caching, and Node.js `EventEmitter` asynchronous background notifications.

---

## Problem Statement

Manual courier booking systems often suffer from client-side price tampering, inconsistent parcel status updates, slow repeated hub lookups, and blocking notification calls during booking. SwiftParcel solves these issues with:
- Server-side pricing computation and strict role-based authorization (`customer` vs `agent`).
- Atomic conditional MongoDB updates to prevent duplicate cancellations or out-of-order status transitions.
- In-memory TTL caching (`node-cache`) with explicit invalidation for hub listings.
- Non-blocking asynchronous SMS/notification simulation via Node.js `EventEmitter`.

---

## Features

- **Customer Portal:** Register, sign in, book parcels from operational hubs only, view live render-derived charge estimates, track shipments newest-first, and cancel `booked` parcels.
- **Agent Operations Panel:** Lazy-loaded (`React.lazy` + `Suspense`) dashboard to toggle regional hub operational status and advance parcels sequentially (`booked → in-transit → out-for-delivery → delivered`).
- **Security & Validation:** `bcrypt` password hashing, `1h` JWT authentication, role guards (`403`), input validation, and uniform error handling (`400`, `401`, `403`, `404`, `409`, `500`).
- **Caching & Observability:** `GET /api/v1/hubs` cached for `60s` under key `hubs` with `X-Cache: MISS|HIT` exposed via CORS; global request logging.
- **Event-Driven Notifications:** `parcel-booked` event emitted after database persistence, handled asynchronously with a 2-second simulated SMS delay without delaying the `201` HTTP response.

---

## Technology Stack

- **Frontend:** React 19, Vite 8, React Router DOM 7 (JavaScript/JSX)
- **Backend:** Node.js 26, Express.js 5, CommonJS
- **Database:** MongoDB 8.2.5 + Mongoose 9
- **Authentication:** `jsonwebtoken` (JWT, `1h` TTL) + `bcrypt`
- **Caching:** `node-cache` (60-second TTL)
- **Background Processing:** Node.js built-in `EventEmitter` (`node:events`)
- **Testing:** `node:test`, `node:assert/strict`, built-in `fetch`

---

## Directory Structure

```text
SwiftParcel/
├── .env.example
├── .gitignore
├── PROGRESS.md
├── README.md
├── 24DCE043_SetA_Report.pdf
├── backend/
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── ParcelEventEmitter.js
│   ├── listeners/
│   │   └── parcelNotificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── scripts/
│   │   ├── benchmarkCache.js
│   │   ├── createAgent.js
│   │   └── seed.js
│   ├── tests/
│   │   ├── api.test.js
│   │   └── events.test.js
│   └── utils/
│       ├── calculateCharge.js
│       └── loadEnv.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── AgentPanel.jsx
        │   ├── BookParcel.jsx
        │   ├── Login.jsx
        │   ├── MyParcels.jsx
        │   └── Register.jsx
        └── services/
            └── api.js
```

---

## Database Schemas (`timestamps: true`)

### 1. `Customer` (`backend/models/Customer.js`)
| Field | Type | Constraints |
|---|---|---|
| `name` | String | Required, trimmed |
| `email` | String | Required, unique, lowercase, trimmed |
| `password` | String | Required, `bcrypt` hash via async `pre("save")` hook, `select: false`, stripped in `toJSON`/`toObject` |
| `phone` | String | Required, trimmed |
| `role` | String | Required, enum: `["customer", "agent", "admin"]`, default `"customer"` |

### 2. `Hub` (`backend/models/Hub.js`)
| Field | Type | Constraints |
|---|---|---|
| `name` | String | Required, trimmed |
| `city` | String | Required, trimmed |
| `pincode` | String | Required, trimmed |
| `isOperational` | Boolean | Default `true` |

### 3. `Parcel` (`backend/models/Parcel.js`)
| Field | Type | Constraints |
|---|---|---|
| `trackingId` | String | Required, unique (`SP-<8-hex>`) |
| `customerId` | ObjectId | Ref `Customer`, required |
| `originHubId` | ObjectId | Ref `Hub`, required |
| `destinationCity` | String | Required, trimmed |
| `weightKg` | Number | Required, finite `> 0` |
| `serviceType` | String | Required, enum: `["standard", "express"]` |
| `charge` | Number | Required, `min: 0` (computed server-side) |
| `status` | String | Required, enum: `["booked", "in-transit", "out-for-delivery", "delivered", "cancelled"]`, default `"booked"` |

**Compound Index:** `{ customerId: 1, createdAt: -1 }` on `Parcel`.

---

## API Reference (Base Path: `/api/v1`)

| Method & Path | Access | Behaviour |
|---|---|---|
| `GET /api/v1/health` | Public | Returns `200` `{ success: true, message: "SwiftParcel API is running" }` |
| `POST /api/v1/auth/register` | Public | Registers customer (`role` forced to `"customer"`). Returns `201` or `409` on duplicate email |
| `POST /api/v1/auth/login` | Public | Verifies credentials, returns `200` with `1h` JWT `{ id, role }` and safe user info, or `401` |
| `GET /api/v1/hubs` | Public | Lists all hubs sorted by name; cached (`node-cache`) with `X-Cache: MISS` or `HIT` |
| `PATCH /api/v1/hubs/:id` | `agent` | Toggles `isOperational`, deletes `hubs` cache key, returns `200` or `404` |
| `POST /api/v1/parcels` | `customer` | Validates input & operational hub (`404`/`400`), computes charge server-side, emits `parcel-booked`, returns `201` |
| `GET /api/v1/parcels/my` | `customer` | Returns authenticated customer's parcels newest-first, populating `originHubId` (`name`, `city`) |
| `GET /api/v1/parcels` | `agent` | Returns all parcels newest-first with populated hub and customer info |
| `PATCH /api/v1/parcels/:id/cancel` | `customer` | Owner-only (`403`), atomic conditional update from `booked` to `cancelled` (`400` otherwise) |
| `PATCH /api/v1/parcels/:id/status` | `agent` | Atomic next-step transition only: `booked → in-transit → out-for-delivery → delivered` (`400` otherwise) |

---

## Charge Formula

Implemented in `backend/utils/calculateCharge.js` and reused server-side (client-supplied `charge` is ignored):

- **Standard:** `Math.round(50 + 20 * weightKg)`
- **Express:** `Math.round((50 + 20 * weightKg) * 1.5)`

**Examples:**
- `2 kg` Standard: `Math.round(50 + 20 * 2)` = **₹90**
- `2 kg` Express: `Math.round((50 + 20 * 2) * 1.5)` = **₹135**

---

## Authentication & Authorization

- Passwords are hashed using `bcrypt` (10 salt rounds) inside `CustomerSchema.pre("save")`.
- Login signs a JWT containing `{ id, role }` with `expiresIn: "1h"` using `process.env.JWT_SECRET`.
- `authGuard` validates `Authorization: Bearer <token>` and sets `req.user = { id, role }`, returning `401` if missing, invalid, or expired.
- `authorize(...roles)` enforces route permissions, returning `403` for disallowed roles (including `admin`, which has no special endpoints in this scope).
- On the frontend, `apiRequest` clears stored auth state and triggers logout/redirect to `/login` when an authenticated request returns `401`, while failed logins display inline errors on `/login`.

---

## Caching & Measured Benchmark

- `backend/config/cache.js` initializes `NodeCache` with `stdTTL: 60` (60 seconds) under cache key `"hubs"`.
- `GET /api/v1/hubs` sets `X-Cache: MISS` when querying MongoDB and `X-Cache: HIT` when served from memory; CORS exposes `X-Cache` via `exposedHeaders: ["X-Cache"]`.
- `PATCH /api/v1/hubs/:id` calls `cache.del("hubs")`, forcing the next `GET /api/v1/hubs` to return `X-Cache: MISS`.

### Measured Benchmark (`npm run benchmark`)
Each `MISS` is forced by toggling a hub twice (restoring its original state) against `swiftparcel_test`:

| Metric | Round 1 | Round 2 | Round 3 | Average |
|---|---|---|---|---|
| **Cache MISS (`X-Cache: MISS`)** | 2.083 ms | 1.079 ms | 0.957 ms | **1.373 ms** |
| **Cache HIT (`X-Cache: HIT`)** | 0.789 ms | 1.949 ms | 0.386 ms | **1.041 ms** |

- **Measured Speedup:** **1.32x** (`0.331 ms` average saved per request)

---

## Event-Driven Notification Flow

1. `backend/events/ParcelEventEmitter.js` defines `class ParcelEventEmitter extends EventEmitter` and exports a single shared instance.
2. `backend/listeners/parcelNotificationListener.js` registers a listener once at server startup (`server.js`).
3. After `POST /api/v1/parcels` persists the new `Parcel` document, the controller reads the customer's email from MongoDB and calls:
   ```js
   parcelEventEmitter.emit("parcel-booked", { trackingId, destinationCity, email });
   ```
4. The HTTP `201` response returns immediately (observed `1–2 ms` in tests), while the listener asynchronously simulates SMS delivery with a `2000 ms` delay, logging start and completion timestamps and catching its own errors.

---

## Scaling Analysis (3 Backend Instances)

If SwiftParcel is scaled horizontally behind a load balancer across **3 Node.js backend instances**:
1. **Cache Divergence (`node-cache`):** Each instance maintains its own private in-memory `NodeCache`. When an agent calls `PATCH /api/v1/hubs/:id` on Instance A, only Instance A's `"hubs"` key is deleted; Instances B and C continue serving stale hub availability for up to `60s`.
2. **Isolated Events (`EventEmitter`):** `EventEmitter` operates strictly within a single Node.js process. Listeners on other instances never receive emissions, and if an instance crashes or restarts during the `2s` notification window, pending notifications in memory are permanently lost.
3. **Recommended Production Architecture:**
   - Keep all Express backend instances **stateless**.
   - Replace per-process `node-cache` with a shared **Redis** cache so invalidation on `PATCH /hubs/:id` applies cluster-wide.
   - Replace in-process `EventEmitter` background work with a durable **message broker / job queue** (e.g., Redis Streams / BullMQ or RabbitMQ) with separate worker consumers and retries.

---

## Installation & Setup

### 1. Prerequisites
- Node.js `v26.7.0` & npm `11.19.0`
- MongoDB `8.2.5` (installed at `/opt/homebrew/Cellar/mongodb-community/8.2.5/bin/mongod`)

### 2. Install Dependencies
```bash
cd "SwiftParcel/backend" && npm install
cd "../frontend" && npm install
```

### 3. Environment Setup
Copy the example files and configure values locally (never commit `.env`):
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
- `backend/.env` uses `PORT=5001` (because macOS `ControlCenter` / AirPlay Receiver occupies port `5000`), `MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel`, and a secure `JWT_SECRET`.
- `frontend/.env` uses `VITE_API_URL=http://localhost:5001/api/v1`.

### 4. Start MongoDB on This macOS Machine
The existing `/opt/homebrew/var/mongodb` directory holds MongoDB `8.2` data (`featureCompatibilityVersion: "8.2"`). Start MongoDB `8.2.5` directly without `--fork` (which is unsupported on macOS in MongoDB 8.2):
```bash
/opt/homebrew/Cellar/mongodb-community/8.2.5/bin/mongod \
  --dbpath /opt/homebrew/var/mongodb \
  --logpath /tmp/swiftparcel-mongodb.log \
  --bind_ip 127.0.0.1 \
  --port 27017
```
> **Warning:** Never run MongoDB `7.0` (`/opt/homebrew/bin/mongod`) against `/opt/homebrew/var/mongodb`.

### 5. Seed Hubs & Create Demo Agent
```bash
cd "SwiftParcel/backend"
npm run seed

AGENT_NAME="<agent-name>" \
AGENT_EMAIL="<agent-email>" \
AGENT_PASSWORD="<secure-password>" \
AGENT_PHONE="<phone>" \
npm run create-agent
```
- `npm run seed` upserts 4 Indian hubs (3 operational: Mumbai, Bengaluru, New Delhi; 1 offline: Chennai) using `$setOnInsert` so reruns produce zero duplicates.
- Register demo customers via `/register` in the UI or `POST /api/v1/auth/register`.

### 6. Start Backend & Frontend
```bash
# Terminal 1 — Backend (http://localhost:5001)
cd "SwiftParcel/backend" && npm start

# Terminal 2 — Frontend (http://localhost:5173)
cd "SwiftParcel/frontend" && npm run dev
```

---

## Testing

```bash
# Backend integration + event unit tests (uses isolated swiftparcel_test DB)
cd "SwiftParcel/backend" && npm test

# Cache MISS/HIT/invalidation benchmark (uses swiftparcel_test DB)
cd "SwiftParcel/backend" && npm run benchmark

# Frontend lint & production build
cd "SwiftParcel/frontend" && npm run lint && npm run build
```

---

## Known Limitations

- **Single-Node Cache & Events:** `node-cache` and `EventEmitter` are in-process by design for this single-instance architecture (see Scaling Analysis above).
- **macOS Port 5000 Conflict:** macOS `ControlCenter` (AirPlay Receiver) binds port `5000`, so the backend defaults to port `5001`.
- **Browser UI E2E Status:** Automated Chrome DevTools browser E2E checks could not connect (`DevToolsActivePort` missing because Chrome remote debugging was not active). Use the manual browser checklist in `PROGRESS.md` / final report to verify interactive UI flows visually.
