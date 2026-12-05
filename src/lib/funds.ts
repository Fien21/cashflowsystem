/**
 * Client-requested simple fund buckets.
 * Shared by the sidebar, pages and server (no server-only imports here).
 */
export const FUNDS = [
  { slug: "donation", code: "01", label: "Donation", categoryName: "Donation", color: "#10b981" },
  { slug: "pickleball", code: "02", label: "Pickleball", categoryName: "Pickleball", color: "#06b6d4" },
  { slug: "collection", code: "03", label: "Collection", categoryName: "Collection", color: "#8b5cf6" },
  { slug: "others", code: "04", label: "Others", categoryName: "Others", color: "#f59e0b" },
] as const;

export type Fund = (typeof FUNDS)[number];
export type FundSlug = Fund["slug"];

export function getFund(slug: string): Fund | undefined {
  return FUNDS.find((f) => f.slug === slug);
}
