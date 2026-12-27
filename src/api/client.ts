import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { env } from '@/config/env';
import { logger } from '@/shared/utils';
import { GEO_POSITION_HEADER, encodeGeoPosition, type GeoPosition } from './geo';
import type { ApiError } from './types';

// ─── Wiring to auth state, without api/ importing state/ directly ──────────
// (the folder-structure skill's import direction: state → api, never the other
// way — so the access token and the refresh/logout actions are injected here by
// authStore at startup, exactly like the reference app's `setTokenAccessor`.)

/**
 * What a token refresh came to. Only `rejected` — the API refused the refresh
 * token (signed out elsewhere, deactivated, spent twice) — ends the session.
 * `unavailable` — no signal, a timeout, a 5xx, the phone back from the camera
 * with its sockets dead — leaves the stored session exactly as it was: the
 * request fails like any offline one and the next request renews instead.
 * Treating the second like the first signed people out mid-task.
 */
export type RefreshOutcome = 'refreshed' | 'rejected' | 'unavailable';

let getAccessToken: () => string | null = () => null;
let refreshTokens: () => Promise<RefreshOutcome> = async () => 'rejected';
let onSessionExpired: () => void = () => {};
let onAccountDeactivated: () => void = () => {};

export function setTokenAccessor(fn: () => string | null): void {
  getAccessToken = fn;
}
export function setRefreshHandler(fn: () => Promise<RefreshOutcome>): void {
  refreshTokens = fn;
}
export function setSessionExpiredHandler(fn: () => void): void {
  onSessionExpired = fn;
}

export function setAccountDeactivatedHandler(fn: () => void): void {
  onAccountDeactivated = fn;
}

/** The server's code (403) for an account an administrator has deactivated. */
export const ACCOUNT_INACTIVE = 'account_inactive';

const saysAccountInactive = (body: { details?: unknown } | null | undefined) =>
  (body?.details as { code?: string } | null | undefined)?.code === ACCOUNT_INACTIVE;

export function isAccountInactiveError(error: unknown): boolean {
  return isApiError(error) && saysAccountInactive(error);
}

/**
 * Ends the session a refused request was made with. Only that one: an answer
 * that arrives late, after somebody else has signed in on this phone, must not
 * sign THEM out.
 */
function reportDeactivated(sentAuthorization: unknown): void {
  const token = getAccessToken();
  if (token && sentAuthorization === `Bearer ${token}`) onAccountDeactivated();
}

export function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null && 'status' in value && 'message' in value;
}

const axiosInstance = axios.create({ baseURL: env.apiBaseUrl, timeout: 20_000 });

axiosInstance.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<{ error?: string; code?: string; details?: unknown }>;
    if (!err.response) {
      return { status: null, message: 'No internet connection. Please check your network and try again.' };
    }
    return {
      status: err.response.status,
      message: err.response.data?.error ?? 'Something went wrong. Please try again.',
      code: err.response.data?.code,
      details: err.response.data?.details,
    };
  }
  logger.error('unexpected API client error', error);
  return { status: null, message: 'Something went wrong. Please try again.' };
}

// Endpoints where a 401 means "this request was rejected" (bad credentials, a
// dead/reused refresh token), never "an authenticated session's access token
// expired mid-use" — attempting a silent refresh here would be pointless, and
// forcing a sign-out would wipe a refresh token that was never implicated.
const AUTH_ENDPOINTS = ['/auth/login', '/auth/refresh'];

// A 401 is retried exactly once, after a successful refresh — never in a loop.
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;
    if (error.response?.status === 403 && saysAccountInactive(error.response.data as { details?: unknown } | undefined)) {
      reportDeactivated(error.config?.headers?.Authorization);
      return Promise.reject(error);
    }
    const isAuthEndpoint = !!original?.url && AUTH_ENDPOINTS.some((path) => original.url!.includes(path));
    if (error.response?.status === 401 && original && !original._retried && !isAuthEndpoint) {
      original._retried = true;
      const outcome = await refreshTokens();
      if (outcome === 'refreshed') return axiosInstance.request(original);
      if (outcome === 'rejected') onSessionExpired();
    }
    return Promise.reject(error);
  },
);

export interface MutationOptions {
  /**
   * Resend the SAME key on every retry of one logical operation (a UUID minted
   * once when the user taps Save) — never a new one, or the server's replay
   * protection cannot tell a retry from a second sale.
   */
  idempotencyKey?: string;
  /** Attached as `X-Geo-Position` for geofenced mutations (sale/order/return create). */
  geoPosition?: GeoPosition | null;
  /** Cancels the request (a photo upload the user retook or removed mid-flight). Honoured by `post` only. */
  signal?: AbortSignal;
  /** Upload progress as a 0–1 fraction, when the platform reports one. Honoured by `post` only. */
  onUploadProgress?: (fraction: number) => void;
  /** Lifts the 20 s default (ms) for a request the server legitimately takes longer over — the AI reading receipts. Honoured by `post` only. */
  timeout?: number;
}

