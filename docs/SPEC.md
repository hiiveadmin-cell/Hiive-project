# HiiVE Platform — Technical Specification (Extracted from `hiive-website13NovV2.html`)

## 1. Overview
HiiVE (High Impact and Innovation Venture Ecosystem) is a Government of Maharashtra innovation & hackathon platform supporting **5 focus domains**, **2 active hackathons** (Legrand-HiiVE Sustainable Packaging Solutions Challenge & AI for Rural Healthcare Systems Challenge), **bilingual EN/MR UI**, **WCAG 2.1 AA / GIGW accessibility controls**, and **5 authenticated console roles** plus unauthenticated Participant registration.

---

## 2. Route Map

### Public Routes
| Hash (Original) | React Router Path | Page / Feature |
|---|---|---|
| `#home`, `#home/objectives`, `#home/hackathons` | `/` | Home (Hero, 8-cell Interactive Honeycomb, Objectives, Journey & Ecosystem Infographics, 4 Pillars Hub, 5 Domains, Hackathons, Quick Services, CTA) |
| `#domain/:key` | `/domain/:key` | Focus Domain (`ai`, `technology`, `agriculture`, `healthcare`, `education`) |
| `#hackathons/:id` / `#hackathons/:id/register` | `/hackathons/:id/register` | 5-step Participant Registration Wizard (auto-save draft, Example Data toggle, file validation, sustainability/qualitative questions, Legrand guide gate) |
| `#hackathons/:id/mentor` | `/hackathons/:id/mentor` | 5-step Mentor Registration Wizard |
| `#hackathons/:id/results` / `#hackathons/results` | `/hackathons/:id/results` | Published Results & Waitlists (or sample layout) |
| `#hackathons/guidelines/:id` | `/hackathons/guidelines/:id` | Participant Guide (for Legrand: 12-section scroll-tracked guide + interactive Score Check widget + mandatory read confirmation) |
| `#events` | `/events` | Events Calendar (filter by type & online/in-person, `.ics` download, Register Interest modal) |
| `#visit` | `/visit` | 3-step Center Visit Booking Wizard (date chips, seat-counted time slots, QR E-Pass + `.ics` export) |
| `#grievance` / `#grievance/track` | `/grievance` & `/grievance/track` | Grievance & Feedback Submission + Ticket Status Timeline Tracker |
| `#partners` | `/partners` | Our Partners (Legrand, IICARE Foundation) |
| `#about` | `/about` | About HiiVE (Story, Vision & Mission, 4 Pillars, 8 Objectives) |
| `#help` | `/help` | Help & FAQs (live search filter + contacts) |

### Console / Dashboard Routes (`/admin/*`)
| Route | Title | Allowed Roles |
|---|---|---|
| `/admin` / `/admin/login` | Sign in (Email/Password + 6-digit OTP) | Public (unauthenticated) |
| `/admin/dashboard` | Dashboard (Admin/Superadmin/Jury/Partner) / My Teams (Mentor) | All authenticated roles |
| `/admin/applications` | Applications List (filters, search, sorting, CSV export) | Superadmin, HiiVE Admin, Jury, Partner |
| `/admin/app/:ref` | Application Detail (Idea, Team, Media, Q&A, Mentors, Screening, Scoring) | All authenticated roles (within scope) |
| `/admin/mentors` | Mentors Directory (Pending/Approved/Rejected, CSV export) | Superadmin, HiiVE Admin, Partner |
| `/admin/mentor/:id` | Mentor Profile & Verification (Approve/Reject/Withdraw) | Superadmin, HiiVE Admin, Partner (view only) |
| `/admin/schedule` / `/admin/schedule/:hk` | Evaluation Schedule (4-step Admin scheduler / Jury availability & sessions) | Superadmin, HiiVE Admin, Jury |
| `/admin/results` / `/admin/results/:hk` | Shortlist & Results (Configure, Generate Draft, Publish, Withdraw) | Superadmin, HiiVE Admin |
| `/admin/team` | Team & Access Management + Role Permissions Matrix + Reset | Superadmin only |
| `/admin/audit` | Searchable Audit Log + CSV Export | Superadmin, HiiVE Admin |

---

