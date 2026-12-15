// Asset-class config for the Portfolio Manager screen (design: Portfolio.dc.html).
// `implemented: true` classes are built; the rest are shown in the sidebar for
// the full intended IA, per the design, but have no Add flow yet — see the
// master plan's "Future Ideas" section.
//
// Two different `kind`s of implemented class exist:
//  - "market": priced holdings built from the ledger (transactions + Phase 3
//    analytics) — Stocks, Mutual funds, ETFs.
//  - "net_worth": manually-updated balances from Phase 3's net worth engine
//    (`net_worth_assets`), never traded/priced — Fixed deposits, EPF · PPF.

export type AssetClassKey = "stocks" | "mf" | "etf" | "bonds" | "fd" | "retire" | "gold" | "realestate" | "cash";

export type AssetClassMeta = {
  label: string;
  group: "market" | "fixed" | "other";
  kind: "market" | "net_worth" | "none";
  assetTypes: string[]; // backend `assets.asset_type` values this class aggregates (kind: "market")
  netWorthClasses: { value: string; label: string }[]; // backend `net_worth_assets.asset_class` values (kind: "net_worth")
  implemented: boolean;
  desc: string;
};

export const ASSET_CLASSES: Record<AssetClassKey, AssetClassMeta> = {
  stocks: { label: "Stocks", group: "market", kind: "market", assetTypes: ["EQUITY"], netWorthClasses: [], implemented: true, desc: "Direct equity held in your demat accounts." },
  mf: { label: "Mutual funds", group: "market", kind: "market", assetTypes: ["MUTUAL_FUND"], netWorthClasses: [], implemented: true, desc: "Equity, debt, index and liquid mutual funds, including SIPs." },
  etf: { label: "ETFs", group: "market", kind: "market", assetTypes: ["ETF"], netWorthClasses: [], implemented: true, desc: "Exchange-traded funds held in your demat account." },
  bonds: { label: "Bonds", group: "market", kind: "none", assetTypes: [], netWorthClasses: [], implemented: false, desc: "Government securities, corporate bonds and NCDs." },
  fd: { label: "Fixed deposits", group: "fixed", kind: "net_worth", assetTypes: [], netWorthClasses: [{ value: "FD", label: "Fixed deposit" }], implemented: true, desc: "Bank and NBFC fixed deposits — balances you update yourself." },
  retire: { label: "EPF · PPF · NPS", group: "fixed", kind: "net_worth", assetTypes: [], netWorthClasses: [{ value: "EPF", label: "EPF" }, { value: "PPF", label: "PPF" }], implemented: true, desc: "Retirement and long-term savings schemes — balances you update yourself." },
  gold: { label: "Gold", group: "other", kind: "none", assetTypes: [], netWorthClasses: [], implemented: false, desc: "Physical gold, Sovereign Gold Bonds and digital gold." },
  realestate: { label: "Real estate", group: "other", kind: "none", assetTypes: [], netWorthClasses: [], implemented: false, desc: "Homes, plots and commercial property, valued by your estimates." },
  cash: { label: "Cash & savings", group: "other", kind: "none", assetTypes: [], netWorthClasses: [], implemented: false, desc: "Savings and current accounts, and money kept for emergencies." },
};

export const ASSET_CLASS_GROUPS: { key: string; label: string; classes: AssetClassKey[] }[] = [
  { key: "market", label: "Market-linked", classes: ["stocks", "mf", "etf", "bonds"] },
  { key: "fixed", label: "Fixed income & retirement", classes: ["fd", "retire"] },
  { key: "other", label: "Other assets", classes: ["gold", "realestate", "cash"] },
];

export function classForAssetType(assetType: string | null | undefined): AssetClassKey | null {
  if (!assetType) return null;
  const entry = (Object.entries(ASSET_CLASSES) as [AssetClassKey, AssetClassMeta][]).find(([, meta]) =>
    meta.assetTypes.includes(assetType)
  );
  return entry ? entry[0] : null;
}

export function classForNetWorthAssetClass(assetClass: string | null | undefined): AssetClassKey | null {
  if (!assetClass) return null;
  const entry = (Object.entries(ASSET_CLASSES) as [AssetClassKey, AssetClassMeta][]).find(([, meta]) =>
    meta.netWorthClasses.some((c) => c.value === assetClass)
  );
  return entry ? entry[0] : null;
}
