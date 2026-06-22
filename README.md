# TradeMind

> A trading journal and analytics platform where traders can record trades, upload screenshots, track psychology, and discover patterns in their performance.

**Tech Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · PostgreSQL (Neon) · Prisma · NextAuth (Auth.js v5) · Zustand · TanStack Query · Recharts · Framer Motion · Radix UI

---

## ✨ Phase 1 — Foundation (delivered)

- ✅ Modern Next.js 15 App Router project structure
- ✅ TypeScript strict mode
- ✅ Tailwind CSS with cyber-finance dark theme
- ✅ Prisma ORM configured for **Neon PostgreSQL** (Vercel-ready)
- ✅ NextAuth (Auth.js v5) — credentials provider with bcrypt
- ✅ User registration + login pages with validation
- ✅ Protected dashboard routes (middleware + layout)
- ✅ Responsive dashboard shell (sidebar + topbar)
- ✅ Landing page, Dashboard, Settings pages

## ✨ Phase 2 — Design system (delivered)

A complete primitive library powering every subsequent feature:

- **Typography** — `Eyebrow`, `H1`–`H3`, `Text`, `Muted`, `Stat` (mono numeric)
- **Buttons** — 8 variants × 5 sizes, with loading state
- **Form controls** — `Input`, `Textarea`, `Label`, `Checkbox`, `Switch`, `Select` (Radix)
- **Surfaces** — `Card` (4 variants: default, elevated, bordered, animated gradient border), `Separator`
- **Feedback** — `Badge` (incl. profit/loss variants), `Alert` (5 tones), `Progress` (determinate + indeterminate), `EmptyState`, `Skeleton`, `Spinner`
- **Overlays** — `Dialog` (4 sizes, animated), `DropdownMenu`, `Tooltip`
- **Layout** — `Tabs`, `Avatar`
- **Tables** — terminal-style, sticky header, hover rows (used by Trade Journal in Phase 4)
- **Dashboard widgets** — `StatCard` (with delta indicator + sparkline), `Sparkline` (inline SVG)
- **Kbd** — keyboard shortcut indicators (used by Phase 4 shortcuts)
- **Toast** — Sonner (themed dark + glass)
- **Showcase** — visit `/design` after logging in to see every primitive in action

All primitives: production-quality, fully typed, accessible (Radix), responsive, dark-themed, glass-styled.

## ✨ Phase 3 — Dynamic Field Engine (delivered)

The core differentiator. Users define their own trade schema, and **every field auto-generates analytics** in later phases.

- **7 field types** — Text, Number, Select, Multi-select, Date, Boolean, Rating
- **Per-field validation** — required, min/max, max-length, integer-only
- **Reordering** — up/down controls with optimistic UI
- **Live preview** — every change is validated live in a side panel as you edit
- **Dynamic Form Renderer** — reusable component (`<DynamicFieldForm />`, `<DynamicFieldRenderer />`) that Phase 4 plugs straight into the trade form
- **Validation engine** — same logic runs on client (live feedback) and server (save)
- **Typed value storage** — Prisma columns per primitive type (text/number/date/boolean/rating/multi-select array) → fast SQL aggregations in Phase 7 Analytics Engine
- **Reserved-key protection** — can't collide with Phase 4's standard trade fields
- **35/35 validation tests pass** via `npm run test:fields`

Visit `/settings/fields` after logging in to manage your fields. Visit `/settings` to see the linked tile.

## ✨ Phase 4 — Trade Journal (delivered)

The core product surface. Every trade you log attaches your custom fields, computes P&L/RR/duration automatically, and shows up in a fast spreadsheet-style table.

- **Standard fields** — Symbol, Direction, Quantity, Entry, Exit, Stop Loss, Take Profit, Open Date, Close Date, Notes
- **Calculated at save** — P&L (long/short aware × qty), Risk:Reward, Duration in minutes, Win/Loss/Breakeven
- **Dynamic Field Renderer integrated** — every trade form shows your custom fields, validated against field rules from Phase 3
- **Create / Edit / Delete** via dialog with live P&L preview
- **Search** across symbol + notes (case-insensitive)
- **Filter** by direction (long/short/all) and date range (7d / 30d / year / all)
- **Sort** by Date, Symbol, R:R, P&L (asc/desc)
- **Keyboard shortcuts** — `N` new trade · `/` focus search · `Esc` close dialog
- **Equity curve sparkline** in the KPI strip — computed from your trades in real time
- **Caching of calculated values** — `pnl`, `riskReward`, `duration` columns are stored, indexed for fast sort/filter
- **35/35 trade-calculation tests pass** via `npm run test:trades` (and `npm run test` runs both field + trade suites)

