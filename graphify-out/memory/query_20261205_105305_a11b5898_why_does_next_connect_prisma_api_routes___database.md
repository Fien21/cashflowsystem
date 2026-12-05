---
type: "query"
date: "2026-12-05T10:53:05.792091+00:00"
question: "Why does next connect Prisma API Routes & Database to Dev Tooling & Linting Config, React & Next.js Runtime, Root Layout & Fonts?"
contributor: "graphify"
outcome: "useful"
source_nodes: ["next", "next@16.4.6", "layout.tsx", "package.json", "next.config.ts", "accounts/route.ts", "entries/route.ts", "[id]/route.ts", "transactions/route.ts"]
---

# Q: Why does next connect Prisma API Routes & Database to Dev Tooling & Linting Config, React & Next.js Runtime, Root Layout & Fonts?

## Answer

Expanded from original query via vocab: [next, prisma, route, database, dev, eslint, config, react, layout, font]. Traversal around ref_next (package.json L17) shows 8 direct EXTRACTED edges spanning 4 communities: (1) Prisma API Routes & Database: 4 API routes (accounts/route.ts L1, entries/route.ts L1, [id]/route.ts L1, transactions/route.ts L1) plus next.config.ts L1 all import from next, pulling the shared next package node into their community by consumer gravity; (2) Root Layout & Fonts: src/app/layout.tsx (L1-L2) imports Metadata and Geist fonts from next; (3) Dev Tooling & Linting Config: package.json (L17) imports next alongside devDependencies/eslint-config-next (L27); (4) React & Next.js Runtime: next@16.4.6 (package.json L17) declares next inside the runtime dependencies block alongside react and react-dom.

## Outcome

- Signal: useful

## Source Nodes

- next
- next@16.4.6
- layout.tsx
- package.json
- next.config.ts
- accounts/route.ts
- entries/route.ts
- [id]/route.ts
- transactions/route.ts