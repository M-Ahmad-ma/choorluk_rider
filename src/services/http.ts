import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/env';

export interface ApiErrorOptions {
  status: number;
  errors?: Record<string, string[]>;
  data?: unknown;
  retryAfter?: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string[]>;
  readonly data?: unknown;
  readonly retryAfter?: number;

  constructor(message: string, options: ApiErrorOptions) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.errors = options.errors;
    this.data = options.data;
    this.retryAfter = options.retryAfter;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: Record<string, unknown>;
  auth?: boolean;
  timeoutMs?: number;
}

let tokenProvider: () => string | null = () => null;
let unauthorizedHandler: () => void = () => {};

export const configureHttp = (options: {
  getToken: () => string | null;
  onUnauthorized: () => void;
}): void => {
  tokenProvider = options.getToken;
  unauthorizedHandler = options.onUnauthorized;
};

const parseBody = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? REQUEST_TIMEOUT_MS,
  );

  const token = tokenProvider();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.auth !== false && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const payload = await parseBody(response);

    if (!response.ok) {
      if (response.status === 401 && options.auth !== false) {
        unauthorizedHandler();
      }

      const message =
        typeof payload === 'object' &&
        payload !== null &&
        typeof (payload as { message?: unknown }).message === 'string'
          ? (payload as { message: string }).message
          : `Request failed (${response.status}).`;

      const errors =
        typeof payload === 'object' && payload !== null
          ? (payload as { errors?: Record<string, string[]> }).errors
          : undefined;

      const data =
        typeof payload === 'object' && payload !== null
          ? (payload as { data?: unknown }).data
          : undefined;

      const retryAfterHeader = response.headers.get('Retry-After');
      const retryAfter = retryAfterHeader
        ? Number(retryAfterHeader)
        : undefined;

      throw new ApiError(message, {
        status: response.status,
        errors,
        data,
        retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
      });
    }

    if (
      typeof payload === 'object' &&
      payload !== null &&
      'data' in payload
    ) {
      return (payload as { data: T }).data;
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('The request timed out. Try again.', { status: 0 });
    }
    throw new ApiError('Could not reach Choorluk. Check your connection.', {
      status: 0,
    });
  } finally {
    clearTimeout(timeout);
  }
}