Visit `/journal` after logging in. The sidebar nav no longer says "Soon" for it.

## ✨ Phase 5 — Screenshot Management (delivered)

Attach chart snapshots to any trade. Built to be S3/Vercel-Blob ready out of the box.

- **Drag-and-drop upload** — drop multiple images at once, or click to browse
- **Client-side compression** — `browser-image-compression` reduces to ~1.5MB max / 1920px max, converted to WebP before upload
- **Three categories** — Entry, Exit, Additional — with tabs in the uploader
- **Live preview thumbnails** with file-size delta (e.g. `120 KB -78%`)
- **Grouped gallery** — existing screenshots shown by kind with badges
- **Full-screen viewer** — modal with keyboard nav (← / →), download, delete
- **Storage abstraction** — `StorageProvider` interface with a working `LocalStorageProvider` (writes to `public/uploads/<key>`). Swap to S3 or Vercel Blob by implementing the interface and changing one factory in `src/lib/storage/index.ts` — no other code needs to change.
- **Security** — every API route verifies the trade belongs to the caller before allowing upload/delete
- **Table indicator** — each trade row shows a small badge with its screenshot count
- **8/8 storage abstraction tests pass** via `npm run test:storage`

In the trade form (edit mode), open the **Screenshots** card → pick a tab (Entry / Exit / Additional) → drop your chart → it uploads immediately. Click any thumbnail to view full-screen with keyboard navigation.

## ✨ Phase 6 — Dashboard Foundation (delivered)

The main `/dashboard` page now runs on **real data** from your Trade Journal. Everything is calculated server-side and rendered with Recharts on the client.

**8 KPI widgets:**
- Net Profit (with live equity-curve sparkline, profit/loss tone)
- Win Rate (with closed-trade breakdown)
- Profit Factor (∞ when no losses)
- Average RR (achieved)
- Total Trades (open vs closed count)
- Current Streak — animated 🔥 for wins, ❄ for losses
- Largest Win / Largest Loss

**3 charts (Recharts):**
- **Equity Curve** — gradient-filled area chart, custom glass tooltip showing date + cumulative + trade P&L
- **Monthly Performance** — bar chart, gradient green/red bars, 12 months of history
- **Win / Loss Distribution** — donut chart with center label showing win rate

**Premium polish:**
- AnimatedNumber — KPI values count up smoothly on mount (ease-out cubic, ~800ms)
- Sparklines inline in StatCards
- Live equity-curve sparkline under Net Profit
- Glass tooltips matching the brand
- Skeleton loading state (`DashboardSkeleton`) before data arrives
- "Log your first trade" CTA with animated gradient border when empty

**Pure-function service layer (`src/lib/services/dashboard.ts`):**
- `computeDashboardKpis`, `computeEquityCurve`, `computeMonthlyPerformance`, `computeWinLossDistribution`, `computeCurrentStreak`, `comparePeriods`
- All deterministic, all unit-testable
- **40/40 dashboard tests pass** via `npm run test:dashboard`

Visit `/dashboard` after logging in — all numbers, charts, and KPIs flow live from your journal.

## ✨ Phases 7 + 8 — Dynamic Analytics Engine + Dashboard Builder (delivered)

The killer combo: **any custom field auto-generates analytics**, and you can **compose your own dashboards** with drag-drop widgets.

### Phase 7 — Dynamic Analytics Engine

Pure-function engine that aggregates over any custom field, automatically. Same code path runs for SELECT, NUMBER, BOOLEAN, RATING, MULTI_SELECT, TEXT — no hardcoding.

**For each field, you get:**
- Per-value breakdown: trade count, win rate, net P&L, avg P&L, avg RR
- Pre-seeded with all options (so SELECT values with zero trades still appear)
- Multi-select: a trade counts toward **every** tag it has

