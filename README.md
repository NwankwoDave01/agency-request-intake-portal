# IntakeFlow — Multi-Tenant B2B Agency Client Portal

IntakeFlow is a full-stack, multi-tenant client portal and request triage platform built for **productized retainer agencies** (design, engineering, strategy, and operations studios). It replaces scattered Slack messages, emails, and spreadsheets with a structured, role-scoped workspace where client companies submit work, collaborate with teammates, review deliverables, and sign off—while agency admins triage requests across every client account from one Kanban board.

> **Portfolio Highlight:** Engineered with real **Firebase Authentication**, **tenant-isolated Cloud Firestore Security Rules**, atomic batched writes, **multi-role access control (RBAC)**, and a server-side **Express + Gemini AI** assistant proxy.

---

## Business Problem & Product Model

Productized agencies charge recurring retainers (e.g., *Retainer*, *Growth*, *Enterprise*, *Trial*) and juggle dozens of parallel client requests. Two problems appear immediately as they scale:

1. **Cross-tenant data leaks:** Client A must never see Client B's roadmap, briefs, deliverables, or conversations—even if a user manipulates requests in the browser.
2. **Team collaboration inside a company:** Multiple stakeholders at the same client company (product lead, marketer, founder) need to share one workspace, see each other's activity threads, and approve work together.

IntakeFlow solves both with a real-world B2B architecture:

- **Super Admin (Agency Owner):** Manages every client company, provisions workspaces, rotates invite codes, updates retainer plans, filters dashboards and the Kanban triage board across all accounts, and switches between **Agency View** and **Client View**.
- **Company Workspaces & Coworker Invites:** Every client belongs to a company workspace (`/companies/{companyId}`). New client accounts either create their company workspace (becoming its **Owner**) or join an existing team via an exact-match invite code (e.g., `ACME-7K2P`).
- **Role-Enforced UI & Database Security:** Regular client users only see their own company's workspace, requests, and shared activity feed—Agency View and the Triage Board are hidden in the UI **and** denied at the database layer in `firestore.rules`.

---

## Role-Based Access Control (RBAC) Matrix

| Capability | Unauthenticated | Company Member | Company Owner | Super Admin |
| :--- | :---: | :---: | :---: | :---: |
| Sign in with Google | Yes | Yes | Yes | Yes |
| Create company or join via invite code | — | Onboarding | Onboarding | Bypassed |
| View & submit requests for own company | — | Yes | Yes | All companies |
| View shared activity thread & comment | — | Own company | Own company | All companies |
| Approve deliverables / request revisions | — | Own company | Own company | All companies |
| View company members & copy invite code | — | Read | Manage | Manage all |
| Rotate invite code / remove members | — | — | Yes | Yes |
| Create client companies & change plans | — | — | — | Yes |
| Access Agency View & Kanban Triage Board | — | — | — | Yes |
| Personal Gemini AI Assistant threads | — | Private to user | Private to user | Private to user |

*Note: Super Admin access is enforced server-side in `firestore.rules` via a verified email bootstrap check and an `/admins/{uid}` marker collection.*

---

## Key Features

### Client Portal Experience
- **KPI Dashboard:** Live metrics for active requests, deliverables awaiting review, and completed throughput, paired with status tabs, search, category filters, and sortable columns.
- **Structured Request Intake:** Guided submission form with category routing, priority-based SLA windows, due dates, deliverable checklists, reference links (Figma, GitHub, Loom, docs), and spec metadata.
- **Request Detail & Sign-Off:** Two-column workspace with interactive deliverable checklists, real-time shared activity threads across coworkers, revision requests, and one-click deliverable approval.
- **Team & Invite Management:** Company owners can copy or rotate their workspace invite code and remove teammates directly from the portal.

### Agency Admin Experience
- **Cross-Tenant Triage Board:** Drag-and-drop Kanban board (`New` → `In Progress` → `Review Needed` → `Completed`) with team workload capacity cards, assignee controls, priority filters, and company filtering.
- **Clients & Teams Directory:** Provision new client companies, manage subscription plans, inspect members per tenant, rotate invite codes, and jump straight to a client's filtered request queue.
- **Multi-Company Request Creation:** Submit intake cards directly on behalf of any client company.

