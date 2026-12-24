import type {
  AdminApplicationsResponse,
  AdminAuthStatus,
  AdminStats,
  AdminUser,
  ApplicationRecord,
  ApplicationStatus,
  CreateApplicationPayload,
  StatusLookupResult,
} from '../types.ts';

// Session token lives strictly in JS memory — never in localStorage or sessionStorage
let inMemoryToken: string | null = null;

export function setSessionToken(token: string | null): void {
  inMemoryToken = token;
}

export function getSessionToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[] | undefined>;

  constructor(
    message: string,
    status: number,
    fieldErrors?: Record<string, string[] | undefined>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken && url.startsWith('/api/admin')) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const isJson = (response.headers.get('content-type') || '').includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const errorMessage =
      (payload && typeof payload.error === 'string' && payload.error) ||
      `Falha na comunicação (${response.status}).`;
    throw new ApiError(errorMessage, response.status, payload?.fieldErrors);
  }

  return payload as T;
}

export async function submitApplication(
  data: CreateApplicationPayload,
): Promise<ApplicationRecord> {
  const res = await requestJson<{ application: ApplicationRecord }>('/api/applications', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.application;
}

export async function lookupApplicationStatus(protocol: string): Promise<StatusLookupResult> {
  return requestJson<StatusLookupResult>(
    `/api/applications/status/${encodeURIComponent(protocol.trim().toUpperCase())}`,
  );
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  return requestJson<AdminAuthStatus>('/api/admin/auth/status');
}

export async function setupInitialAdmin(payload: {
  username: string;
  displayName: string;
  password: string;
}): Promise<{ token: string; expiresAt: string; admin: AdminUser }> {
  const res = await requestJson<{ token: string; expiresAt: string; admin: AdminUser }>(
    '/api/admin/auth/setup',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  setSessionToken(res.token);
  return res;
}

export async function loginAdmin(payload: {
  username: string;
  password: string;
}): Promise<{ token: string; expiresAt: string; admin: AdminUser }> {
  const res = await requestJson<{ token: string; expiresAt: string; admin: AdminUser }>(
    '/api/admin/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  setSessionToken(res.token);
  return res;
}

export async function logoutAdmin(): Promise<void> {
  try {
    if (inMemoryToken) {
      await requestJson<{ ok: boolean }>('/api/admin/auth/logout', { method: 'POST' });
    }
  } finally {
    setSessionToken(null);
  }
}

export async function changeAdminPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await requestJson<{ ok: boolean }>('/api/admin/auth/password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminStats(): Promise<AdminStats> {
  return requestJson<AdminStats>('/api/admin/stats');
}

export async function fetchAdminApplications(params: {
  search?: string;
  status?: 'all' | ApplicationStatus;
  page?: number;
  limit?: number;
}): Promise<AdminApplicationsResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.status && params.status !== 'all') query.set('status', params.status);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  return requestJson<AdminApplicationsResponse>(`/api/admin/applications?${query.toString()}`);
}

export async function updateAdminApplication(
  id: number,
  payload: { status?: ApplicationStatus; adminNotes?: string },
): Promise<ApplicationRecord> {
  const res = await requestJson<{ application: ApplicationRecord }>(
    `/api/admin/applications/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return res.application;
}

export async function deleteAdminApplication(id: number): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/admin/applications/${id}`, {
    method: 'DELETE',
  });
}

export async function downloadAdminCsv(status: 'all' | ApplicationStatus): Promise<void> {
  const query = status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  const headers = new Headers();
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  const response = await fetch(`/api/admin/applications/export/csv${query}`, {
    headers,
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new ApiError('Não foi possível exportar os registos em CSV.', response.status);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `vanderbilt-candidaturas-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
