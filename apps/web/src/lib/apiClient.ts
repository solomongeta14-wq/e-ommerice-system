import type {
  AdminInvitationDto,
  AdminSellerApplicationDto,
  AdminUserSummaryDto,
  ApiErrorResponse,
  ApiSuccessResponse,
  AuthSessionDto,
  AuthUserDto,
  HealthStatusPayload,
  InvitableStaffRole,
  LoginResultDto,
  MfaEnableResultDto,
  MfaSetupDto,
  RegisterResultDto,
  SellerApplicationSummaryDto,
  UserAccountStatus,
  VerificationChannel,
  VerificationPreviewDto,
} from '@ecommerce/shared';
import { webEnv } from '@/config/env';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string;
  public readonly details?: Array<{ field?: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code: string,
    requestId?: string,
    details?: Array<{ field?: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const NO_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/mfa/verify-login',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-contact',
  '/auth/resend-verification',
  '/auth/invitations/accept',
]);

let refreshPromise: Promise<boolean> | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

async function ensureCsrfToken(): Promise<string | null> {
  const existing = readCsrfCookie();
  if (existing) return existing;

  try {
    const res = await fetch(`${webEnv.apiBaseUrl}/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as ApiSuccessResponse<{ csrfToken: string }>;
    return payload.data?.csrfToken ?? readCsrfCookie();
  } catch {
    return null;
  }
}

async function tryRefreshSession(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const csrf = await ensureCsrfToken();
      const res = await fetch(`${webEnv.apiBaseUrl}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          ...(csrf ? { 'X-XSRF-TOKEN': csrf } : {}),
        },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit & { skipAuthRefresh?: boolean },
): Promise<ApiSuccessResponse<T>> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${webEnv.apiBaseUrl}${normalizedPath}`;
  const method = (init?.method ?? 'GET').toUpperCase();

  let csrfHeader: Record<string, string> = {};
  if (MUTATING_METHODS.has(method)) {
    const csrf = await ensureCsrfToken();
    if (csrf) {
      csrfHeader = { 'X-XSRF-TOKEN': csrf };
    }
  }

  const execute = () =>
    fetch(url, {
      credentials: 'include',
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...csrfHeader,
        ...init?.headers,
      },
    });

  let response = await execute();

  if (response.status === 401 && !init?.skipAuthRefresh && !NO_REFRESH_PATHS.has(normalizedPath)) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      const latestCsrf = readCsrfCookie();
      if (MUTATING_METHODS.has(method) && latestCsrf) {
        csrfHeader = { 'X-XSRF-TOKEN': latestCsrf };
      }
      response = await execute();
    }
  }

  const payload = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;

  if (!response.ok || !payload.success) {
    const errPayload = payload as ApiErrorResponse;
    throw new ApiClientError(
      errPayload.error?.message || `Request failed with status ${response.status}`,
      response.status,
      errPayload.error?.code || 'INTERNAL_SERVER_ERROR',
      errPayload.meta?.requestId,
      errPayload.error?.details,
    );
  }

  return payload;
}

export interface FoundationOverviewDto {
  settings: Array<{
    key: string;
    value: string;
    valueType: string;
    category: string;
    description: string;
  }>;
  roles: Array<{
    code: string;
    name: string;
    description: string;
  }>;
  modules: Array<{
    moduleNumber: string;
    slug: string;
    name: string;
    routePrefix: string;
    status: 'ACTIVE' | 'PLANNED';
    version: string;
  }>;
}

export function fetchHealthStatus() {
  return apiRequest<HealthStatusPayload>('/health');
}

export function fetchFoundationOverview() {
  return apiRequest<FoundationOverviewDto>('/foundation/overview');
}

export function fetchCsrfToken() {
  return apiRequest<{ csrfToken: string }>('/auth/csrf');
}

export function registerAccount(input: {
  fullName: string;
  email?: string;
  phone?: string;
  password: string;
}) {
  return apiRequest<RegisterResultDto>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function loginAccount(input: { identifier: string; password: string }) {
  return apiRequest<LoginResultDto>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function verifyMfaLogin(input: { mfaChallengeToken: string; code: string }) {
  return apiRequest<{ requiresMfa: false; user: AuthUserDto }>('/auth/mfa/verify-login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchCurrentUser() {
  return apiRequest<{ user: AuthUserDto }>('/auth/me');
}

export function logoutAccount() {
  return apiRequest<{ message: string }>('/auth/logout', { method: 'POST' });
}

export function logoutAllSessions() {
  return apiRequest<{ message: string }>('/auth/logout-all', { method: 'POST' });
}

export function verifyContact(input: { channel: VerificationChannel; token: string }) {
  return apiRequest<{ user: AuthUserDto; message: string }>('/auth/verify-contact', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function resendVerification(input: { channel: VerificationChannel; identifier: string }) {
  return apiRequest<{ message: string; verificationPreview?: VerificationPreviewDto }>(
    '/auth/resend-verification',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export function forgotPassword(input: { identifier: string }) {
  return apiRequest<{ message: string; resetTokenPreview?: string; expiresAt?: string }>(
    '/auth/forgot-password',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export function resetPassword(input: { token: string; newPassword: string }) {
  return apiRequest<{ message: string }>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function changePassword(input: { currentPassword: string; newPassword: string }) {
  return apiRequest<{ message: string }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listActiveSessions() {
  return apiRequest<{ sessions: AuthSessionDto[] }>('/auth/sessions');
}

export function revokeSession(sessionId: string) {
  return apiRequest<{ message: string }>(`/auth/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });
}

