import type { components } from "./api-types";

// Response shapes below are aliases onto the backend's generated OpenAPI
// types (see src/lib/api-types.ts, regenerated via `npm run sync-types`) so a
// backend field rename/removal breaks this build at compile time instead of
// failing silently at runtime.
export type UserOut = components["schemas"]["UserOut"];
export type AuthResponse = components["schemas"]["AuthResponse"];

export function isProfileComplete(user: UserOut): boolean {
  return Boolean(user.first_name && user.last_name && user.date_of_birth && user.mobile_number);
}

export function displayName(user: UserOut): string {
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.email;
}

export function initials(user: UserOut): string {
  const parts = [user.first_name, user.last_name].filter(Boolean) as string[];
  if (parts.length === 0) return user.email.slice(0, 2).toUpperCase();
  return parts.map((p) => p[0]).join("").toUpperCase();
}

export type AccountOut = components["schemas"]["AccountOut"];
export type ShareOut = components["schemas"]["ShareOut"];
export type SipScheduleOut = components["schemas"]["SipScheduleOut"];
export type TransactionOut = components["schemas"]["TransactionOut"];
export type AssetSearchResult = components["schemas"]["AssetSearchResult"];
export type AssetOut = components["schemas"]["AssetOut"];

// Phase 2 — multi-mode ingestion (eCAS PDF, CSV/tradebook importer).
export type DraftTransaction = components["schemas"]["DraftTransaction-Output"];
export type PreviewResponse = components["schemas"]["PreviewResponse"];
export type ConfirmResult = components["schemas"]["ConfirmResult"];
export type BrokerCsvMappingOut = components["schemas"]["BrokerCsvMappingOut"];

// Phase 3 — EOD pricing & analytics (FIFO cost basis, XIRR, mix, net worth).
export type HoldingOut = components["schemas"]["HoldingOut"];
export type PortfolioAnalyticsOut = components["schemas"]["PortfolioAnalyticsOut"];
export type NetWorthOut = components["schemas"]["NetWorthOut"];
export type NetWorthAssetOut = components["schemas"]["NetWorthAssetOut"];
export type OverlapPairOut = components["schemas"]["OverlapPairOut"];

// Phase 4 — AI insights, goal engine, watchlist (agents/co-pilot excluded).
export type GoalOut = components["schemas"]["GoalOut"];
export type GoalCreate = components["schemas"]["GoalCreate"];
export type GoalUpdate = components["schemas"]["GoalUpdate"];
export type AiPreferencesOut = components["schemas"]["AiPreferencesOut"];
export type AiPreferencesUpdate = components["schemas"]["AiPreferencesUpdate"];
export type GoalAssessmentOut = components["schemas"]["GoalAssessmentOut"];
export type WatchlistItemOut = components["schemas"]["WatchlistItemOut"];
export type WatchlistItemCreate = components["schemas"]["WatchlistItemCreate"];
export type AssetInsightOut = components["schemas"]["AssetInsightOut"];
export type NewsFeedItemOut = components["schemas"]["NewsFeedItemOut"];
export type GeneralNewsOut = components["schemas"]["GeneralNewsOut"];
export type GeneralNewsDigestOut = components["schemas"]["GeneralNewsDigestOut"];
export type GeneralNewsItemOut = components["schemas"]["GeneralNewsItemOut"];