**Plus built-in aggregations:**
- `aggregateBySymbol` — performance per instrument (sorted by net P&L desc)
- `computeTradeVolume` — trades per month (configurable lookback)
- `computeDrawdown` — peak-tracking distance chart

**Performance:**
- `unstable_cache` + `revalidateTag('analytics')` — single query feeds all analytics widgets per request
- Trade CRUD invalidates the cache → analytics refresh instantly
- **38/38 analytics tests pass** via `npm run test:analytics`

### Phase 8 — Dashboard Builder

Build unlimited personal dashboards. Drag-drop widgets, resize, save layouts.

**15 widget types:**
- KPI: Net Profit, Win Rate, Profit Factor, Average RR, Total Trades, Current Streak, Largest Win/Loss
- Charts: Equity Curve, Monthly Performance, Win/Loss Pie, Trade Volume, Drawdown
- Analysis: Symbol Analysis, Field Analytics (auto-generated for any of your custom fields)

**Multiple dashboards per account** — first one auto-marked default, switch with tabs at top.

**Drag-and-drop reordering** via `@dnd-kit/core` — handle appears on hover, position persists server-side via `reorderWidgets` server action.

**Per-widget controls:**
- Drag handle (left)
- Resize button (sm / md / lg height tiers)
- Remove button

**Field Analytics widget** — pick any custom field at insert time; the widget then shows live aggregations for that field (e.g. "Emotion → Calm: 12 trades, 75% win, +$2,400").

Visit `/dashboards` after logging in. Tab between dashboards, add widgets from the palette, drag to reorder. All widgets fetch via React Query with shared cache keys so the page loads fast.

## ✨ Phases 9 + 10 — Psychology Tracking + Broker Import (delivered)

### Phase 9 — Psychology Tracking

Dedicated `/psychology` page that auto-detects psychology-related fields from your custom fields (heuristic match on name/key: emotion, confidence, discipline, stress, etc.) and surfaces specialized analytics.

- **Auto-detection** — picks Emotion / Confidence / Discipline / Stress fields from your existing custom fields
- **Discipline Score** — % of trades where you followed your plan, with avg P&L when following vs not (the most actionable number in trading)
- **Win Rate by Emotion** — horizontal bar chart per emotion value
- **Confidence Correlation** — bar chart of avg P&L per confidence rating
- **Heatmap** — Emotion × Confidence → avg P&L (or count, or win rate). Red = loss, green = profit, intensity = magnitude
- **Templates** — apply "Starter pack" (Emotion + Confidence + Followed Plan) or "Advanced pack" with one click
- **30/30 psychology tests pass** via `npm run test:psychology`

### Phase 10 — Broker Import System

CSV import wizard with 4-step flow.

- **4-step wizard** — Upload → Preview → Confirm → Result
- **Auto-mapping** — recognizes broker columns by aliases (`Symbol` / `Pair` / `Instrument` / `Ticker`, `Type` / `Side` / `Action`, `Volume` / `Lots` / `Quantity`, `Open Price` / `Entry`, `Open Time` / `Open Date`, etc.)
- **Date parsing** — ISO + common slash/dash formats
- **Duplicate detection** — in-file (same symbol + open date + quantity) AND cross-account (against your existing trades)
- **Import history** — every batch recorded with totals + error list (capped at 100)
- **39/39 CSV import tests pass** via `npm run test:csv-import`

MT4/MT5 HTML parsing is on the roadmap but not in this release.

---

## ✨ Phase 11 — AI Insights Engine (delivered)

The premium differentiator. Every insight is **grounded in your real data** — never hallucinated.

**How it works:**
- Pure-function engine that pulls from your trades + custom fields via the analytics service
- Deterministic template-based generation — no LLM call, no API costs, no latency
- Each insight has: title, description, evidence (sample size), confidence (0..1), suggested action
- Sorted by confidence DESC, then by severity (warnings first)