## 3. Roles & Permissions Matrix (`CAN`)
| Permission | Superadmin | HiiVE Admin | Jury Member | Industry Partner | Mentor |
|---|:---:|:---:|:---:|:---:|:---:|
| View applications in scope (`viewAll` / hackathon scope) | ✓ | ✓ | ✓ (assigned) | ✓ (assigned) | Assigned teams only |
| See contact details & ID documents (`pii`) | ✓ | ✓ | — | — | Contact only; no IDs |
| Score applications (`score`) | ✓ | ✓ | ✓ | — | — |
| Screen eligibility (`screen`) | ✓ | ✓ | — | — | — |
| Review & approve mentors (`approveMentor`) | ✓ | ✓ | — | View only | — |
| Assign mentors to teams (`assignMentor`) | ✓ | ✓ | — | ✓ | — |
| See team progress & log mentoring sessions | ✓ | ✓ | — | Progress only | ✓ |
| Share jury availability (`availability`) | — | — | ✓ | — | — |
| Build evaluation schedule & notify teams (`schedule`) | ✓ | ✓ | — | — | — |
| Shortlist, generate & publish results (`shortlist`, `publish`) | ✓ | ✓ | — | — | — |
| Withdraw a published result (`unpublish`) | ✓ | — | — | — | — |
| Export CSV (`export`) | ✓ | ✓ | — | — | — |
| View Audit Log (`audit`) | ✓ | ✓ | — | — | — |
| Manage team members & access (`team`, `reset`) | ✓ | — | — | — | — |

---

## 4. Business Rules (Extracted from Source HTML)
1. **Inactivity Timeout (`ADM_IDLE`)**: 30 minutes (`30 * 60 * 1000` ms). Activity (`click`, `keydown`) refreshes expiry; checked every 30s.
2. **2-Step Sign-in + Lockout**: Email + password verified, then 6-digit OTP. 5 failed password attempts or 3 wrong OTP codes trigger a 60-second lockout (`admLock`).
3. **Auto Eligibility Checks (`autoChecks`)**:
   - Team size within hackathon limits (`biodegradable-packaging`: 2–4; `rural-health-ai`: 1–5)
   - Government ID uploaded for every member
   - Maharashtra address proof required whenever ID type is `pan`
   - Team `state === 'Maharashtra'`
   - Solution deck + solution video (duration `<= 300` seconds) uploaded
   - All 6 qualitative questions answered (`>= 50` chars each, max `1000`)
   - Citizenship & Maharashtra residency declaration checked
4. **Weighted Scoring (`critTotal`)**:
   - `biodegradable-packaging` (Rulebook, 7 criteria): A (25%), B (20%), C (15%), D (15%), E (10%), F (10%), G (5%).
   - `rural-health-ai` (Proposed, 6 criteria): A (25%), B (20%), C (15%), D (15%), E (15%), F (10%).
   - Each slider is `0..10`; weighted total = `Math.round(sum(score/10 * weight) * 10) / 10`.
   - Requires COI checkbox (`I have no conflict of interest`), all criteria scored, recommendation selected, and comment `>= 20` characters.
   - Jury can declare Conflict of Interest (recusal), locking their evaluation card.
   - **Hidden Evaluations Rule**: For Jury members, other evaluators' scores remain hidden until the current juror submits their score or recuses. Admins/Superadmins can view all and reopen submitted/recused scores (unless results are published).
5. **Shortlist & Results (`ADM_REQ_EVAL = 2`)**:
   - Eligible applications (`eligible`, `shortlisted`, `waitlisted`, `notselected`) are ranked by `avg` descending, then `n` descending, then earliest `submitted`.
   - Default minimum jury evaluations required before selection: `2` (`ADM_REQ_EVAL`).
   - High-variance warning shown whenever jury score `spread >= 20`.
   - Publishing requires confirming jury chair approval, locks all scores, and updates application statuses (`shortlisted`, `waitlisted`, `notselected`).
   - Only `superadmin` can withdraw (`unpublish`) a published result back to `draft` and revert team statuses to `eligible`.
6. **Participant Guide Score Check (`PG_CRIT`)**:
   - 3 mandatory gates: Criterion A `>= 18/25`, Criterion B `>= 14/20`, Total `>= 70/100`.
7. **Mentor Capacity (`mnCap`)**:
   - Hours `2-4` -> cap 2; `5-8` -> cap 3; `9-16` -> cap 4; `16+` -> cap 5. Max 3 mentors per team. Approving a mentor automatically provisions/activates their `mentor` console account.
8. **Evaluation Scheduling**:
   - Up to 14-day window excluding Sundays; Morning (10:00 AM–1:00 PM) and Afternoon (2:00 PM–5:00 PM) 180-minute blocks; slot capacity = `floor(180 / minsPerTeam)`.

---

## 5. Design Tokens
- `--honey`: `#F2A007`, `--honey-2`: `#FFC83D`, `--honey-3`: `#FFE3A1`, `--honey-soft`: `#FFF6DD`, `--honey-dk`: `#A86800`
- `--navy`: `#0A1A33`, `--navy-2`: `#14305A`, `--ink`: `#18233A`, `--muted`: `#566177`
- `--bg`: `#FFFCF5`, `--card`: `#FFFFFF`, `--line`: `#EFE3C6`, `--saffron`: `#EA6A1A`, `--focus`: `#1A73E8`
- Fonts: `Poppins` (headings/numbers) & `Mukta` (body & Marathi Devanagari)
- Accessibility: `data-fs="sm|md|lg"`, `data-contrast="high"`, `prefers-reduced-motion: reduce`, `@media print`
