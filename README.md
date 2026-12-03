# FreelanceConnect — Freelancer Discovery & Direct Connection Platform

A full-stack **Freelancer Discovery and Direct Connection Platform** built with **React.js (Vite)**, **Pure CSS**, **Node.js**, **Express.js**, and **SQLite (`better-sqlite3`)**.

FreelanceConnect enables freelancers to create professional profiles, list skills, and publish portfolio case studies, while allowing registered clients to search, explore portfolios, and connect directly via **email (`mailto:`)** and **phone (`tel:`)** — without booking systems, payment gateways, bidding, subscriptions, or real-time chat.

---

## Technology Stack

- **Frontend:** React 19, Vite 8, JavaScript (ES6+), Pure CSS, React Router DOM, Lucide React
- **Backend:** Node.js, Express.js, REST API
- **Database:** SQLite (`better-sqlite3`, WAL mode, foreign keys enforced)
- **Security & Uploads:** `bcryptjs`, `jsonwebtoken` (HttpOnly cookies), Double-Submit CSRF protection, `helmet`, `cors`, `express-rate-limit`, `express-validator`, `multer` (local image uploads with magic-byte verification)

---

## Folder Structure

```text
Sabari2/
├── .gitignore
├── README.md
├── client/                         # React + Vite frontend
│   ├── .env                        # Local frontend environment variables
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── components/             # Common UI, freelancer cards, layout
│       ├── context/                # AuthContext, DataContext, ToastContext
│       ├── hooks/
│       ├── layouts/                # PublicLayout, DashboardLayout
│       ├── pages/                  # Public, Auth, Freelancer, Client, Admin pages
│       ├── routes/                 # AppRoutes, ProtectedRoute
│       ├── services/               # apiClient, apiConfig & REST API service modules
│       ├── styles/                 # Pure CSS theme & layout stylesheets
│       └── utils/                  # Validators & profile helpers
└── server/                         # Node.js + Express + SQLite backend
    ├── .env                        # Local backend secrets (excluded from git)
    ├── .env.example
    ├── .gitignore
    ├── app.js                      # Express app factory
    ├── server.js                   # Server entrypoint & graceful shutdown
    ├── package.json
    ├── config/
    │   └── database.js             # Relative SQLite path & WAL/FK connection manager
    ├── controllers/                # Route handlers for auth, users, portfolios, admin
    ├── database/
    │   ├── freelanceconnect.db     # SQLite database file (auto-created)
    │   ├── initialize.js           # Idempotent schema, category & admin initialization
    │   └── schema.sql              # Relational SQLite tables & indexes
    ├── middleware/                 # Auth, role, CSRF, Multer uploads, validation, errors
    ├── routes/                     # Modular Express routers
    ├── scripts/
    │   ├── seedAdmin.js            # Environment-based idempotent admin seed script
    │   └── seedDemo.js             # Optional sample freelancer/client seed script
    ├── services/                   # Shared SQLite query & mapping helpers
    ├── tests/
    │   └── api.test.js             # Automated API, security & persistence tests
    ├── uploads/
    │   ├── profiles/               # Uploaded freelancer & client profile photos
    │   ├── covers/                 # Uploaded freelancer cover banners
    │   └── portfolios/             # Uploaded portfolio project images
    └── utils/                      # Response wrappers, validators, file helpers
```

---

## Database Setup & Locations

- **Database file:** `server/database/freelanceconnect.db`
- **Schema file:** `server/database/schema.sql`
- **Uploaded images:** `server/uploads/{profiles,covers,portfolios}/`

No separate SQLite server or GUI tool is required. When the backend starts (`npm start` or `npm run dev`), `server/database/initialize.js` automatically:
1. Creates `server/database/` and `server/uploads/*` directories if missing.
2. Creates `freelanceconnect.db` in WAL mode with `PRAGMA foreign_keys = ON`.
3. Executes `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS` from `schema.sql` (never dropping existing tables).
4. Seeds the 10 default service categories idempotently.
5. Creates the initial Admin account from `.env` if no admin exists yet.

---

## Environment Configuration

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env` and update values:

```env
PORT=5000
NODE_ENV=development

DATABASE_PATH=./database/freelanceconnect.db

JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRE=1d

CLIENT_URL=http://localhost:5173

ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_strong_password

