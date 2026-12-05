---
type: community
cohesion: 0.10
members: 59
---

# Core REST API Routes

**Cohesion:** 0.10 - loosely connected
**Members:** 59 nodes

## Members
- [[dot-getBudgetsWithActuals()]] - code - src/server/services/budget.service.ts
- [[BudgetQueryInput]] - code - src/server/validators/budget.validator.ts
- [[BudgetService]] - code - src/server/services/budget.service.ts
- [[CreateTransactionInput]] - code - src/server/validators/transaction.validator.ts
- [[DELETE()]] - code - src/app/api/v1/accounts/[id]/route.ts
- [[DELETE()_1]] - code - src/app/api/v1/budgets/[id]/route.ts
- [[DELETE()_2]] - code - src/app/api/v1/invoices-bills/[id]/route.ts
- [[DELETE()_3]] - code - src/app/api/v1/recurring/[id]/route.ts
- [[DELETE()_4]] - code - src/app/api/v1/transactions/[id]/route.ts
- [[GET()]] - code - src/app/api/v1/accounts/[id]/route.ts
- [[GET()_1]] - code - src/app/api/v1/accounts/route.ts
- [[GET()_2]] - code - src/app/api/v1/analytics/forecast/route.ts
- [[GET()_3]] - code - src/app/api/v1/analytics/summary/route.ts
- [[GET()_4]] - code - src/app/api/v1/audit-logs/route.ts
- [[GET()_5]] - code - src/app/api/v1/auth/me/route.ts
- [[GET()_6]] - code - src/app/api/v1/budgets/route.ts
- [[GET()_7]] - code - src/app/api/v1/invoices-bills/[id]/route.ts
- [[GET()_8]] - code - src/app/api/v1/recurring/route.ts
- [[GET()_9]] - code - src/app/api/v1/transactions/[id]/route.ts
- [[GET()_10]] - code - src/app/api/v1/transactions/route.ts
- [[PATCH()]] - code - src/app/api/v1/accounts/[id]/route.ts
- [[PATCH()_1]] - code - src/app/api/v1/budgets/[id]/route.ts
- [[PATCH()_2]] - code - src/app/api/v1/invoices-bills/[id]/route.ts
- [[PATCH()_3]] - code - src/app/api/v1/recurring/[id]/route.ts
- [[PATCH()_4]] - code - src/app/api/v1/transactions/[id]/route.ts
- [[POST()]] - code - src/app/api/v1/accounts/route.ts
- [[POST()_1]] - code - src/app/api/v1/budgets/route.ts
- [[POST()_2]] - code - src/app/api/v1/recurring/route.ts
- [[POST()_3]] - code - src/app/api/v1/transactions/import-csv/route.ts
- [[POST()_4]] - code - src/app/api/v1/transactions/route.ts
- [[RouteParams]] - code - src/app/api/v1/transactions/[id]/route.ts
- [[UpdateTransactionInput]] - code - src/server/validators/transaction.validator.ts
- [[accountService_1]] - code - src/server/services/account.service.ts
- [[accountsidroute.ts]] - code - src/app/api/v1/accounts/[id]/route.ts
- [[accountsroute.ts]] - code - src/app/api/v1/accounts/route.ts
- [[apiSuccess()]] - code - src/server/lib/api-handler.ts
- [[budget.validator.ts]] - code - src/server/validators/budget.validator.ts
- [[budgetQuerySchema]] - code - src/server/validators/budget.validator.ts
- [[budgetService_1]] - code - src/server/services/budget.service.ts
- [[budgetsidroute.ts]] - code - src/app/api/v1/budgets/[id]/route.ts
- [[budgetsroute.ts]] - code - src/app/api/v1/budgets/route.ts
- [[createBudgetSchema]] - code - src/server/validators/budget.validator.ts
- [[createRecurringRuleSchema]] - code - src/server/validators/recurring.validator.ts
- [[createTransactionSchema]] - code - src/server/validators/transaction.validator.ts
- [[handleApiError()]] - code - src/server/lib/api-handler.ts
- [[invoices-billsidroute.ts]] - code - src/app/api/v1/invoices-bills/[id]/route.ts
- [[ledgerService_1]] - code - src/server/services/ledger.service.ts
- [[parseCsv()]] - code - src/app/api/v1/transactions/import-csv/route.ts
- [[recurring.validator.ts]] - code - src/server/validators/recurring.validator.ts
- [[recurringidroute.ts]] - code - src/app/api/v1/recurring/[id]/route.ts
- [[recurringroute.ts]] - code - src/app/api/v1/recurring/route.ts
- [[requireAuth()]] - code - src/server/auth.ts
- [[transaction.validator.ts]] - code - src/server/validators/transaction.validator.ts
- [[transactionFilterSchema]] - code - src/server/validators/transaction.validator.ts
- [[transactionsidroute.ts]] - code - src/app/api/v1/transactions/[id]/route.ts
- [[transactionsroute.ts]] - code - src/app/api/v1/transactions/route.ts
- [[updateBudgetSchema]] - code - src/server/validators/budget.validator.ts
- [[updateRecurringRuleSchema]] - code - src/server/validators/recurring.validator.ts
- [[updateTransactionSchema]] - code - src/server/validators/transaction.validator.ts

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Core_REST_API_Routes
SORT file.name ASC
```

## Connections to other communities
- 71 edges to [[_COMMUNITY_Analytics, CSV & Cron Routes]]
- 19 edges to [[_COMMUNITY_Invoices & Bills Module]]
- 18 edges to [[_COMMUNITY_Categories API & Service]]
- 17 edges to [[_COMMUNITY_Account, Budget & Ledger Services]]
- 16 edges to [[_COMMUNITY_Funds Management & Sidebar Navigation]]
- 13 edges to [[_COMMUNITY_User Registration & Rate Limiting]]
- 9 edges to [[_COMMUNITY_Next.js App Shell & Agent Rules]]
- 1 edge to [[_COMMUNITY_Project & Database Documentation]]

## Top bridge nodes
- [[requireAuth()]] - degree 61, connects to 6 communities
- [[handleApiError()]] - degree 64, connects to 5 communities
- [[apiSuccess()]] - degree 61, connects to 5 communities
- [[accountsidroute.ts]] - degree 14, connects to 4 communities
- [[accountsroute.ts]] - degree 13, connects to 4 communities