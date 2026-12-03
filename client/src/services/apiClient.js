import { API_BASE_URL } from './apiConfig';

const CSRF_COOKIE_NAME = 'fc_csrf_token';
let cachedCsrfToken = '';

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

export function setCsrfToken(token) {
  if (token) {
    cachedCsrfToken = token;
  }
}

async function ensureCsrfToken() {
  const fromCookie = readCookie(CSRF_COOKIE_NAME);
  if (fromCookie) {
    cachedCsrfToken = fromCookie;
    return fromCookie;
  }
  if (cachedCsrfToken) {
    return cachedCsrfToken;
  }

  const response = await fetch(`${API_BASE_URL}/auth/csrf-token`, {
    method: 'GET',
    credentials: 'include',
  });
  const payload = await response.json().catch(() => ({}));
  const token = payload?.data?.csrfToken || readCookie(CSRF_COOKIE_NAME) || '';
  cachedCsrfToken = token;
  return token;
}

export class ApiError extends Error {
  constructor(message, status = 500, data = null) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest(
  path,
  { method = 'GET', body = undefined, headers = {}, skipAuthInvalidEvent = false } = {}
) {
  const upperMethod = method.toUpperCase();
  const isStateChanging = !['GET', 'HEAD', 'OPTIONS'].includes(upperMethod);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const requestHeaders = { ...headers };
  if (!isFormData && body !== undefined && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (isStateChanging) {
    const csrfToken = await ensureCsrfToken();
    if (csrfToken) {
      requestHeaders['X-CSRF-Token'] = csrfToken;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: upperMethod,
    credentials: 'include',
    headers: requestHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({
    success: false,
    message: 'Unexpected server response.',
  }));

  if (payload?.data?.csrfToken) {
    setCsrfToken(payload.data.csrfToken);
  }

  if (!response.ok || payload?.success === false) {
    const message = payload?.message || `Request failed (${response.status}).`;

    if (
      !skipAuthInvalidEvent &&
      (response.status === 401 ||
        (response.status === 403 && message.toLowerCase().includes('blocked')))
    ) {
      window.dispatchEvent(
        new CustomEvent('fc:auth-invalid', {
          detail: { status: response.status, message },
        })
      );
    }

    throw new ApiError(message, response.status, payload);
  }

  return payload.data;
}