export function setupMfa() {
  return apiRequest<MfaSetupDto>('/auth/mfa/setup', { method: 'POST' });
}

export function enableMfa(code: string) {
  return apiRequest<MfaEnableResultDto>('/auth/mfa/enable', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function disableMfa(input: { currentPassword: string; code: string }) {
  return apiRequest<{ user: AuthUserDto }>('/auth/mfa/disable', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchMySellerApplication() {
  return apiRequest<{ application: SellerApplicationSummaryDto | null }>(
    '/auth/seller-application',
  );
}

export function submitSellerApplication(input: {
  businessName: string;
  contactPhone: string;
  businessEmail?: string;
  businessDescription: string;
  taxId?: string;
}) {
  return apiRequest<{ application: SellerApplicationSummaryDto }>('/auth/seller-application', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function acceptAdminInvitation(input: {
  token: string;
  fullName: string;
  phone?: string;
  password: string;
}) {
  return apiRequest<{ user: AuthUserDto }>('/auth/invitations/accept', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchAdminUsers(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: UserAccountStatus | '';
  role?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.search) qs.set('search', params.search);
  if (params?.status) qs.set('status', params.status);
  if (params?.role) qs.set('role', params.role);
  const query = qs.toString();
  return apiRequest<AdminUserSummaryDto[]>(`/admin/users${query ? `?${query}` : ''}`);
}

export function suspendAdminUser(userId: string, reason: string) {
  return apiRequest<{ user: AdminUserSummaryDto }>(
    `/admin/users/${encodeURIComponent(userId)}/suspend`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    },
  );
}

export function reactivateAdminUser(userId: string, note?: string) {
  return apiRequest<{ user: AdminUserSummaryDto }>(
    `/admin/users/${encodeURIComponent(userId)}/reactivate`,
    {
      method: 'POST',
      body: JSON.stringify(note ? { note } : {}),
    },
  );
}

export function revokeAdminUserSessions(userId: string) {
  return apiRequest<{ revokedCount: number }>(
    `/admin/users/${encodeURIComponent(userId)}/revoke-sessions`,
    { method: 'POST' },
  );
}

export function fetchAdminSellerApplications(params?: {
  page?: number;
  limit?: number;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | '';
}) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.status) qs.set('status', params.status);
  const query = qs.toString();
  return apiRequest<AdminSellerApplicationDto[]>(
    `/admin/seller-applications${query ? `?${query}` : ''}`,
  );
}

export function reviewAdminSellerApplication(
  applicationId: string,
  input: { decision: 'APPROVED' | 'REJECTED'; reviewNotes?: string },
) {
  return apiRequest<{ application: AdminSellerApplicationDto }>(
    `/admin/seller-applications/${encodeURIComponent(applicationId)}/review`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export function fetchAdminInvitations(params?: { page?: number; limit?: number }) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return apiRequest<AdminInvitationDto[]>(`/admin/invitations${query ? `?${query}` : ''}`);
}

export function createAdminInvitation(input: {
  email: string;
  roleCode: InvitableStaffRole;
  expiresInHours?: number;
}) {
  return apiRequest<{ invitation: AdminInvitationDto }>('/admin/invitations', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function revokeAdminInvitation(invitationId: string) {
  return apiRequest<{ invitation: AdminInvitationDto }>(
    `/admin/invitations/${encodeURIComponent(invitationId)}/revoke`,
    { method: 'POST' },
  );
}
