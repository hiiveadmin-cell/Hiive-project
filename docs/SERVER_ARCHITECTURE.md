# Government-Scale Server & Hosting Architecture for HiiVE

Because HiiVE is a **Government of Maharashtra** platform, traffic will be bursty: quiet on regular days, followed by **massive spikes** on registration deadline nights, result publication days, and press announcements. Running Express + Supabase on a single small server will crash under those spikes.

Here is the exact recommended production server stack and why each layer is chosen.

---

## 1. Specific Server & Infrastructure Stack

| Layer | Specific Service / Tool | Region & Plan | Why for a Govt Project |
|---|---|---|---|
| **CDN + WAF + DDoS** | **Cloudflare Pro / Enterprise** (or AWS CloudFront + AWS WAF) | Edge POPs across India (Mumbai, Pune, Nagpur) | Serves the static React bundle (`apps/web`) from edge cache. **90%+ of public traffic never hits your origin server.** Blocks DDoS, bots, and SQLi/XSS at the edge. |
| **Compute (API + Workers)** | **AWS ECS Fargate** (or **MeitY-empanelled NIC / Yotta / CtrlS / AWS Mumbai Kubernetes**) running Docker containers | **Mumbai (`ap-south-1`)** across **2+ Availability Zones** | Stateless Express API (`apps/api`) behind an Application Load Balancer (ALB). Auto-scales from 2 to 10+ tasks on CPU/request count with zero-downtime rolling deploys. |
| **Database & Auth & Storage** | **Supabase Paid Pro / Team Plan** (or Self-Hosted Postgres on MeitY cloud if required) | **Mumbai (`ap-south-1`)** | **Mandatory rule:** Connect Express via **Supavisor Transaction Pooler (port `6543`)**, never direct `5432`, so 1,000+ concurrent API requests never exhaust Postgres `max_connections`. Enable Point-in-Time Recovery (PITR). |
| **Cache, Rate Limits & Queue** | **Managed Redis** (AWS ElastiCache or Upstash Redis Mumbai) + **BullMQ** | **Mumbai (`ap-south-1`)** | 1) Caches `/api/public/hackathons`, `/events`, `/results` (sub-5ms reads).<br>2) Distributed rate limiting across all API containers.<br>3) BullMQ background worker containers send confirmation emails, OTPs, CSV/PDF exports, and bulk notifications without blocking registration requests. |
| **Direct File Uploads** | **Supabase Storage** via **Pre-signed Upload URLs** | Mumbai (`ap-south-1`) | Participant solution decks (20 MB), videos (300 MB), and IDs (2 MB) upload **directly from the browser to Storage** using signed URLs — they never pass through Express RAM. |
| **Bot & Abuse Protection** | **Cloudflare Turnstile** (or NIC Captcha) | Edge | Placed on Login, Registration, Grievance, and Visit Booking to stop automated spam/flooding. |
| **Monitoring & Alerts** | **Sentry** (errors) + **Grafana / Prometheus** (latency, DB pool, Redis queue depth) | India / Managed | Alerts on `5xx > 0.5%`, `p95 > 500ms`, or queue backlog before a crash happens. |

---

## 2. Why This Won't Crash Under Heavy Traffic

1. **Idempotency Keys on Registration (`POST /api/public/registrations`)**:
   On deadline day, users click "Submit" multiple times when impatient. Every submission carries a client-generated `Idempotency-Key` stored in Redis/Postgres so duplicate clicks return the original reference number instead of creating duplicate rows.
2. **Async Queueing (Fast 202 Response)**:
   When a team registers, Express validates the payload with Zod, writes the row to Postgres, enqueues email/SMS/PDF jobs into BullMQ, and responds immediately (`< 120ms`).
3. **Stateless API**:
   Sessions use short-lived JWTs + Redis/DB idle tracking (30-min inactivity logout). No server-side memory sessions (`express-session` MemoryStore is forbidden), so any container can serve any request.
4. **Health Checks & Graceful Shutdown**:
   `GET /healthz` (liveness) and `GET /readyz` (verifies DB/Redis reachability). On `SIGTERM`, Express drains in-flight requests before exiting.

---

## 3. Government of Maharashtra Compliance Checklist
- **Data Residency**: All servers, database, Redis, and object storage buckets pinned strictly to **India (`ap-south-1` Mumbai / Pune / Hyderabad)**.
- **MeitY Cloud Check**: Confirm with the department/Deloitte whether **MeitY-empanelled Cloud** (NIC MeghRaj, Yotta, CtrlS, AWS Mumbai Gov/Commercial) is mandatory. If Supabase Cloud is not on the approved vendor list for production, deploy **self-hosted Supabase / PostgreSQL 16 + PgBouncer + MinIO** on a MeitY-empanelled VM/cluster — the SQL migrations in `supabase/migrations/` and Express API work identically without code changes.
- **DPDP Act (2023)**: Encrypt PII at rest and in transit (TLS 1.3), mask IDs/emails for Jury & Partner roles, record explicit consent timestamps, and store immutable audit logs.
- **CERT-In Security Audit**: Run OWASP ZAP, dependency scans, and schedule a **CERT-In empanelled auditor** VAPT pass before public launch.
- **GIGW / WCAG 2.1 AA**: Bilingual EN/MR, font scaling (`A- / A / A+`), high contrast mode, skip links, keyboard-navigable honeycomb & wizards, `prefers-reduced-motion`.
