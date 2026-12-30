const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * Base fetch wrapper with credentials, CSRF, and error handling.
 */
async function request<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {} } = options;

  /* Read CSRF token from cookie for mutation requests */
  let csrfToken: string | undefined;
  if (typeof document !== 'undefined' && method !== 'GET') {
    const match = document.cookie.match(/csrf-token=([^;]+)/);
    csrfToken = match?.[1];
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message ?? `Request failed with status ${res.status}`);
  }

  return data.data as T;
}

interface HealthResponse {
  status: string;
  uptime: number;
  timestamp: string;
  services: {
    database: string;
    redis: string;
  };
}

/** Type-safe API client methods */
export const apiClient = {
  getHealth: () => request<HealthResponse>('/health'),
};
