export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    'X-Requested-With': 'fetch',
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : null) || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, data);
  }
  return data as T;
}

const VISITOR_KEY = 'ekta_visitor_id';
const SESSION_KEY = 'ekta_visit_session';

export function getVisitorId(): string {
  try {
    let v = localStorage.getItem(VISITOR_KEY);
    if (!v) {
      v = `v_${crypto.randomUUID()}`;
      localStorage.setItem(VISITOR_KEY, v);
    }
    return v;
  } catch {
    return 'v_anon';
  }
}

function getSessionId(): string {
  try {
    let s = sessionStorage.getItem(SESSION_KEY);
    if (!s) {
      s = `s_${crypto.randomUUID()}`;
      sessionStorage.setItem(SESSION_KEY, s);
    }
    return s;
  } catch {
    return 's_anon';
  }
}

export function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

export function trackEvent(payload: {
  event_type:
    | 'page_view'
    | 'product_view'
    | 'search'
    | 'add_to_cart'
    | 'checkout_started'
    | 'order_completed'
    | 'recipe_view'
    | 'mood_selected';
  path?: string;
  entity_type?: string;
  entity_id?: string | number;
  entity_name?: string;
  search_query?: string;
}) {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;
  const params = new URLSearchParams(window.location.search);
  const body = JSON.stringify({
    visitor_id: getVisitorId(),
    session_id: getSessionId(),
    event_type: payload.event_type,
    path: payload.path ?? window.location.pathname,
    entity_type: payload.entity_type,
    entity_id: payload.entity_id !== undefined ? String(payload.entity_id) : undefined,
    entity_name: payload.entity_name,
    search_query: payload.search_query,
    referrer: document.referrer ? new URL(document.referrer, window.location.origin).hostname : '',
    utm_source: params.get('utm_source') || undefined,
    device_type: getDeviceType(),
  });
  try {
    fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // ignore
  }
}
