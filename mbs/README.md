# My BusinessSuite

> AI-powered business operations platform for Nigerian SMEs

**Stack:** Next.js 15 · Supabase · Paystack · Flutterwave · Claude AI · Tailwind CSS · TypeScript

---

## What's included

| Module | Description |
|---|---|
| Dashboard | KPI strip, revenue chart, compliance alerts, investor score |
| Invoicing | Create, send, collect payment via Paystack (card, bank, USSD) |
| HR & Payroll | Staff records, PAYE auto-calculated (Finance Act 2024), bulk salary via Flutterwave |
| Compliance | CAC, TIN, VAT, PAYE, CIT filing calendar with alerts |
| CRM | Kanban pipeline, contacts, deal tracking |
| AI Branding | Logo + brand kit generation via Claude |
| Loans | Matched to BOI, NIRSAL, GTBank SME loans |

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 20 | [nodejs.org](https://nodejs.org) |
| npm | ≥ 10 | Included with Node |
| Docker Desktop | Latest | [docker.com](https://docker.com/products/docker-desktop) |
| Supabase CLI | Latest | `npm install -g supabase` |

---

## Quick Start (5 minutes)

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/mybusinesssuite.git
cd mybusinesssuite
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in your keys:

| Key | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | After running `npx supabase start` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | After running `npx supabase start` |
| `SUPABASE_SERVICE_ROLE_KEY` | After running `npx supabase start` |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | [dashboard.paystack.com](https://dashboard.paystack.com) → Settings → API Keys |
| `PAYSTACK_SECRET_KEY` | Same as above — use TEST key for development |
| `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com) |
| `RESEND_API_KEY` | [resend.com/api-keys](https://resend.com/api-keys) |

### 3. Start the local database

Make sure Docker Desktop is running first.

```bash
npx supabase start
```

This starts Postgres, Auth, Studio, and Inbucket locally. Copy the keys it prints into your `.env.local`.

### 4. Apply the schema

```bash
npx supabase db reset
```

This runs `supabase/migrations/001_initial_schema.sql` — creating all 12 tables, triggers, PAYE calculator, RLS policies, and compliance score automation.

### 5. Generate TypeScript types

```bash
npm run db:types
```

This generates `src/types/database.types.ts` from your live schema.

### 6. Create a test user

Open [localhost:54323](http://localhost:54323) (Supabase Studio) → **Authentication → Users → Add User**

- Email: `test@mybusinesssuite.ng`
- Password: `TestPass123!`

### 7. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Available Scripts

```bash
npm run dev          # Start Next.js with Turbopack (hot reload)
npm run build        # Production build
npm run start        # Run production build
npm run lint         # ESLint check
npm run typecheck    # TypeScript check (no emit)
npm run test         # Run Vitest unit tests
npm run db:start     # Start local Supabase
npm run db:stop      # Stop local Supabase
npm run db:reset     # Reset DB and re-run all migrations
npm run db:push      # Push schema to remote Supabase
npm run db:types     # Regenerate TypeScript types from schema
npm run db:diff      # Show schema drift
```

---

## Local Services

| Service | URL | What it does |
|---|---|---|
| **App** | [localhost:3000](http://localhost:3000) | Your Next.js app |
| **Supabase Studio** | [localhost:54323](http://localhost:54323) | Visual DB editor, table browser, SQL editor |
| **Inbucket (email)** | [localhost:54324](http://localhost:54324) | Catches all emails locally (auth links, invoice sends) |
| **Postgres** | `localhost:54322` | Direct DB connection |

---

## Project Structure

```
mybusinesssuite/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── layout.tsx              # Root layout (fonts, providers)
│   │   ├── page.tsx                # Landing page
│   │   ├── login/page.tsx          # Sign in
│   │   ├── register/page.tsx       # Create account
│   │   ├── onboarding/page.tsx     # Business setup wizard
│   │   ├── dashboard/              # Dashboard (authenticated)
│   │   │   ├── layout.tsx          # Auth check + sidebar
│   │   │   └── page.tsx            # Overview, KPIs, alerts
│   │   ├── invoices/               # Invoice management
│   │   │   ├── page.tsx            # Invoice list with filters
│   │   │   ├── new/page.tsx        # Create invoice form
│   │   │   └── [id]/page.tsx       # Invoice detail + payment
│   │   ├── payroll/page.tsx        # Staff + payroll
│   │   ├── compliance/paye/page.tsx# PAYE filing + calculator
│   │   └── api/                    # API routes
│   │       ├── invoices/route.ts   # GET + POST invoices
│   │       ├── payroll/route.ts    # Run payroll batch
│   │       ├── payments/
│   │       │   ├── webhook/route.ts# Paystack HMAC webhook
│   │       │   └── verify/route.ts # Transaction verification
│   │       └── ai/branding/route.ts# Claude brand generation
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.tsx
│   │   │   └── KpiCard.tsx
│   │   ├── dashboard/
│   │   │   └── Sidebar.tsx
│   │   ├── payments/
│   │   │   └── PaystackButton.tsx  # Full Paystack integration
│   │   └── shared/
│   │       └── Providers.tsx       # React Query + Zustand
│   ├── hooks/                      # React Query hooks
│   │   ├── useBusiness.ts
│   │   ├── useInvoices.ts
│   │   ├── usePayroll.ts
│   │   └── useCompliance.ts
│   ├── lib/                        # Core integrations
│   │   ├── supabase/client.ts      # Browser Supabase client
│   │   ├── supabase/server.ts      # Server + admin clients
│   │   ├── paystack/index.ts       # Initialize + verify + webhook
│   │   ├── flutterwave/bulk.ts     # Bulk salary disbursement
│   │   ├── claude/branding.ts      # AI brand kit + compliance advice
│   │   ├── paye/calculator.ts      # Finance Act 2024 PAYE calculator
│   │   ├── vat/calculator.ts       # 7.5% VAT calculator
│   │   └── utils/index.ts          # cn(), formatNaira(), formatDate()
│   ├── store/
│   │   └── businessStore.ts        # Zustand global business state
│   ├── types/
│   │   └── index.ts                # TypeScript interfaces
│   ├── middleware.ts               # Auth guard + business routing
│   └── styles/globals.css          # Tailwind + CSS variables
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql  # 12 tables, RLS, PAYE trigger
├── .github/
│   └── workflows/deploy.yml        # CI/CD: test → db check → deploy
├── .env.example                    # Environment variable template
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.ts
```

---

## Deployment

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "init: My BusinessSuite"
git remote add origin git@github.com:YOUR_USERNAME/mybusinesssuite.git
git push -u origin main
```

### 2. Create Supabase production project

1. Go to [app.supabase.com](https://app.supabase.com) → New project
2. Copy your `Project URL`, `anon key`, and `service_role key`
3. Link and push schema:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

### 3. Deploy to Vercel

1. Import your GitHub repo at [vercel.com/new](https://vercel.com/new)
2. Add all environment variables from `.env.example` (use production keys)
3. Deploy — every push to `main` auto-deploys

### 4. Add your domain

Add `mybusinesssuite.ng` in Vercel → Settings → Domains, then point DNS at Vercel.

### 5. Switch Paystack to live keys

Replace `pk_test_` and `sk_test_` with `pk_live_` and `sk_live_` in Vercel env vars.
Update your webhook URL to `https://mybusinesssuite.ng/api/payments/webhook`.

### GitHub Actions secrets required

Add these in GitHub → Settings → Secrets → Actions:

```
SUPABASE_ACCESS_TOKEN   # supabase.com → Account → Access Tokens
SUPABASE_PROJECT_REF    # supabase.com → Project → Settings → General
VERCEL_TOKEN            # vercel.com → Settings → Tokens
VERCEL_ORG_ID           # vercel.com → Settings → General
VERCEL_PROJECT_ID       # vercel.com → Project → Settings → General
```

---

## Monthly Infrastructure Cost

| Users | Est. Cost |
|---|---|
| 0–50 | **$0** (all free tiers) |
| 50–500 | ~$55/mo (Vercel Pro + Supabase Pro) |
| 500–5,000 | ~$150/mo |

At 500 Standard plan subscribers (₦25,000/mo): MRR = ₦12.5M. Infrastructure = 1.8% of revenue.

---

## Compliance & Security

- **NDPR compliant** — Nigerian Data Protection Regulation
- **BVN/NIN** stored as bcrypt hashes only — raw values never persisted
- **PCI-DSS** via Paystack — no card data touches our servers
- **RLS** on every Supabase table — row-level tenant isolation
- **Paystack webhooks** verified via HMAC-SHA512 signature
- **AES-256** encryption at rest (Supabase), TLS 1.3 in transit

---

## License

MIT — build freely, sell proudly. 🇳🇬
