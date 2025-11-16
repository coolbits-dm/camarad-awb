const BASE_URL =
  import.meta.env.VITE_BILLING_BASE_URL ?? 'http://localhost:3001';

type RequestOptions = {
  token?: string | null;
  body?: unknown;
};

async function apiRequest(
  method: string,
  path: string,
  options: RequestOptions = {}
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      message = body?.message || body?.error || message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export const apiClient = {
  get: (path: string, options?: RequestOptions) =>
    apiRequest('GET', path, options),
  post: (path: string, options?: RequestOptions) =>
    apiRequest('POST', path, options)
};
