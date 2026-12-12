export type UserOut = {
  id: string;
  email: string;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  date_of_birth: string | null;
  mobile_number: string | null;
  role: "SUPER_ADMIN" | "STANDARD_USER" | "VIEWER";
};

export type AuthResponse = {
  access_token: string;
  refresh_token: string;
  profile_complete: boolean;
  user: UserOut;
};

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

export type AccountOut = {
  id: string;
  user_id: string;
  name: string;
  broker_or_amc: string | null;
  account_identifier: string | null;
  primary_source: "BROKER_API" | "ECAS_PDF" | "MANUAL" | "AUTO_SIP";
  created_at: string;
};

export type ShareOut = {
  id: string;
  account_id: string;
  granted_to_user_id: string;
  permission_level: "OWNER" | "EDITOR" | "VIEWER";
  granted_by_user_id: string;
};

export type SipScheduleOut = {
  id: string;
  account_id: string;
  asset_id: string;
  sip_mode: "AMOUNT" | "QUANTITY";
  amount: string | null;
  quantity: string | null;
  frequency: "DAILY" | "WEEKLY" | "MONTHLY";
  execution_day: number;
  start_date: string;
  next_run_date: string;
  status: "ACTIVE" | "PAUSED" | "STOPPED";
};

export type TransactionOut = {
  id: string;
  account_id: string;
  asset_id: string;
  txn_date: string;
  txn_type: "BUY" | "SELL";
  source: "BROKER_API" | "ECAS_PDF" | "MANUAL" | "AUTO_SIP";
  units: string;
  price: string;
  amount: string;
  fees: string;
  duplicate?: boolean;
};

export type AssetSearchResult = {
  scheme_code: string;
  scheme_name: string;
};

export type AssetOut = {
  id: string;
  isin: string | null;
  amfi_code: string | null;
  name: string;
  asset_type: string;
};
