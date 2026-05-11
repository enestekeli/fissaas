export interface LoginRequest {
  client_code: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    accountant_id: string;
    company_name: string;
    vkn: string;
    client_code: string;
    mobile_username: string;
    allocated_quota: number;
    used_quota: number;
  };
}

export interface ReceiptSummary {
  id: string;
  category: string;
  vendor_vkn: string;
  receipt_date: string;
  receipt_no: string;
  total_amount: number;
  tax_amount: number;
  status: "pending" | "approved" | "rejected";
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  tax: number;
  count: number;
  percent: number;
}

export interface Budget {
  allocated: number;
  used: number;
  remaining: number;
  percent: number;
}

export interface SummaryResponse {
  receipt_count: number;
  total_expense: number;
  total_tax: number;
  previous_month_count: number;
  budget: Budget;
  recent_receipts: ReceiptSummary[];
  category_breakdown: CategoryBreakdown[];
}

export interface CompanyProfile {
  id: string;
  company_name: string;
  vkn: string;
  client_code: string;
  allocated_quota: number;
  used_quota: number;
  is_active: boolean;
}

export interface AccountantInfo {
  name: string;
  email: string;
}

export interface MeResponse {
  company: CompanyProfile;
  accountant: AccountantInfo;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface ChangePasswordResponse {
  message: string;
}

export interface UploadResponse {
  message: string;
  company_id: string;
  files: {
    original_name: string;
    image_url: string;
  }[];
}

export interface ApiError {
  message: string;
}
