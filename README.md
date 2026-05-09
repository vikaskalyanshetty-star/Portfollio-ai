# PortfolioAI — AI-Powered Investment Intelligence Platform

A premium, production-grade portfolio analysis platform for Indian stocks and mutual funds, powered by live market data and GPT-4 AI analysis.

---

## ✨ Features

| Category | Features |
|---|---|
| **Portfolio Management** | Add stocks/MFs/ETFs, CSV import, SIP support, quantity-weighted avg buy price |
| **Live Market Data** | NSE, BSE, AMFI (MF NAV), Yahoo Finance, real-time prices |
| **AI Analysis** | GPT-4o-mini powered Buy/Hold/Sell recommendations with confidence scores |
| **Technical Analysis** | RSI, MACD, Bollinger Bands, SMA/EMA, support/resistance, breakout detection |
| **Fundamental Analysis** | P/E, P/B, ROE, Debt/Equity, intrinsic value (Graham Number), valuation status |
| **Portfolio Health** | Risk score, diversification score, sector concentration warnings |
| **Alerts** | Price alerts, RSI alerts, stop-loss, SIP reminders |
| **Tools** | SIP calculator, Monte Carlo simulation, tax estimator, retirement planner |
| **Goals** | Goal-based investing tracker with progress visualization |
| **Dashboard** | Performance charts, allocation charts, P&L tracking, CAGR |

---

## 🏗 Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript
- **Styling**: Tailwind CSS + custom dark theme design system
- **Charts**: Recharts
- **Database**: PostgreSQL + Prisma 7 ORM (with driver adapters)
- **Auth**: NextAuth v5 (Google, GitHub, Email demo mode)
- **State**: Zustand + TanStack React Query
- **AI**: OpenAI GPT-4o-mini (rule-based fallback if no key)
- **Market Data**: Yahoo Finance (free), MFAPI.in (free), Alpha Vantage, Twelve Data
- **Hosting**: Vercel + Postgres

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL database (local or cloud)

### 1. Clone & Install

```bash
git clone <your-repo>
cd portfolio-ai
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Required
DATABASE_URL="postgresql://user:password@localhost:5432/portfolio_ai"
NEXTAUTH_SECRET="your-random-secret"   # generate: openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"

# At least one OAuth provider (or use email demo mode)
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# Optional — AI analysis (rule-based fallback if not set)
OPENAI_API_KEY="sk-..."
```

### 3. Database Setup

```bash
npx prisma generate    # Generate Prisma client
npx prisma db push     # Create database tables
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
src/
├── app/
│   ├── (auth)/signin/          Sign-in page
│   ├── (dashboard)/            Protected app pages
│   │   ├── dashboard/          Main portfolio dashboard
│   │   ├── portfolio/          Holdings management
│   │   ├── asset/[symbol]/     Asset detail + charts + AI
│   │   ├── insights/           AI analysis for all holdings
│   │   ├── market/             Live market overview
│   │   ├── alerts/             Price/RSI alerts
│   │   ├── tools/              Financial calculators
│   │   ├── goals/              Goal-based investing
│   │   └── settings/           Account settings
│   └── api/
│       ├── holdings/           Holdings CRUD
│       ├── portfolio/          Portfolio summary + history
│       ├── market/             Quote, search, OHLCV
│       ├── analysis/[symbol]   Technical + fundamental
│       ├── ai/recommend        GPT-4 recommendations
│       ├── alerts/             Alert management
│       └── goals/              Goal management
├── components/                 UI components
├── lib/
│   ├── prisma.ts               Prisma 7 client (pg adapter)
│   ├── auth.ts                 NextAuth v5 config
│   ├── market-data.ts          Data fetching + caching
│   ├── technical-analysis.ts   RSI, MACD, BB calculations
│   ├── fundamental-analysis.ts P/E, ROE, intrinsic value
│   └── ai-advisor.ts           GPT-4 recommendation engine
├── store/portfolio.ts          Zustand global state
├── types/index.ts              TypeScript interfaces
└── proxy.ts                    Auth middleware (Next.js 16)
```

---

## 🗄 Database Schema

```
User              Authentication + profile
Holding           Portfolio positions
Transaction       Buy/sell/SIP history
Watchlist         Watched assets
Alert             Price/RSI/stop-loss alerts
Goal              Investing goals
AiRecommendation  Cached AI analysis (6h TTL)
PortfolioSnapshot Daily portfolio snapshots
```

---

## 🌐 Deployment on Vercel

1. **Push to GitHub** and import the repo in [vercel.com](https://vercel.com)
2. **Add environment variables** (all from `.env.example`)
3. **Create Postgres database** — Vercel Postgres or [Neon.tech](https://neon.tech) (free)
4. **Run migrations**:
   ```bash
   DATABASE_URL=<production-url> npx prisma db push
   ```

---

## 🔑 API Keys

| Service | Free? | Used for |
|---|---|---|
| Yahoo Finance | ✅ Free, no key | Stock prices + history |
| MFAPI.in | ✅ Free, no key | Indian MF NAVs |
| OpenAI | Paid | AI recommendations |
| Alpha Vantage | 25 req/day free | Fundamental data |
| Google/GitHub | Free | OAuth sign-in |

> The app is **fully functional without any paid API keys** — uses Yahoo Finance + MFAPI.in + rule-based AI.

---

## ⚠️ Disclaimer

**PortfolioAI is for educational purposes only. Not SEBI-registered investment advice.**
Investment in securities is subject to market risk. Always consult a qualified financial advisor.

---

## 🛠 Important: Breaking Changes Used

### Prisma 7
- `url` is no longer in `schema.prisma` — use `prisma.config.ts`
- Requires `@prisma/adapter-pg` driver adapter
- `previewFeatures = ["driverAdapters"]` in schema

### Next.js 16
- `middleware.ts` → `proxy.ts` (export `proxy` not `middleware`)
- `serverComponentsExternalPackages` → `serverExternalPackages`
- Route handler `params` must be `await`ed (it's a Promise)
