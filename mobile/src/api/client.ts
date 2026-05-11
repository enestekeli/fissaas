import * as SecureStore from "expo-secure-store";
import type {
  ApiError,
  ChangePasswordRequest,
  ChangePasswordResponse,
  LoginRequest,
  LoginResponse,
  MeResponse,
  SummaryResponse,
  UploadResponse,
} from "./types";

const TOKEN_KEY = "auth_token";

let API_BASE_URL = "http://192.168.1.3:3000";

export function setBaseUrl(url: string) {
  API_BASE_URL = url.replace(/\/+$/, "");
}

const USER_KEY = "auth_user";

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function removeToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function saveUser(user: object): Promise<void> {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function getUser<T = object>(): Promise<T | null> {
  const raw = await SecureStore.getItemAsync(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function removeUser(): Promise<void> {
  await SecureStore.deleteItemAsync(USER_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    await removeToken();
    throw new Error("Oturum süresi doldu. Lütfen tekrar giriş yapın.");
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error((data as ApiError).message || "Bir hata oluştu.");
  }

  return data as T;
}

export async function login(body: LoginRequest): Promise<LoginResponse> {
  return request<LoginResponse>("/api/auth/company/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function getSummary(): Promise<SummaryResponse> {
  return request<SummaryResponse>("/api/receipts/summary");
}

export async function getMe(): Promise<MeResponse> {
  return request<MeResponse>("/api/companies/me");
}

export async function changePassword(
  body: ChangePasswordRequest
): Promise<ChangePasswordResponse> {
  return request<ChangePasswordResponse>("/api/companies/me/password", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function uploadReceipts(
  images: { uri: string; name: string; type: string }[]
): Promise<UploadResponse> {
  const formData = new FormData();
  for (const img of images) {
    formData.append("images", {
      uri: img.uri,
      name: img.name,
      type: img.type,
    } as any);
  }

  return request<UploadResponse>("/api/receipts/upload", {
    method: "POST",
    body: formData,
  });
}