**Insight categories (8 generators):**
- **Overview** — "Profitable month" / "In drawdown"
- **Setup** — "Your best setup: X" / "Y is bleeding P&L"
- **Symbol** — "EURUSD is your most profitable symbol"
- **Discipline** — "Discipline pays off" (avg P&L followed vs not)
- **Confidence** — "Higher confidence correlates with profit"
- **Streak** — "You're on a 5-trade win streak 🔥" / "3-trade loss streak"
- **Risk** — "Your avg R:R is 1.4 — below the 2.0 target"

**Time scopes:** Day / Week / Month / All — pick from the tabs at the top of `/insights`.

Visit `/insights`. Need at least 5 closed trades for the engine to surface anything (avoiding noise from tiny samples).

**28/28 insights tests pass** via `npm run test:insights`.

## ✨ Phase 12 — Landing page polish (delivered)

Apple-level polish, Linear-inspired aesthetics. Hero, features, deep-dive, pricing, FAQ, CTA.

- **Hero** — gradient text, animated equity curve (SVG path drawing on mount), product preview with mock KPIs
- **6-feature grid** — staggered scroll-in animations via `framer-motion`
- **Deep-dive: Dynamic Field Engine** — 2-column layout with mock field list (Emotion / Confidence / Plan / Setup with emoji)
- **3-tier pricing** — Free / Pro ($19/mo, featured) / Team ($49/mo) — gradient-border on featured
- **FAQ accordion** — 6 questions using `<details>` elements (no JS overhead)
- **Final CTA** — "Ready to see your edge?" with shield icon trust signal
- **Footer** — minimal, with secondary nav
- **Smooth animations** — `fadeUp` and `stagger` variants with `whileInView` triggers
- **Aurora backgrounds** — 4 radial gradient orbs fixed in place for depth

---

## 🚀 Quick start

### 1. Install dependencies

```bash
cd trademind
npm install
```

### 2. Provision a Neon database

