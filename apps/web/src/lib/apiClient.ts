import type { ApiErrorResponse, ApiSuccessResponse, HealthStatusPayload } from '@ecommerce/shared';
import { webEnv } from '@/config/env';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string;

  constructor(message: string, status: number, code: string, requestId?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiSuccessResponse<T>> {
  const url = `${webEnv.apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
    ...init,
  });

  const payload = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;

  if (!response.ok || !payload.success) {
    const errPayload = payload as ApiErrorResponse;
    throw new ApiClientError(
      errPayload.error?.message || `Request failed with status ${response.status}`,
      response.status,
      errPayload.error?.code || 'INTERNAL_SERVER_ERROR',
      errPayload.meta?.requestId,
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