### Server-Side AI Assistant
- **Role-Preset Gemini Chat:** Multi-turn assistant with three studio presets (**Strategist**, **Triage Lead**, **Client Comms**) and selectable models (`gemini-helium`, `gemini-3.5-flash-lite`).
- **Workspace Context Grounding:** Sends a scoped summary of visible workspace requests through an Express backend (`/api/chat`) without exposing any API keys to the browser.
- **Private Thread Persistence:** Each user's chat threads and messages are strictly owner-scoped in Firestore.

---

## Architecture Overview

```text
+-------------------------------------------------------------------+
|                   React 19 + TypeScript + Vite                    |
|              Tailwind CSS v4  ·  Lucide Icons  ·  SPA             |
+-------------------------------+-----------------------------------+
|                               |                                   |
|  Firebase Client SDK          |  POST /api/chat (same-origin)     |
|  - Google Sign-In (Auth)      |                                   |
|  - Real-time Firestore        |                                   |
+---------------+---------------+---------------+-------------------+
                |                               |
                v                               v
+-------------------------------+   +-------------------------------+
|       Cloud Firestore         |   |       Express (server.ts)     |
|  Enforced by firestore.rules  |   |  - @google/genai SDK proxy    |
|  - /admins/{uid}              |   |  - process.env.GEMINI_API_KEY |
|  - /users/{uid}               |   |  - Role system instructions   |
|  - /companies/{companyId}     |   |  - Vite dev / static dist     |
|    └─ /members/{uid}          |   +---------------+---------------+
|  - /companyInvites/{code}     |                   |
|  - /requests/{docId}          |                   v
|    └─ /activity/{activityId}  |   +-------------------------------+
|  - /chats/{chatId}            |   |          Gemini API           |
|    └─ /messages/{msgId}       |   |  (server-side key only)       |
+-------------------------------+   +-------------------------------+
```

---

## Security Architecture Highlights

For engineering reviewers evaluating production readiness:

1. **Zero-Trust Multi-Tenant Rules (`firestore.rules`):** Client queries are never trusted alone. Every read and write checks `isAdmin()` or `isCompanyMember(companyId)` against membership records in Firestore.
2. **Non-Listable Invite Codes:** `/companyInvites/{inviteCode}` permits exact-document `get` lookups only—`list` is denied so users cannot enumerate other companies' invite codes.
3. **Atomic Batched Writes with `getAfter`/`existsAfter`:** Creating a company workspace, joining via invite code, creating a request with its initial activity log, and updating status + activity happen in Firestore `writeBatch` transactions verified atomically by security rules.
4. **No Client-Side API Secrets:** `GEMINI_API_KEY` stays strictly in `server.ts` (`process.env.GEMINI_API_KEY`). The browser only calls same-origin `/api/chat`.
5. **Client-Side Sorting for Index Resilience:** Filtered listeners avoid fragile compound `where + orderBy` queries by sorting bounded snapshots (`limit(100)`) client-side.
6. **Linted Security Rules:** Rules are validated with `@firebase/eslint-plugin-security-rules` before deployment.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React |
| **Backend** | Node.js, Express (`tsx server.ts` in dev, `node server.ts` in prod) |
| **Auth & Database** | Firebase Authentication (Google Sign-In), Cloud Firestore |
| **AI Integration** | `@google/genai` SDK via server-side `/api/chat` proxy |
| **Security & Tooling** | Firestore Security Rules, ESLint (`@firebase/eslint-plugin-security-rules`) |

---

## Project Structure

