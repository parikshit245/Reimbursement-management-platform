<div align="center">

<h1>
  <img src="https://img.shields.io/badge/⚡-ExpenseFlow-1558D6?style=for-the-badge&logoColor=white" alt="ExpenseFlow" />
</h1>

<p align="center">
  <strong>Production-grade expense reimbursement platform with a dynamic multi-step approval workflow engine.</strong><br/>
  Built for teams that need flexible, auditable, and race-condition-safe approval processes.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-00C7B7?style=flat-square&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Express.js-5-000000?style=flat-square&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/TailwindCSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/JWT-Auth-000000?style=flat-square&logo=jsonwebtokens&logoColor=white" />
</p>

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Database Schema](#-database-schema)
- [Dynamic Workflow Engine](#-dynamic-workflow-engine)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-reference)
- [Role Permissions](#-role-permissions)
- [Security](#-security)
- [UI & Theming](#-ui--theming)

---

## 🌟 Overview

**ExpenseFlow** is a full-stack expense reimbursement management system built for companies that need structured, multi-level approval workflows. At its core is a **dynamic workflow engine** that supports configurable approval rules — percentage-based, specific-user, or hybrid — with full audit trails and race-condition-safe concurrent approval handling via PostgreSQL row-level locking.

The system supports three roles (Admin, Manager, Employee), multi-company isolation, receipt image uploads, and a beautifully designed UI with dark/light theme toggle.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| **Dynamic Workflow Engine** | Admins design approval workflows with multiple steps and rules (PERCENTAGE / SPECIFIC / HYBRID) |
| **Multi-Step Approvals** | Expenses flow through sequential approval steps automatically |
| **Race-Condition Safety** | PostgreSQL `SELECT ... FOR UPDATE` row locking prevents duplicate approvals |
| **Manager Auto-Resolution** | "Manager step" type automatically routes to the submitter's assigned manager |
| **Admin Override** | Admins can forcefully approve or reject any pending expense |
| **Audit Trail** | Every approval action is logged with timestamp, actor, comment, and step |
| **Multi-Company** | Complete data isolation per company with separate workflow templates |
| **Receipt Uploads** | Base64 image attachments on expense submissions |
| **Dark / Light Theme** | Professional CSS-variable-based theming with persistent preference |
| **Role-Based Access** | Three distinct roles with full authorization enforcement on every endpoint |
| **JWT Authentication** | Stateless auth with configurable token expiry |

---

## 🛠 Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| **Node.js 18+** | Runtime |
| **Express.js 5** | HTTP framework |
| **PostgreSQL (Neon)** | Primary database (serverless) |
| **pg / pg-pool** | PostgreSQL client with connection pooling |
| **bcryptjs** | Password hashing (cost factor 12) |
| **jsonwebtoken** | JWT generation and verification |
| **Joi** | Request body validation |
| **uuid** | UUID v4 generation |
| **dotenv** | Environment configuration |

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** | UI framework |
| **Vite 5** | Build tool and dev server |
| **React Router v6** | Client-side routing |
| **Tailwind CSS 3** | Utility CSS |
| **Axios** | HTTP client |
| **Recharts** | Data visualization (bar charts) |
| **Lucide React** | Icon library |
| **date-fns** | Date formatting |
| **react-hot-toast** | Toast notifications |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (React)                        │
│  LoginPage  RegisterPage  EmployeeDashboard  ManagerDashboard│
│  AdminPanel  ExpenseDetail  ApprovalTimeline  ExpenseForm    │
│                                                              │
│  Context: AuthContext · ThemeContext                         │
│  Services: Axios API client (JWT Bearer token)              │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP / REST
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (Express.js)                       │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  Auth Routes │  │Expense Routes│  │ Approval Routes  │  │
│  │  /auth/*     │  │ /expenses/*  │  │  /approvals/*    │  │
│  └──────┬───────┘  └──────┬───────┘  └─────────┬────────┘  │
│         │                 │                     │            │
│  ┌──────▼─────────────────▼─────────────────────▼────────┐  │
│  │              Middleware Layer                           │  │
│  │   authenticate · authorize · validate · errorHandler   │  │
│  └────────────────────────┬───────────────────────────────┘  │
│                           │                                  │
│  ┌────────────────────────▼───────────────────────────────┐  │
│  │              Service Layer (Business Logic)             │  │
│  │  auth.service · expense.service · approval.service     │  │
│  │  workflow.service · user.service                       │  │
│  └────────────────────────┬───────────────────────────────┘  │
└──────────────────────────┬──────────────────────────────────┘
                           │ pg-pool
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  PostgreSQL (Neon Serverless)                 │
│                                                              │
│  companies · users · workflows · workflow_steps             │
│  step_approvers · expenses · expense_steps · approval_logs  │
│  categories                                                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🗃 Database Schema

```sql
companies          -- Multi-tenant isolation
├── id (UUID PK)
├── name
└── default_currency

users              -- Employees, Managers, Admins per company
├── id (UUID PK)
├── company_id (FK → companies)
├── email (UNIQUE)
├── password_hash
├── full_name
├── role           -- ADMIN | MANAGER | EMPLOYEE
└── manager_id     -- Self-referential FK

workflows          -- Approval workflow templates
├── id (UUID PK)
├── company_id (FK)
├── name
└── is_default     -- Used automatically for new expenses

workflow_steps     -- Ordered steps in a workflow template
├── id (UUID PK)
├── workflow_id (FK)
├── step_order
├── rule_type      -- PERCENTAGE | SPECIFIC | HYBRID
├── rule_value     -- JSONB: { threshold, required_user_id }
└── is_manager_step

step_approvers     -- Users assigned to each workflow step
├── step_id (FK)
└── user_id (FK)

expenses           -- Submitted expense records
├── id (UUID PK)
├── user_id (FK)
├── company_id (FK)
├── workflow_id (FK)
├── amount
├── currency
├── category_id (FK)
├── description
├── receipt_url    -- Base64 or URL
├── expense_date
├── status         -- PENDING | APPROVED | REJECTED
└── current_step_order

expense_steps      -- Runtime copy of workflow steps per expense
├── id (UUID PK)
├── expense_id (FK)
├── step_order
├── approver_id (FK → users)
├── rule_type
├── rule_value     -- JSONB
├── status         -- PENDING | APPROVED | REJECTED | SKIPPED
└── acted_at

approval_logs      -- Full immutable audit trail
├── id (UUID PK)
├── expense_id (FK)
├── user_id (FK)
├── action         -- APPROVED | REJECTED | OVERRIDDEN | SUBMITTED
├── comment
├── step_order
└── created_at

categories         -- Expense categories per company
├── id (UUID PK)
├── company_id (FK)
└── name
```

---

## ⚙️ Dynamic Workflow Engine

The core of ExpenseFlow is a **3-phase approval engine** that executes inside a single PostgreSQL transaction.

### Phase 1 — Workflow Instantiation
When an expense is submitted, the active workflow template is **cloned** into `expense_steps`:
- Each `workflow_step` → one or more `expense_steps` rows (one per approver)
- **Manager steps** are dynamically resolved: the employee's `manager_id` replaces the template placeholder
- Expenses start at `current_step_order = 1`

### Phase 2 — Approval Rule Evaluation
When an approver acts, the engine runs inside a transaction:

```
BEGIN
  SELECT ... FOR UPDATE   ← lock the expense row
  SELECT ... FOR UPDATE   ← lock the actor's step row
  UPDATE expense_steps    ← record the action
  INSERT approval_logs    ← write to audit trail

  if REJECTED:
    UPDATE expense_steps SET status = 'SKIPPED' (all remaining)
    UPDATE expenses SET status = 'REJECTED'
    COMMIT

  if APPROVED:
    evaluateRule()         ← check if step condition is satisfied
    if not satisfied:
      COMMIT (waiting for more approvers)
    if satisfied:
      find next step_order with PENDING rows
      if no next step → UPDATE expenses SET status = 'APPROVED'
      else → UPDATE expenses SET current_step_order = next
      COMMIT
ROLLBACK on any error
```

### Rule Types

| Rule | Behavior |
|---|---|
| `PERCENTAGE` | `approved_count / total_approvers >= threshold` (e.g. 50%, 75%, 100%) |
| `SPECIFIC` | A precisely designated user must approve |
| `HYBRID` | Either the percentage threshold **or** the specific user approves — whichever comes first |

### Phase 3 — Admin Override
Admins can bypass the workflow at any point:
- All pending `expense_steps` are marked `SKIPPED`
- The expense is set to `APPROVED` or `REJECTED` immediately
- An `OVERRIDDEN` audit log entry is written (`step_order = -1`)

---

## 📁 Project Structure

```
Vit-Oodo-Hackathon/
├── backend/
│   ├── src/
│   │   ├── controllers/            # HTTP handlers (thin layer)
│   │   │   ├── auth.controller.js
│   │   │   ├── expense.controller.js
│   │   │   ├── approval.controller.js
│   │   │   ├── workflow.controller.js
│   │   │   └── admin.controller.js
│   │   ├── routes/                 # Express router definitions
│   │   │   ├── auth.routes.js
│   │   │   ├── expense.routes.js
│   │   │   ├── approval.routes.js
│   │   │   ├── workflow.routes.js
│   │   │   ├── admin.routes.js
│   │   │   └── shared.routes.js    # Categories, users lookup
│   │   ├── services/               # All business logic
│   │   │   ├── auth.service.js     # Registration, login, JWT
│   │   │   ├── expense.service.js  # Submit, list, detail
│   │   │   ├── approval.service.js # Core workflow engine
│   │   │   ├── workflow.service.js # Template CRUD
│   │   │   └── user.service.js     # User management
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js  # JWT verify + role check
│   │   │   ├── validate.middleware.js
│   │   │   └── error.middleware.js # Centralized error handler
│   │   ├── validators/             # Joi validation schemas
│   │   ├── db/
│   │   │   ├── index.js            # pg-pool connection + helpers
│   │   │   └── migrate.js          # Schema migration runner
│   │   ├── utils/
│   │   │   └── response.js         # Standardized API responses
│   │   └── index.js                # Express app entry point
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── EmployeeDashboard.jsx   # Stats, charts, expense list
    │   │   ├── ManagerDashboard.jsx    # Pending approvals table
    │   │   ├── AdminPanel.jsx          # Workflow builder, user mgmt, all expenses
    │   │   └── ExpenseDetail.jsx       # Full expense + approval timeline
    │   ├── components/
    │   │   ├── Layout.jsx              # Sidebar navigation + theme toggle
    │   │   ├── ExpenseForm.jsx         # Submit expense modal
    │   │   ├── ApprovalTimeline.jsx    # Visual step-by-step audit display
    │   │   └── StatusBadge.jsx         # Colored status pills
    │   ├── context/
    │   │   ├── AuthContext.jsx         # Auth state + login/logout/signup
    │   │   └── ThemeContext.jsx        # Dark/light mode state
    │   ├── services/
    │   │   └── api.js                  # Axios instance + all API calls
    │   ├── App.jsx                     # Routes + role-based redirect
    │   ├── main.jsx                    # React root + providers
    │   └── index.css                   # CSS variables theming system
    ├── tailwind.config.js
    └── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18 or higher
- **npm** 9 or higher
- A **Neon PostgreSQL** database (free tier at [neon.tech](https://neon.tech))

---

### Step 1 — Clone the Repository

```bash
git clone https://github.com/your-username/Vit-Oodo-Hackathon.git
cd Vit-Oodo-Hackathon
```

---

### Step 2 — Set Up the Database

1. Go to [neon.tech](https://neon.tech) and create a free account
2. Create a new project
3. Copy the **connection string** (format: `postgresql://user:pass@host/dbname?sslmode=require`)

---

### Step 3 — Configure the Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your values (see [Environment Variables](#-environment-variables)).

---

### Step 4 — Run Database Migration

```bash
cd backend
npm install
npm run migrate
```

This creates all tables, indexes, and the UUID extension in your Neon database.

---

### Step 5 — Start the Backend

```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:5000`

---

### Step 6 — Start the Frontend

```bash
cd ../frontend
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

### Step 7 — First-Time Setup

1. Visit `/register` to create your company and Admin account
2. Log in as **Admin** at `/login`
3. Go to **Admin Panel → Workflows** → create an approval workflow
4. Go to **Admin Panel → Users** → add team members (Managers, Employees)
5. Employees can now submit expenses that flow through your workflow

---

## 🔧 Environment Variables

### Backend (`backend/.env`)

```env
# Database — Neon PostgreSQL connection string
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require

# JWT secret — minimum 32 characters, use a random string
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long

# Token expiry
JWT_EXPIRES_IN=7d

# Server port
PORT=5000

# Environment
NODE_ENV=development

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)

```env
# Backend API base URL
VITE_API_URL=http://localhost:5000
```

---

## 📡 API Reference

All responses follow the format:
```json
{
  "success": true,
  "data": { ... },
  "pagination": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/auth/signup` | Public | Register new company + Admin user |
| `POST` | `/auth/login` | Public | Login and receive JWT token |

### Expenses

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/expenses` | Any | Submit a new expense |
| `GET` | `/expenses/my` | Any | Get my own expenses (paginated, filterable) |
| `GET` | `/expenses` | Admin / Manager | Get all company expenses |
| `GET` | `/expenses/:id` | Any | Get expense detail + steps + audit log |
| `DELETE` | `/expenses/:id` | Owner | Soft-delete an expense |

### Approvals

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/approvals/pending` | Any | Get expenses pending my approval |
| `POST` | `/approvals/:id/approve` | Approver | Approve an expense |
| `POST` | `/approvals/:id/reject` | Approver | Reject an expense |

### Workflows

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/workflows` | Admin | Create a workflow template |
| `GET` | `/workflows` | Admin / Manager | List all workflow templates |
| `DELETE` | `/workflows/:id` | Admin | Delete a workflow template |

### Admin

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/admin/users` | Admin | Create a new user in the company |
| `GET` | `/admin/users` | Admin | List all company users |
| `POST` | `/admin/expenses/:id/override` | Admin | Force approve or reject an expense |

### Shared (Lookup)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/categories` | Any | List expense categories |
| `GET` | `/api/users` | Any | List users (for approver selection) |

---

## 👤 Role Permissions

| Feature | Employee | Manager | Admin |
|---------|:--------:|:-------:|:-----:|
| Submit expense | ✅ | ✅ | ✅ |
| View own expenses | ✅ | ✅ | ✅ |
| View all expenses | ❌ | ✅ | ✅ |
| Approve / Reject expenses | ❌ | ✅ | ✅ |
| Create workflow templates | ❌ | ❌ | ✅ |
| Create users | ❌ | ❌ | ✅ |
| Admin override expenses | ❌ | ❌ | ✅ |
| Access Admin Panel | ❌ | ❌ | ✅ |

---

## 🛡️ Security

| Measure | Implementation |
|---------|---------------|
| **Password hashing** | `bcryptjs` with cost factor 12 |
| **JWT authentication** | RS256-compatible HS256 signed tokens with configurable expiry |
| **Role-based authorization** | `authorize(...roles)` middleware on every protected route |
| **Row-level locking** | `SELECT ... FOR UPDATE` prevents race conditions in concurrent approvals |
| **Database transactions** | All multi-step operations wrapped in `BEGIN / COMMIT / ROLLBACK` |
| **Input validation** | `Joi` schemas on all POST/PATCH endpoints |
| **CORS** | Restricted to `FRONTEND_URL` origin only |
| **Soft deletes** | `deleted_at` timestamps preserve data integrity |
| **Multi-tenant isolation** | Every query scoped to `company_id` |
| **Error sanitization** | Global error handler strips stack traces in production |

---

## 🎨 UI & Theming

The frontend uses a **CSS-variable-based theming system** with Tailwind CSS class-based dark mode.

### Theme Toggle
A **Sun/Moon toggle button** appears in:
- The sidebar header (authenticated pages)
- The top-right corner of Login and Register pages

The preference is persisted in `localStorage` and applied by toggling `.dark` / `.light` on `<html>`.

### Theme Architecture
```css
/* Dark mode — deep navy + corporate blue */
.dark {
  --btn-primary-bg: #1558D6;
  --bg-primary:     #060810;
  --accent:         #1558D6;
  /* ... */
}

/* Light mode — white + corporate blue */
.light {
  --btn-primary-bg: #1558D6;
  --bg-primary:     #f0f4ff;
  --accent:         #1558D6;
  /* ... */
}
```

All components consume `var(--*)` CSS variables — no hardcoded colors — making both themes consistent across every page.

### Reusable Component Classes
| Class | Description |
|-------|-------------|
| `.glass-card` | Frosted glass card with backdrop blur |
| `.btn-primary` | Blue CTA button |
| `.btn-secondary` | Subtle secondary action |
| `.btn-danger` | Red destructive action |
| `.btn-success` | Green success action |
| `.input-field` | Themed form inputs |
| `.badge-pending/approved/rejected` | Colored status pills |
| `.sidebar-link` | Nav link with hover state |
| `.table-header/cell/row` | Themed table elements |

---

## 📜 License

This project was built for the **VIT × Odoo Hackathon**.

---

<div align="center">
  <p>Built with ❤️ by the VIT Hackathon Team</p>
  <p>
    <a href="http://localhost:5173/login">Live Demo</a> ·
    <a href="#-getting-started">Get Started</a> ·
    <a href="#-api-reference">API Docs</a>
  </p>
</div>