function mutationHeaders(options?: MutationOptions): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options?.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
  if (options?.geoPosition) headers[GEO_POSITION_HEADER] = encodeGeoPosition(options.geoPosition);
  return headers;
}

/** A client-generated key matching the server's `^[A-Za-z0-9._:-]{8,200}$` pattern. */
export function generateIdempotencyKey(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${random}`;
}

/** Same fallback wording `toApiError` uses, for a file download's non-JSON failure. */
const GENERIC_ERROR = 'Something went wrong. Please try again.';

/**
 * `GET url` straight into a file at `path` — a server-built Excel / PDF / CSV.
 * Axios can't hand a binary body to the file system, so this goes through
 * react-native-blob-util with the same bearer token and the same
 * refresh-once-on-401 rule as the interceptors above.
 */
async function downloadToFile(url: string, path: string, timeout: number): Promise<string> {
  let token: string | null = null;
  const fetchOnce = () => {
    token = getAccessToken();
    return ReactNativeBlobUtil.config({ path, timeout }).fetch('GET', url, token ? { Authorization: `Bearer ${token}` } : {});
  };
  let response;
  try {
    response = await fetchOnce();
    if (response.info().status === 401) {
      const outcome = await refreshTokens();
      if (outcome === 'refreshed') response = await fetchOnce();
      else if (outcome === 'rejected') onSessionExpired();
    }
  } catch (error) {
    logger.error('file download failed', error);
    throw { status: null, message: 'No internet connection. Please check your network and try again.' } satisfies ApiError;
  }
  const status = response.info().status;
  if (status >= 400) {
    // The error body landed in the file — the server's `{ error, code }` JSON.
    let body: { error?: string; code?: string; details?: unknown } = {};
    try {
      body = JSON.parse(await ReactNativeBlobUtil.fs.readFile(path, 'utf8'));
    } catch {
      // not JSON — keep the generic message
    }
    await ReactNativeBlobUtil.fs.unlink(path).catch(() => undefined);
    if (status === 403 && saysAccountInactive(body)) reportDeactivated(`Bearer ${token}`);
    throw { status, message: body.error ?? GENERIC_ERROR, code: body.code, details: body.details } satisfies ApiError;
  }
  return path;
}

export const apiClient = {
  /** `config.timeout` (ms) lifts the 20 s default for a request the server legitimately takes longer over — a file export. */
  async get<T>(url: string, params?: Record<string, unknown>, config?: { timeout?: number }): Promise<T> {
    try {
      const response = await axiosInstance.get<T>(url, { params, ...(config?.timeout ? { timeout: config.timeout } : {}) });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },
  /**
   * Saves the response body as `fileName` in the app's cache and returns its
   * local path — for the web's Excel / PDF downloads. Default timeout 120 s,
   * the time a big server-built export can take.
   */
  async download(url: string, params: Record<string, unknown> | undefined, fileName: string, config?: { timeout?: number }): Promise<string> {
    const fullUrl = axiosInstance.getUri({ url, params });
    const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName.replace(/[\\/:*?"<>|]/g, '-')}`;
    return downloadToFile(fullUrl, path, config?.timeout ?? 120_000);
  },
  async post<T>(url: string, body?: unknown, options?: MutationOptions): Promise<T> {
    try {
      const onUploadProgress = options?.onUploadProgress;
      const response = await axiosInstance.post<T>(url, body, {
        headers: mutationHeaders(options),
        signal: options?.signal,
        ...(options?.timeout ? { timeout: options.timeout } : {}),
        onUploadProgress: onUploadProgress
          ? (event) => {
              if (event.total) onUploadProgress(Math.min(1, event.loaded / event.total));
            }
          : undefined,
      });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },
  async put<T>(url: string, body?: unknown, options?: MutationOptions): Promise<T> {
    try {
      const response = await axiosInstance.put<T>(url, body, { headers: mutationHeaders(options) });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },
  async delete<T>(url: string, options?: MutationOptions): Promise<T> {
    try {
      const response = await axiosInstance.delete<T>(url, { headers: mutationHeaders(options) });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },
  async patch<T>(url: string, body?: unknown, options?: MutationOptions): Promise<T> {
    try {
      const response = await axiosInstance.patch<T>(url, body, { headers: mutationHeaders(options) });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },
  /** For the rare DELETE that carries a reason in its body (e.g. `DELETE /finance/ledger/:id`) — `delete` above stays body-less for its existing offline-queue callers. */
  async deleteWithBody<T>(url: string, body: unknown, options?: MutationOptions): Promise<T> {
    try {
      const response = await axiosInstance.delete<T>(url, { data: body, headers: mutationHeaders(options) });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },
};