1. Create a free project at [https://console.neon.tech](https://console.neon.tech).
2. Copy the **pooled** connection string — it looks like:
   ```
   postgresql://user:password@ep-xxxxxx.us-east-2.aws.neon.tech/trademind?sslmode=require
   ```
3. (Optional but recommended) Also copy the direct connection string for migrations.

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Then fill in:

```env
DATABASE_URL="postgresql://...neon.tech/trademind?sslmode=require"
DIRECT_URL="postgresql://...neon.tech/trademind?sslmode=require"
AUTH_SECRET="$(openssl rand -base64 32)"
```

### 4. Push the schema to your database

```bash
npm run prisma:push
```

### 5. Run the dev server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) — register an account and you're in.

---

## 📦 Deploying to Vercel

1. Push the repo to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add the same env vars from `.env.local` in the Vercel dashboard.
4. Vercel auto-detects Next.js — no extra config required.
5. Add a **Post-Deploy Command** (optional, only if you change the schema):
   ```
   npx prisma generate && npx prisma db push
   ```

---

## 🗂️ Project structure

```
trademind/
├── prisma/
│   └── schema.prisma          # Auth + Fields + Trade + TradeCustomValue
├── src/
│   ├── app/
│   │   ├── (auth)/            # Login, Register
│   │   ├── (dashboard)/       # Dashboard, Journal, Settings, Fields, Design
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   └── register/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx           # Landing
│   ├── components/
│   │   ├── auth/              # LoginForm, RegisterForm
│   │   ├── dashboard/         # EquityCurve, MonthlyPerf, WinLossPie, Streak, Skeleton (5)
│   │   ├── dashboards/        # Dashboard Builder: Builder, Grid, Palette, WidgetRenderer + 4 widget files (8 files)
│   │   ├── fields/            # Dynamic Field Engine UI (3 files)
│   │   ├── import/            # CSV import wizard (1 file)
│   │   ├── insights/          # AI insights view (1 file)
│   │   ├── psychology/        # Psychology dashboard + heatmap (2 files)
│   │   ├── trades/            # Trade Journal + Screenshot UI (5 files)
│   │   ├── layout/            # DashboardShell, Logo
│   │   └── ui/                # Design system (25 primitives)
│   ├── hooks/                 # useKeyboardShortcut
│   ├── lib/
│   │   ├── auth.config.ts     # Edge-safe NextAuth config
│   │   ├── auth.ts            # Full Node-side NextAuth config
│   │   ├── prisma.ts          # Prisma client singleton
│   │   ├── field-types.ts     # Field types + validation engine
│   │   ├── trade-calculations.ts  # P&L / RR / duration (pure functions)
│   │   ├── services/
│   │   │   ├── dashboard.ts   # KPI / equity / monthly / streak (pure functions)
│   │   │   ├── analytics.ts   # Per-field aggregation + symbol + volume + drawdown
│   │   │   ├── psychology.ts  # Discipline score + heatmap + confidence correlation
│   │   │   ├── csv-import.ts  # CSV parser + auto-mapper + duplicate detection
│   │   │   └── insights.ts    # AI insights engine (8 generators, no LLM)
│   │   ├── chart-theme.ts     # Shared Recharts colors + axis/tooltip styles
│   │   ├── storage/           # StorageProvider abstraction (local FS in dev)
│   │   ├── actions/
│   │   │   ├── fields.ts      # Field CRUD server actions
│   │   │   ├── trades.ts      # Trade CRUD + search/filter/sort
│   │   │   ├── analytics.ts   # Field analytics + symbol + volume + drawdown
│   │   │   ├── dashboards.ts  # Dashboard + widget CRUD
│   │   │   └── imports.ts     # CSV import batch + confirm
│   │   ├── utils.ts           # cn(), formatters
│   │   └── validations.ts     # Zod schemas (auth forms)
│   ├── providers/             # AuthProvider, QueryProvider, AppProviders
│   ├── stores/                # Zustand stores
│   ├── types/                 # Type augmentations
│   └── middleware.ts          # Auth-gating (Edge-safe)
├── scripts/
│   ├── test-field-validation.ts     # 35 tests
│   ├── test-trade-calculations.ts   # 35 tests
│   ├── test-storage.ts              # 8 tests
│   ├── test-dashboard.ts            # 40 tests
│   ├── test-analytics.ts            # 38 tests
│   ├── test-psychology.ts           # 30 tests
│   ├── test-csv-import.ts           # 39 tests
│   └── test-insights.ts             # 28 tests
├── public/uploads/                  # Local dev screenshot storage (gitignored)
├── .env.example
├── tailwind.config.ts
├── next.config.mjs
└── tsconfig.json
```

---

## 🧭 Roadmap

| Phase | Feature                    | Status |
| ----- | -------------------------- | ------ |
| 1     | Project foundation         | ✅     |
| 2     | Design system              | ✅     |
| 3     | Dynamic Field Engine       | ✅     |
| 4     | Trade Journal              | ✅     |
| 5     | Screenshot Management      | ✅     |
| 6     | Dashboard Foundation       | ✅     |
| 7     | Dynamic Analytics Engine   | ✅     |
| 8     | Dashboard Builder          | ✅     |
| 9     | Psychology Tracking        | ✅     |
| 10    | Broker Import System       | ✅     |
| 11    | AI Insights Engine         | ✅     |
| 12    | Landing page polish        | ✅     |

---

## 🛠️ Useful commands

```bash
npm run dev               # Start dev server
npm run build             # Production build
npm run typecheck         # TypeScript check
npm run lint              # ESLint
npm run test              # All unit tests (fields + trades)
npm run test:fields       # Just field validation tests
npm run test:trades       # Just trade calculation tests
npm run test:storage      # Just storage abstraction tests
npm run test:dashboard    # Just dashboard analytics tests
npm run test:analytics    # Just dynamic analytics engine tests
npm run test:psychology   # Just psychology tracking tests
npm run test:csv-import   # Just CSV import tests
npm run test:insights     # Just AI insights engine tests
npm run prisma:studio     # Open Prisma Studio (DB GUI)
npm run prisma:generate   # Regenerate Prisma client
npm run prisma:push       # Push schema to DB (no migrations)
npm run prisma:migrate    # Run migrations (recommended for prod)
```

---

## 🔒 Security notes

- Passwords hashed with **bcrypt (cost 12)**.
- JWT session strategy — no DB hit per request (Vercel-friendly).
- Generic error messages on login to prevent user enumeration.
- Middleware + layout-level auth checks (defence in depth).
- All `ServerExternalPackages` declared so Prisma bundles correctly on Vercel.