```text
├── server.ts                          # Express server + /api/chat Gemini proxy + Vite middleware
├── firestore.rules                    # Multi-tenant Zero-Trust RBAC security rules
├── firebase-blueprint.json            # Documented Firestore schema & access patterns
├── security_spec.md                   # Role hierarchy & data invariants
├── eslint.config.mjs                  # Security rules linting config
├── .env.example                       # Placeholder env vars (never commit real secrets)
├── src/
│   ├── App.tsx                        # Auth bootstrap, RBAC routing & live Firestore listeners
│   ├── firebase.ts                    # Firebase SDK initialization & error helpers
│   ├── index.css                      # Tailwind v4 design tokens & typography
│   ├── types/portal.ts                # Shared TypeScript domain interfaces
│   ├── data/seedData.ts               # Sample studio requests, team roster & formatters
│   ├── services/firestoreService.ts   # Typed Firestore CRUD, batch writes & RBAC helpers
│   └── components/
│       ├── auth/
│       │   ├── SignInScreen.tsx       # Google Sign-In screen
│       │   └── WorkspaceOnboarding.tsx# Create company or join with invite code
│       ├── layout/
│       │   ├── Sidebar.tsx            # RBAC-aware navigation & admin view switcher
│       │   └── TopBar.tsx             # Header, breadcrumbs, quick actions & profile menu
│       ├── views/
│       │   ├── DashboardView.tsx      # KPI cards, tabs, search & company-filterable table
│       │   ├── NewRequestView.tsx     # Guided intake form with admin client selector
│       │   ├── RequestDetailView.tsx  # Deliverables, shared activity feed & sign-off flow
│       │   ├── TriageBoardView.tsx    # Admin Kanban board & team capacity strip
│       │   ├── ClientsTeamsView.tsx   # Admin company directory / client team & invite view
│       │   └── AssistantView.tsx      # Multi-turn Gemini chat with workspace context
│       └── ui/                        # Badges, Toasts, ErrorBoundary
```

---

## Local Development Setup

### Prerequisites
- Node.js 20+
- A Firebase project with **Google Sign-In** and **Cloud Firestore** enabled
- A Gemini API key (optional—only required for the `/api/chat` assistant)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and add your server-side Gemini key:
```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key_here"
APP_URL="http://localhost:3000"
```

### 3. Configure Firebase
Ensure `firebase-applet-config.json` points to your Firebase Web App config, and update the bootstrap Super Admin email in both:
- `firestore.rules` (`isAdmin()`)
- `src/services/firestoreService.ts` (`SUPER_ADMIN_EMAIL`)

Deploy and lint security rules:
```bash
npx eslint firestore.rules
firebase deploy --only firestore:rules
```

### 4. Start the development server
```bash
npm run dev
```
The Express + Vite server runs on `http://localhost:3000`.

### 5. Build for production
```bash
npm run build
npm start
```

---

## Safe GitHub Portfolio Checklist

If you are publishing this repository to GitHub as a portfolio project, verify these items first:

- **Never commit `.env` or API keys.** Check that `.gitignore` ignores `.env*` while keeping `!.env.example` with placeholders only.
- **Understand Firebase Web Config (`firebase-applet-config.json`).** Firebase client config values (`apiKey`, `projectId`, `appId`) are designed to be public in browser apps—they identify your Firebase project, not grant admin access. Actual protection comes from **Firebase Auth Authorized Domains** and your **`firestore.rules`**. If you want to keep your personal project ID separate, replace it with a placeholder config (`firebase-applet-config.example.json`) or create a dedicated demo Firebase project.
- **Protect your personal Super Admin email.** Before making a repository public, consider swapping the hardcoded bootstrap email in `firestore.rules` and `src/services/firestoreService.ts` for a demo admin email or managing admins strictly via the `/admins/{uid}` collection.
- **Review `firestore.rules` for public demos.** Keep strict auth checks enabled, verify test mode is off, and add your deployed domain to **Firebase Console → Authentication → Settings → Authorized domains**.
- **Audit staged files before pushing:**
  ```bash
  git status
  git diff --cached
  ```

---

## Potential Next Steps

- Add email notifications via Cloud Functions when requests enter `Review Needed` or new comments are posted.
- Support file uploads in Firebase Storage with company-scoped security rules.
- Add server-verified Stripe billing webhooks to automate plan upgrades and seat limits.
- Add Playwright E2E tests verifying tenant isolation between Company A and Company B.

---

## License

Apache-2.0
