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
