/**
 * Thin Frontend API Client Helper
 * Strictly fetches pre-calculated DTOs from /api/v1/*
 * Performs zero financial arithmetic or permission decisions in the browser.
 */

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export class ApiClientError extends Error {
  code: string;
  details?: any;
  status: number;

  constructor(message: string, code = "API_ERROR", status = 400, details?: any) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
    cache: "no-store",
  });

  let json: ApiResponse<T>;
  try {
    json = await response.json();
  } catch {
    throw new ApiClientError(
      `Network response error: ${response.status} ${response.statusText}`,
      "NETWORK_ERROR",
      response.status
    );
  }

  if (!json.success || !response.ok) {
    const errorMsg = json.error?.message || "An unexpected error occurred.";
    const errorCode = json.error?.code || `HTTP_${response.status}`;
    throw new ApiClientError(errorMsg, errorCode, response.status, json.error?.details);
  }

  return json.data as T;
}

export const api = {
  get: <T>(url: string) => request<T>(url, { method: "GET" }),
  post: <T>(url: string, body?: any) =>
    request<T>(url, {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  patch: <T>(url: string, body?: any) =>
    request<T>(url, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  delete: <T>(url: string) => request<T>(url, { method: "DELETE" }),
};
