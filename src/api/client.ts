import { ApiResponse } from "../types/partner";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://finsocap.cloud/api").replace(/\/+$/, "");

export function getPartnerToken(): string | null {
  return typeof window==="undefined"?null:localStorage.getItem("finsocap_partner_token");
}

export function setPartnerToken(token: string) {
  localStorage.setItem("finsocap_partner_token", token);
}

export function clearPartnerSession() {
  localStorage.removeItem("finsocap_partner_token");
  localStorage.removeItem("finsocap_partner_profile");
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getPartnerToken();
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const res = await fetch(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    clearPartnerSession();
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    throw new Error("Session expired. Please login again.");
  }

  const json = await res.json().catch(() => ({ success: false, message: "Invalid server response", data: null }));
  if (!res.ok || json?.success === false) {
    throw new Error(json?.message || `Request failed (${res.status})`);
  }

  return json;
}

