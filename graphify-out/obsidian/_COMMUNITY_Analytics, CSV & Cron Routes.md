---
type: community
cohesion: 0.11
members: 47
---

# Analytics, CSV & Cron Routes

**Cohesion:** 0.11 - loosely connected
**Members:** 47 nodes

## Members
- [[dot-advanceDate()]] - code - src/server/services/forecast.service.ts
- [[dot-getForecast()]] - code - src/server/services/forecast.service.ts
- [[dot-getLogs()]] - code - src/server/services/audit.service.ts
- [[dot-getSummaryMetrics()]] - code - src/server/services/forecast.service.ts
- [[dot-log()]] - code - src/server/services/audit.service.ts
- [[@prismaclient]] - concept - package.json
- [[ApiResponse_1]] - code - src/server/lib/api-handler.ts
- [[AuditService]] - code - src/server/services/audit.service.ts
- [[BudgetStatusDTO]] - code - src/server/services/budget.service.ts
- [[CashflowSummaryDTO]] - code - src/server/services/forecast.service.ts
- [[ForecastDayDTO]] - code - src/server/services/forecast.service.ts
- [[ForecastResultDTO]] - code - src/server/services/forecast.service.ts
- [[ForecastService]] - code - src/server/services/forecast.service.ts
- [[GET()_11]] - code - src/app/api/v1/reports/export-csv/route.ts
- [[LogAuditParams]] - code - src/server/services/audit.service.ts
- [[POST()_5]] - code - src/app/api/v1/cron/process-recurring/route.ts
- [[ParsedCsvRow]] - code - src/app/api/v1/transactions/import-csv/route.ts
- [[dot-nextauthroute.ts]] - code - src/app/api/auth/[...nextauth]/route.ts
- [[account.service.ts]] - code - src/server/services/account.service.ts
- [[api-handler.ts]] - code - src/server/lib/api-handler.ts
- [[audit-logsroute.ts]] - code - src/app/api/v1/audit-logs/route.ts
- [[audit.service.ts]] - code - src/server/services/audit.service.ts
- [[auditService_1]] - code - src/server/services/audit.service.ts
- [[auth.ts]] - code - src/server/auth.ts
- [[budget.service.ts]] - code - src/server/services/budget.service.ts
- [[category.service.ts]] - code - src/server/services/category.service.ts
- [[escapeCsvField()]] - code - src/app/api/v1/reports/export-csv/route.ts
- [[export-csvroute.ts]] - code - src/app/api/v1/reports/export-csv/route.ts
- [[forecast.service.ts]] - code - src/server/services/forecast.service.ts
- [[forecastroute.ts]] - code - src/app/api/v1/analytics/forecast/route.ts
- [[forecastService_1]] - code - src/server/services/forecast.service.ts
- [[globalForPrisma]] - code - src/server/db/prisma.ts
- [[handlers]] - code - src/server/auth.ts
- [[import-csvroute.ts]] - code - src/app/api/v1/transactions/import-csv/route.ts
- [[invoice-bill.service.ts]] - code - src/server/services/invoice-bill.service.ts
- [[ledger.service.ts]] - code - src/server/services/ledger.service.ts
- [[loginSchema]] - code - src/server/auth.ts
- [[meroute.ts]] - code - src/app/api/v1/auth/me/route.ts
- [[prisma_3]] - code - src/server/db/prisma.ts
- [[prisma.ts]] - code - src/server/db/prisma.ts
- [[process-recurringroute.ts]] - code - src/app/api/v1/cron/process-recurring/route.ts
- [[recurring.service.ts]] - code - src/server/services/recurring.service.ts
- [[recurringService_1]] - code - src/server/services/recurring.service.ts
- [[requireCronSecret()]] - code - src/server/auth.ts
- [[signIn]] - code - src/server/auth.ts
- [[signOut]] - code - src/server/auth.ts
- [[summaryroute.ts]] - code - src/app/api/v1/analytics/summary/route.ts

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Analytics_CSV__Cron_Routes
SORT file.name ASC
```

## Connections to other communities
- 71 edges to [[_COMMUNITY_Core REST API Routes]]
- 19 edges to [[_COMMUNITY_Account, Budget & Ledger Services]]
- 13 edges to [[_COMMUNITY_Invoices & Bills Module]]
- 11 edges to [[_COMMUNITY_Categories API & Service]]
- 10 edges to [[_COMMUNITY_User Registration & Rate Limiting]]
- 8 edges to [[_COMMUNITY_Next.js App Shell & Agent Rules]]
- 8 edges to [[_COMMUNITY_Funds Management & Sidebar Navigation]]
- 2 edges to [[_COMMUNITY_Database Seeder & Hashing]]
- 2 edges to [[_COMMUNITY_Project & Database Documentation]]
- 1 edge to [[_COMMUNITY_Dashboard UI Pages]]
- 1 edge to [[_COMMUNITY_Package Metadata & Seed Tooling]]
- 1 edge to [[_COMMUNITY_Core Runtime Dependencies]]

## Top bridge nodes
- [[auth.ts]] - degree 38, connects to 9 communities
- [[api-handler.ts]] - degree 40, connects to 7 communities
- [[invoice-bill.service.ts]] - degree 18, connects to 3 communities
- [[ledger.service.ts]] - degree 17, connects to 3 communities
- [[import-csvroute.ts]] - degree 16, connects to 3 communities