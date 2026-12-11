# HiiVE Platform — Full-Stack Clone (React + Node/Express + Supabase + Framer Motion)

Production-ready monorepo rebuilding the **Honourable Innovation Ideas Venture Ecosystem (HiiVE)** (Government of Maharashtra) platform with React 18, TypeScript, Framer Motion, Node.js/Express, Redis/BullMQ, and Supabase (Mumbai `ap-south-1`).

---

## Project Structure

```
.
├── apps/
│   ├── api/                 # Express + TypeScript REST API, JWT+OTP auth, RBAC, BullMQ, Rate limits
│   └── web/                 # React 18 + Vite + Framer Motion SPA (Public site + 5 Role Consoles)
├── packages/
│   └── shared/              # Shared TypeScript types, business rules, EN/MR constants, 24-app seed data
├── supabase/
│   ├── config.toml          # Local Supabase project config (Mumbai target in production)
│   ├── migrations/          # PostgreSQL + RLS schema (001_initial_schema.sql)
│   └── seed.sql             # Initial hackathons & demo user seed SQL
├── docs/
│   ├── SPEC.md              # Route map, roles/RBAC matrix, business rules, design tokens
│   └── SERVER_ARCHITECTURE.md  # High-traffic Government hosting & stability blueprint
├── load-tests/
│   └── k6-baseline.js       # Government-scale traffic load test (p95 < 500ms target)
└── docker-compose.yml       # Local multi-container stack (Redis + API + Web)
```

---

## Quick Start (Zero-Config Demo Mode)

The React app works out of the box with no database setup required (`localStorage` + the exact 24 applications, 8 mentors, and 11 console users from the original prototype).

```bash
# 1. Install dependencies from the workspace root
npm install

# 2. Start Express API (Demo Mode) in terminal 1
npm run dev:api

# 3. Start React + Vite frontend in terminal 2
npm run dev:web
```

Open `http://localhost:5173` in your browser.
- **Public Portal**: Home (interactive 8-cell Honeycomb), Domains, Hackathons, Legrand Participant Guide & 3-Gate Self-Score Check, Team Registration Wizard, Mentor Registration, Visit Booking (QR E-Pass), Events (`.ics`), Grievance Tracker, EN/मराठी switcher, A-/A/A+ & High Contrast mode.
- **Role Consoles (`#/admin/login`)**: Sign in with any demo role (Superadmin, HiiVE Admin, Jury, Industry Partner, Mentor) using password `Hiive@2026` or one-click Demo Accounts.

---

## Connecting a New Supabase Project (Mumbai `ap-south-1`)

1. Create a **Paid Pro/Team Supabase project** in **Mumbai (`ap-south-1`)**.
2. Push schema & RLS policies:
   ```bash
   npx supabase link --project-ref <YOUR_PROJECT_REF>
   npx supabase db push
   ```
3. Copy `apps/api/.env.example` to `apps/api/.env` and set:
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`
   - `DATABASE_URL` using the **Supavisor transaction pooler** (`port 6543`)
   - `DEMO_MODE=false`
4. Copy `apps/web/.env.example` to `apps/web/.env` and set `VITE_API_URL` and `VITE_DEMO_MODE=false`.

---

## Server & Traffic Architecture Summary

See [`docs/SERVER_ARCHITECTURE.md`](./docs/SERVER_ARCHITECTURE.md) for the complete Government of Maharashtra production blueprint:
- **Edge & CDN**: Cloudflare Pro/Enterprise (India PoPs) + WAF + DDoS + Turnstile CAPTCHA
- **API Compute**: Containerized Node 20/Express behind ALB across **2+ Availability Zones in Mumbai (`ap-south-1`)** (or MeitY-empanelled cloud: NIC/Yotta/CtrlS/AWS Mumbai) with zero-downtime rolling deploys
- **Database**: Paid Supabase Pro/Team (`ap-south-1`) via **Supavisor port 6543**
- **Async & Burst Protection**: Redis (rate limiting + response cache) + BullMQ workers (emails, bulk screening, CSV/PDF jobs) + `Idempotency-Key` deduplication on registration
- **Compliance**: DPDP Act data residency in India, GIGW & WCAG 2.1 AA accessibility, CERT-In empanelled security audit before go-live
