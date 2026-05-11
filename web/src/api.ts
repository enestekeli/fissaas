export interface CompanyRow {
  id: string;
  company_name: string;
  vkn: string;
  client_code: string;
  mobile_username?: string;
  allocated_quota: number;
  used_quota: number;
  remaining_quota: number;
  pending_receipt_count: number;
  last_uploaded_at: string | null;
  is_active: boolean;
}

export interface QuotaSummary {
  total_monthly_quota: number;
  used_quota: number;
  remaining_quota: number;
}

export interface CreateCompanyInput {
  company_name: string;
  vkn: string;
  allocated_quota: number;
  mobile_username: string;
  mobile_password: string;
}

export interface CreateCompanyResponse {
  company: CompanyRow;
  mobile_username: string;
  temporary_password: string;
}

export interface ReceiptRow {
  id: string;
  image_url: string | null;
  created_at: string;
  receipt_date: string;
  receipt_no: string;
  vendor_vkn: string;
  total_amount: number;
  tax_amount: number;
  tax_rate: number;
  category: string;
  account_code: string | null;
  confidence_score: number | null;
  status: "pending" | "approved" | "rejected";
}

export interface ReceiptListFilters {
  status?: "pending" | "approved" | "rejected";
  missing_account_code?: boolean;
  missing_kdv?: boolean;
  low_confidence?: boolean;
  image_deleted?: boolean;
  month?: string;
  page?: number;
  limit?: number;
}

export interface AccountCodeRow {
  id: string;
  company_id: string;
  category_name: string;
  account_code: string;
}

export interface UpdateReceiptInput {
  receipt_date: string;
  receipt_no: string;
  vendor_vkn: string;
  total_amount: number;
  tax_amount: number;
  tax_rate: number;
  category: string;
  account_code?: string | null;
  persist_account_code?: boolean;
}

export interface AccountantLoginResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AccountantProfile {
  id: string;
  name: string;
  email: string;
  total_monthly_quota: number;
  used_quota: number;
  created_at: string;
}

export interface KdvGroup {
  tax_rate: number;
  receipt_count: number;
  total_amount: number;
  tax_amount: number;
  matrah: number;
}

export interface KdvGrandTotal {
  receipt_count: number;
  total_amount: number;
  tax_amount: number;
  matrah: number;
}

export interface KdvSummaryResponse {
  month: string;
  company: { id: string; company_name: string };
  groups: KdvGroup[];
  grand_total: KdvGrandTotal;
}

export interface AccountantOverviewResponse {
  today: {
    active_company_count: number;
    receipt_count: number;
    selected_company_receipt_count: number;
  };
  month: {
    value: string;
    active_company_count: number;
    receipt_count: number;
    selected_company_receipt_count: number;
  };
}

export interface AccountantUploadResponse {
  message: string;
  company_id: string;
  uploaded_count: number;
  receipts: ReceiptRow[];
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

function authHeaders() {
  const token = localStorage.getItem("accountant_token");

  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const auth = authHeaders();
  const baseHeaders: Record<string, string> = { "Content-Type": "application/json" };
  const headers = { ...baseHeaders, ...auth } as Record<string, string>;

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) }
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.message ?? "İşlem tamamlanamadı.");
  }

  return payload as T;
}

export function fetchCompanies() {
  return requestJson<{ companies: CompanyRow[] }>("/api/companies");
}

export function loginAccountant(email: string, password: string) {
  return requestJson<AccountantLoginResponse>("/api/auth/accountant/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
}

export function fetchAccountantProfile() {
  return requestJson<{ profile: AccountantProfile }>("/api/accountant/me");
}

export function updateAccountantProfile(name: string, email: string) {
  return requestJson<{ profile: AccountantProfile }>("/api/accountant/me", {
    method: "PATCH",
    body: JSON.stringify({ name, email })
  });
}

export function fetchQuotaSummary() {
  return requestJson<QuotaSummary>("/api/companies/quota-summary");
}

export function createCompany(input: CreateCompanyInput) {
  return requestJson<CreateCompanyResponse>("/api/companies", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function fetchCompanyReceipts(companyId: string, filters: ReceiptListFilters = {}) {
  const params = new URLSearchParams({ company_id: companyId });

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== false && value !== "") {
      params.set(key, String(value));
    }
  });

  return requestJson<{
    receipts: ReceiptRow[];
    pagination: { page: number; limit: number; total: number; total_pages: number };
  }>(`/api/accountant/receipts?${params.toString()}`);
}

export function saveReceipt(receiptId: string, input: UpdateReceiptInput) {
  return requestJson<{ receipt: ReceiptRow }>(`/api/accountant/receipts/${receiptId}`, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}

export function approveReceipt(receiptId: string, input: UpdateReceiptInput) {
  return requestJson<{ receipt: ReceiptRow }>(`/api/accountant/receipts/${receiptId}/approve`, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}

export function rejectReceipt(receiptId: string) {
  return requestJson<{ receipt: ReceiptRow }>(`/api/accountant/receipts/${receiptId}/reject`, {
    method: "PATCH"
  });
}

export function bulkApproveReceipts(receiptIds: string[]) {
  return requestJson<{
    approved_count: number;
    skipped_count: number;
    approved_receipt_ids: string[];
  }>("/api/accountant/receipts/bulk-approve", {
    method: "POST",
    body: JSON.stringify({ receipt_ids: receiptIds })
  });
}

export function fetchAccountCodes(companyId: string) {
  return requestJson<{ account_codes: AccountCodeRow[]; unmatched_categories: string[] }>(
    `/api/account-codes?company_id=${encodeURIComponent(companyId)}`
  );
}

export function upsertAccountCode(companyId: string, categoryName: string, accountCode: string) {
  return requestJson<{ account_code: AccountCodeRow }>(
    `/api/account-codes?company_id=${encodeURIComponent(companyId)}`,
    {
      method: "PUT",
      body: JSON.stringify({ category_name: categoryName, account_code: accountCode })
    }
  );
}

export function exportUrl(kind: "excel" | "luca", companyId?: string, month?: string) {
  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : "";
  const params = new URLSearchParams(query.replace("?", ""));

  if (month) {
    params.set("month", month);
  }

  const queryString = params.toString();
  return `${API_BASE}/api/export/${kind}${queryString ? `?${queryString}` : ""}`;
}

export function fetchKdvSummary(companyId: string, month?: string) {
  const params = new URLSearchParams({ company_id: companyId });
  if (month) params.set("month", month);
  return requestJson<KdvSummaryResponse>(`/api/accountant/receipts/kdv-summary?${params.toString()}`);
}

export function fetchAccountantOverview(companyId: string, month?: string) {
  const params = new URLSearchParams({ company_id: companyId });
  if (month) params.set("month", month);
  return requestJson<AccountantOverviewResponse>(
    `/api/accountant/receipts/overview?${params.toString()}`
  );
}

export async function downloadExport(kind: "excel" | "luca", companyId?: string, month?: string) {
  const auth = authHeaders();
  const headers = { ...auth } as Record<string, string>;

  const response = await fetch(exportUrl(kind, companyId, month), {
    headers
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.message ?? "Export alinamadi.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = kind === "luca" ? "luca-fis-aktarim.csv" : "standart-fisler.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function uploadReceiptsByAccountant(companyId: string, files: File[]) {
  const token = localStorage.getItem("accountant_token");
  const formData = new FormData();
  formData.append("company_id", companyId);
  files.forEach((file) => formData.append("images", file));

  const response = await fetch(`${API_BASE}/api/accountant/receipts/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.message ?? "Fis yuklenemedi.");
  }

  return payload as AccountantUploadResponse;
}
