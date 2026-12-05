# Graph Report - cashflowsystem  (2026-12-05)

## Corpus Check
- Corpus is ~25,357 words - fits in a single context window. You may not need a graph.

## Summary
- 390 nodes · 986 edges · 24 communities (18 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Core REST API Routes
- Dashboard UI Pages
- Analytics, CSV & Cron Routes
- Account, Budget & Ledger Services
- Funds Management & Sidebar Navigation
- Invoices & Bills Module
- TypeScript Compiler Config
- Project & Database Documentation
- User Registration & Rate Limiting
- Categories API & Service
- Next.js App Shell & Agent Rules
- Styling & Type DevDependencies
- Package Metadata & Seed Tooling
- Core Runtime Dependencies
- NPM Lifecycle Scripts
- ESLint Configuration
- NextAuth Type Declarations
- Database Seeder & Hashing
- File SVG Icon Asset
- Globe SVG Icon Asset
- Next.js Logo SVG Asset
- Vercel Logo SVG Asset
- Window SVG Icon Asset
- NextAuth Route Handler

## God Nodes (most connected - your core abstractions)
1. `handleApiError()` - 64 edges
2. `requireAuth()` - 61 edges
3. `apiSuccess()` - 61 edges
4. `next` - 38 edges
5. `AppError` - 37 edges
6. `formatPHP()` - 18 edges
7. `compilerOptions` - 16 edges
8. `prisma` - 15 edges
9. `lucide-react` - 14 edges
10. `react` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Query Memory: Next.js Cross-Community Bridge` --references--> `next`  [EXTRACTED]
  graphify-out/memory/query_20261205_105305_a11b5898_why_does_next_connect_prisma_api_routes___database.md → package.json
- `Next.js Breaking Changes Agent Rules` --rationale_for--> `next`  [EXTRACTED]
  AGENTS.md → package.json
- `AccountsPage()` --calls--> `formatPHP()`  [EXTRACTED]
  src/app/(dashboard)/dashboard/accounts/page.tsx → src/lib/formatters.ts
- `BudgetsPage()` --calls--> `formatPHP()`  [EXTRACTED]
  src/app/(dashboard)/dashboard/budgets/page.tsx → src/lib/formatters.ts
- `FundPage()` --calls--> `getFund()`  [EXTRACTED]
  src/app/(dashboard)/dashboard/funds/[slug]/page.tsx → src/lib/funds.ts

## Import Cycles
- None detected.

## Communities (24 total, 6 thin omitted)

### Community 0 - "Core REST API Routes"
Cohesion: 0.10
Nodes (46): DELETE(), GET(), PATCH(), GET(), POST(), GET(), GET(), GET() (+38 more)

### Community 1 - "Dashboard UI Pages"
Cohesion: 0.09
Nodes (31): lucide-react, next-auth, react, recharts, Account, AccountsPage(), AuditLog, AuditResponse (+23 more)

### Community 2 - "Analytics, CSV & Cron Routes"
Cohesion: 0.11
Nodes (23): @prisma/client, POST(), escapeCsvField(), GET(), ParsedCsvRow, handlers, loginSchema, requireCronSecret() (+15 more)

### Community 3 - "Account, Budget & Ledger Services"
Cohesion: 0.10
Nodes (10): AppError, AccountService, LedgerService, RecurringService, UpdateAccountInput, CreateBudgetInput, UpdateBudgetInput, CreateRecurringRuleInput (+2 more)

### Community 4 - "Funds Management & Sidebar Navigation"
Cohesion: 0.13
Nodes (16): GET(), GET(), POST(), RouteParams, DashboardLayout(), FUND_ICONS, navCls(), Sidebar() (+8 more)

### Community 5 - "Invoices & Bills Module"
Cohesion: 0.13
Nodes (13): POST(), GET(), POST(), InvoiceBillService, invoiceBillService, CreateInvoiceBillInput, createInvoiceBillSchema, InvoiceBillQueryInput (+5 more)

### Community 6 - "TypeScript Compiler Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 7 - "Project & Database Documentation"
Cohesion: 0.18
Nodes (17): cashflowsystem, Database Setup (Prisma + PostgreSQL), DATABASE_URL (.env), npm run db:push, Development Server (localhost:3000), Geist Font, next/font, Next.js (+9 more)

### Community 8 - "User Registration & Rate Limiting"
Cohesion: 0.14
Nodes (13): zod@^4.6.7, zod, DEFAULT_CATEGORIES, POST(), registerSchema, apiError(), checkRateLimit(), rateLimiter (+5 more)

### Community 9 - "Categories API & Service"
Cohesion: 0.16
Nodes (10): DELETE(), PATCH(), GET(), POST(), CategoryService, categoryService, CreateCategoryInput, createCategorySchema (+2 more)

### Community 10 - "Next.js App Shell & Agent Rules"
Cohesion: 0.13
Nodes (10): node_modules/next/dist/docs/, Query Memory: Next.js Cross-Community Bridge, nextConfig, next, geistMono, geistSans, metadata, RootLayout() (+2 more)

### Community 11 - "Styling & Type DevDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, prisma@^6.19.3, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/bcryptjs@^2.4.6, @types/react@^19, @types/react-dom@^19, prisma (+5 more)

### Community 12 - "Package Metadata & Seed Tooling"
Cohesion: 0.17
Nodes (11): tsx@^4.23.15, @types/node@^20, typescript@^5, name, prisma, seed, private, version (+3 more)

### Community 13 - "Core Runtime Dependencies"
Cohesion: 0.18
Nodes (11): dependencies, @auth/prisma-adapter@^2.11.3, lucide-react@^1.83.0, next@16.4.6, next-auth@^5.0.0-beta.32, @prisma/client@^6.19.3, react@19.3.0, react-dom@19.3.0 (+3 more)

### Community 14 - "NPM Lifecycle Scripts"
Cohesion: 0.29
Nodes (7): scripts, build, db:seed, dev, lint, postinstall, start

### Community 15 - "ESLint Configuration"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 16 - "NextAuth Type Declarations"
Cohesion: 0.33
Nodes (5): JWT, next-auth, next-auth/jwt, Session, User

### Community 17 - "Database Seeder & Hashing"
Cohesion: 0.40
Nodes (3): bcryptjs@^3.0.3, prisma, bcryptjs

## Knowledge Gaps
- **12 isolated node(s):** `{ GET, POST }`, `Development Server (localhost:3000)`, `Next.js Documentation`, `Next.js GitHub Repository`, `Next.js Deployment Documentation` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 98 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Next.js App Shell & Agent Rules` to `Core REST API Routes`, `Dashboard UI Pages`, `Analytics, CSV & Cron Routes`, `Funds Management & Sidebar Navigation`, `Invoices & Bills Module`, `Project & Database Documentation`, `User Registration & Rate Limiting`, `Categories API & Service`, `Package Metadata & Seed Tooling`, `Core Runtime Dependencies`?**
  _High betweenness centrality (0.316) - this node is a cross-community bridge._
- **What connects `{ GET, POST }`, `Development Server (localhost:3000)`, `Next.js Documentation` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Core REST API Routes` be split into smaller, more focused modules?**
  _Cohesion score 0.09526592635885447 - nodes in this community are weakly interconnected._
- **Why does `AppError` connect `Account, Budget & Ledger Services` to `Core REST API Routes`, `Analytics, CSV & Cron Routes`, `Funds Management & Sidebar Navigation`, `Invoices & Bills Module`, `User Registration & Rate Limiting`, `Categories API & Service`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Should `Dashboard UI Pages` be split into smaller, more focused modules?**
  _Cohesion score 0.0935374149659864 - nodes in this community are weakly interconnected._
- **Should `Analytics, CSV & Cron Routes` be split into smaller, more focused modules?**
  _Cohesion score 0.11100832562442182 - nodes in this community are weakly interconnected._
- **Should `Account, Budget & Ledger Services` be split into smaller, more focused modules?**
  _Cohesion score 0.0967741935483871 - nodes in this community are weakly interconnected._