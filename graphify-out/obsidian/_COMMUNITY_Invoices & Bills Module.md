---
type: community
cohesion: 0.13
members: 22
---

# Invoices & Bills Module

**Cohesion:** 0.13 - loosely connected
**Members:** 22 nodes

## Members
- [[dot-createInvoiceBill()]] - code - src/server/services/invoice-bill.service.ts
- [[dot-deleteInvoiceBill()]] - code - src/server/services/invoice-bill.service.ts
- [[dot-getInvoiceBillById()]] - code - src/server/services/invoice-bill.service.ts
- [[dot-getInvoicesBills()]] - code - src/server/services/invoice-bill.service.ts
- [[dot-settleInvoiceBill()]] - code - src/server/services/invoice-bill.service.ts
- [[dot-updateInvoiceBill()]] - code - src/server/services/invoice-bill.service.ts
- [[CreateInvoiceBillInput]] - code - src/server/validators/invoice-bill.validator.ts
- [[GET()_14]] - code - src/app/api/v1/invoices-bills/route.ts
- [[InvoiceBillQueryInput]] - code - src/server/validators/invoice-bill.validator.ts
- [[InvoiceBillService]] - code - src/server/services/invoice-bill.service.ts
- [[POST()_7]] - code - src/app/api/v1/invoices-bills/[id]/pay/route.ts
- [[POST()_8]] - code - src/app/api/v1/invoices-bills/route.ts
- [[SettleInvoiceBillInput]] - code - src/server/validators/invoice-bill.validator.ts
- [[UpdateInvoiceBillInput]] - code - src/server/validators/invoice-bill.validator.ts
- [[createInvoiceBillSchema]] - code - src/server/validators/invoice-bill.validator.ts
- [[invoice-bill.validator.ts]] - code - src/server/validators/invoice-bill.validator.ts
- [[invoiceBillQuerySchema]] - code - src/server/validators/invoice-bill.validator.ts
- [[invoiceBillService_1]] - code - src/server/services/invoice-bill.service.ts
- [[invoices-billsroute.ts]] - code - src/app/api/v1/invoices-bills/route.ts
- [[payroute.ts]] - code - src/app/api/v1/invoices-bills/[id]/pay/route.ts
- [[settleInvoiceBillSchema]] - code - src/server/validators/invoice-bill.validator.ts
- [[updateInvoiceBillSchema]] - code - src/server/validators/invoice-bill.validator.ts

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Invoices__Bills_Module
SORT file.name ASC
```

## Connections to other communities
- 19 edges to [[_COMMUNITY_Core REST API Routes]]
- 13 edges to [[_COMMUNITY_Analytics, CSV & Cron Routes]]
- 4 edges to [[_COMMUNITY_Account, Budget & Ledger Services]]
- 2 edges to [[_COMMUNITY_Next.js App Shell & Agent Rules]]
- 1 edge to [[_COMMUNITY_User Registration & Rate Limiting]]

## Top bridge nodes
- [[invoices-billsroute.ts]] - degree 14, connects to 3 communities
- [[invoice-bill.validator.ts]] - degree 13, connects to 3 communities
- [[payroute.ts]] - degree 12, connects to 3 communities
- [[InvoiceBillService]] - degree 10, connects to 2 communities
- [[invoiceBillService_1]] - degree 4, connects to 2 communities