---
type: community
cohesion: 0.14
members: 17
---

# User Registration & Rate Limiting

**Cohesion:** 0.14 - loosely connected
**Members:** 17 nodes

## Members
- [[dot-createAccount()]] - code - src/server/services/account.service.ts
- [[CreateAccountInput]] - code - src/server/validators/account.validator.ts
- [[DEFAULT_CATEGORIES]] - code - src/app/api/v1/auth/register/route.ts
- [[POST()_9]] - code - src/app/api/v1/auth/register/route.ts
- [[RateLimitRecord]] - code - src/server/lib/rate-limiter.ts
- [[account.validator.ts]] - code - src/server/validators/account.validator.ts
- [[apiError()]] - code - src/server/lib/api-handler.ts
- [[checkRateLimit()]] - code - src/server/lib/rate-limiter.ts
- [[createAccountSchema]] - code - src/server/validators/account.validator.ts
- [[rate-limiter.ts]] - code - src/server/lib/rate-limiter.ts
- [[rateLimitStore]] - code - src/server/lib/rate-limiter.ts
- [[rateLimiter]] - code - src/server/lib/rate-limiter.ts
- [[registerroute.ts]] - code - src/app/api/v1/auth/register/route.ts
- [[registerSchema]] - code - src/app/api/v1/auth/register/route.ts
- [[updateAccountSchema]] - code - src/server/validators/account.validator.ts
- [[zod]] - concept - package.json
- [[zod@4.6.7]] - code - package.json

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/User_Registration__Rate_Limiting
SORT file.name ASC
```

## Connections to other communities
- 13 edges to [[_COMMUNITY_Core REST API Routes]]
- 10 edges to [[_COMMUNITY_Analytics, CSV & Cron Routes]]
- 4 edges to [[_COMMUNITY_Account, Budget & Ledger Services]]
- 1 edge to [[_COMMUNITY_Next.js App Shell & Agent Rules]]
- 1 edge to [[_COMMUNITY_Package Metadata & Seed Tooling]]
- 1 edge to [[_COMMUNITY_Core Runtime Dependencies]]
- 1 edge to [[_COMMUNITY_Database Seeder & Hashing]]
- 1 edge to [[_COMMUNITY_Funds Management & Sidebar Navigation]]
- 1 edge to [[_COMMUNITY_Invoices & Bills Module]]
- 1 edge to [[_COMMUNITY_Categories API & Service]]

## Top bridge nodes
- [[zod]] - degree 12, connects to 6 communities
- [[registerroute.ts]] - degree 14, connects to 4 communities
- [[account.validator.ts]] - degree 8, connects to 3 communities
- [[rate-limiter.ts]] - degree 7, connects to 2 communities
- [[apiError()]] - degree 6, connects to 2 communities