MAX_FILE_SIZE=5242880
```

### Frontend (`client/.env`)

Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Installation & Running Both Servers

### 1. Backend Setup

```bash
cd server
npm install
npm run seed:admin
npm run dev
```

*(Optional)* To populate sample freelancer and client demonstration accounts:

```bash
cd server
npm run seed:demo
```

### 2. Frontend Setup

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

- **Frontend URL:** `http://localhost:5173`
- **Backend API URL:** `http://localhost:5000/api`
- **Health Check:** `GET http://localhost:5000/api/health`

---

## Admin Account Initialization

1. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`.
2. Run `npm run seed:admin` inside `server/` (or start the server, which also runs idempotent initialization).
3. Sign in at `http://localhost:5173/login/admin` using the configured `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
4. Existing admin credentials are never overwritten on server restarts.

---

## API Endpoints Summary

### Health & Authentication
- `GET /api/health` — Server and SQLite connection status
- `GET /api/auth/csrf-token` — Issue CSRF cookie & token
- `POST /api/auth/register/freelancer` — Register freelancer + profile in one transaction
- `POST /api/auth/register/client` — Register client account
- `POST /api/auth/login` — Login for freelancers and clients
- `POST /api/auth/admin/login` — Dedicated admin login
- `GET /api/auth/me` — Verify active session cookie
- `POST /api/auth/logout` — Clear authentication cookie
- `PUT /api/auth/change-password` — Change password with current password check

### Public Discovery, Categories, Skills & Contact
- `GET /api/freelancers` — Search, filter, sort, and paginate active freelancers
- `GET /api/freelancers/featured` — Featured active freelancers
- `GET /api/freelancers/:id` — Public freelancer profile (no email/phone exposed)
- `GET /api/freelancers/:id/portfolios` — Public portfolio projects of an active freelancer
- `GET /api/freelancers/:id/contact` — Protected direct email & phone (active Client accounts only)
- `GET /api/categories` — All categories with active & total freelancer counts
- `GET /api/skills` — All normalized skills
- `POST /api/contact` — Submit public contact form message

### Freelancer Workspace (Freelancer Role)
- `GET /api/freelancers/me` & `PUT /api/freelancers/me`
- `POST /api/freelancers/me/profile-image` & `POST /api/freelancers/me/cover-image`
- `GET /api/freelancers/me/dashboard`
- `GET /api/freelancers/me/skills`, `POST /api/freelancers/me/skills`, `PUT /api/freelancers/me/skills/:id`, `DELETE /api/freelancers/me/skills/:id`
- `GET /api/portfolios/me`, `POST /api/portfolios`, `GET /api/portfolios/:id`, `PUT /api/portfolios/:id`, `DELETE /api/portfolios/:id`

### Client Workspace (Client Role)
- `GET /api/clients/me`, `PUT /api/clients/me`, `POST /api/clients/me/profile-image`, `GET /api/clients/me/dashboard`

### Admin Console (Admin Role)
- `GET /api/admin/dashboard`, `PUT /api/admin/profile`
- `GET /api/admin/freelancers`, `GET /api/admin/freelancers/:id`, `PATCH /api/admin/freelancers/:id/status`, `DELETE /api/admin/freelancers/:id`
- `GET /api/admin/clients`, `GET /api/admin/clients/:id`, `PATCH /api/admin/clients/:id/status`, `DELETE /api/admin/clients/:id`
- `GET /api/admin/portfolios`, `GET /api/admin/portfolios/:id`, `DELETE /api/admin/portfolios/:id`
- `POST /api/admin/categories`, `PUT /api/admin/categories/:id`, `DELETE /api/admin/categories/:id`
- `GET /api/admin/contact-messages`, `PATCH /api/admin/contact-messages/:id/status`, `DELETE /api/admin/contact-messages/:id`

---

## Testing

### Backend Automated Tests (Isolated Temporary SQLite DB)

```bash
cd server
npm test
```

### Frontend Lint & Production Build

```bash
cd client
npm run lint
npm run build
```

---

## Transferring the Project to Another Computer

1. Copy the project repository (or clone from GitHub). All database paths are resolved relative to `server/`.
2. Create `server/.env` from `server/.env.example` and `client/.env` from `client/.env.example`.
3. Run `npm install` in both `server/` and `client/`.
4. Run `npm run seed:admin` in `server/` to initialize a fresh database, default categories, and admin user.
5. **Data Backup Note:** User data (`server/database/freelanceconnect.db`) and uploaded images (`server/uploads/*`) are excluded from `.gitignore` and require a separate backup/transfer when migrating live user data between machines.
