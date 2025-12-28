export interface RequestOptions extends RequestInit {
  token?: string | null;
  parseJson?: boolean;
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ?? "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const mergeHeaders = (...headersList: Array<HeadersInit | undefined>) => {
  const result = new Headers();
  headersList.forEach((headers) => {
    if (!headers) return;
    new Headers(headers).forEach((value, key) => {
      result.set(key, value);
    });
  });
  return result;
};

export const request = async <T>(
  path: string,
  { token, parseJson = true, ...options }: RequestOptions = {},
): Promise<T> => {
  const url = `${API_BASE_URL}${path}`;
  const defaultHeaders: HeadersInit | undefined =
    options.body && !(options.body instanceof FormData)
      ? { "Content-Type": "application/json" }
      : undefined;

  const headers = mergeHeaders(
    defaultHeaders,
    options.headers,
    token ? { Authorization: `Bearer ${token}` } : undefined,
  );

  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    let message = response.statusText || "Request failed";
    let details: unknown;
    try {
      if (response.headers.get("content-type")?.includes("application/json")) {
        const body = await response.json();
        if (body?.error) {
          message = body.error;
        }
        details = body;
      }
    } catch {
      // ignore JSON parsing errors
    }
    throw new ApiError(message, response.status, details);
  }

  if (!parseJson) {
    return (response as unknown) as T;
  }

  return (response.json() as Promise<T>);
};

export const requestBlob = async (
  path: string,
  options: RequestOptions = {},
): Promise<Blob> => {
  const response = await request<Response>(path, {
    ...options,
    parseJson: false,
  });
  return response.blob();
};

