---
type: community
cohesion: 0.10
members: 31
---

# Account, Budget & Ledger Services

**Cohesion:** 0.10 - loosely connected
**Members:** 31 nodes

## Members
- [[dot-applyBalanceEffect()]] - code - src/server/services/ledger.service.ts
- [[dot-calculateNextDueDate()]] - code - src/server/services/recurring.service.ts
- [[dot-constructor()_1]] - code - src/server/lib/api-handler.ts
- [[dot-createBudget()]] - code - src/server/services/budget.service.ts
- [[dot-createRecurringRule()]] - code - src/server/services/recurring.service.ts
- [[dot-createTransaction()]] - code - src/server/services/ledger.service.ts
- [[dot-deleteAccount()]] - code - src/server/services/account.service.ts
- [[dot-deleteBudget()]] - code - src/server/services/budget.service.ts
- [[dot-deleteRecurringRule()]] - code - src/server/services/recurring.service.ts
- [[dot-deleteTransaction()]] - code - src/server/services/ledger.service.ts
- [[dot-getAccountById()]] - code - src/server/services/account.service.ts
- [[dot-getAccounts()]] - code - src/server/services/account.service.ts
- [[dot-getOwnedAccount()]] - code - src/server/services/ledger.service.ts
- [[dot-getRecurringRules()]] - code - src/server/services/recurring.service.ts
- [[dot-getTransactionById()]] - code - src/server/services/ledger.service.ts
- [[dot-getTransactions()]] - code - src/server/services/ledger.service.ts
- [[dot-processDueRecurringRules()]] - code - src/server/services/recurring.service.ts
- [[dot-updateAccount()]] - code - src/server/services/account.service.ts
- [[dot-updateBudget()]] - code - src/server/services/budget.service.ts
- [[dot-updateRecurringRule()]] - code - src/server/services/recurring.service.ts
- [[dot-updateTransaction()]] - code - src/server/services/ledger.service.ts
- [[AccountService]] - code - src/server/services/account.service.ts
- [[AppError]] - code - src/server/lib/api-handler.ts
- [[CreateBudgetInput]] - code - src/server/validators/budget.validator.ts
- [[CreateRecurringRuleInput]] - code - src/server/validators/recurring.validator.ts
- [[LedgerService]] - code - src/server/services/ledger.service.ts
- [[RecurringService]] - code - src/server/services/recurring.service.ts
- [[TransactionFilterInput]] - code - src/server/validators/transaction.validator.ts
- [[UpdateAccountInput]] - code - src/server/validators/account.validator.ts
- [[UpdateBudgetInput]] - code - src/server/validators/budget.validator.ts
- [[UpdateRecurringRuleInput]] - code - src/server/validators/recurring.validator.ts

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Account_Budget__Ledger_Services
SORT file.name ASC
```

## Connections to other communities
- 19 edges to [[_COMMUNITY_Analytics, CSV & Cron Routes]]
- 17 edges to [[_COMMUNITY_Core REST API Routes]]
- 4 edges to [[_COMMUNITY_User Registration & Rate Limiting]]
- 4 edges to [[_COMMUNITY_Invoices & Bills Module]]
- 3 edges to [[_COMMUNITY_Categories API & Service]]
- 3 edges to [[_COMMUNITY_Funds Management & Sidebar Navigation]]

## Top bridge nodes
- [[AppError]] - degree 37, connects to 6 communities
- [[LedgerService]] - degree 11, connects to 3 communities
- [[AccountService]] - degree 8, connects to 3 communities
- [[RecurringService]] - degree 10, connects to 2 communities
- [[UpdateAccountInput]] - degree 3, connects to 2 communities