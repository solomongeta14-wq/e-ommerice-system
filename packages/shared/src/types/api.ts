import type { ErrorCode } from '../constants/errors.js';

export type EnvironmentMode = 'development' | 'test' | 'production';

export interface ResponseMeta {
  requestId: string;
  timestamp: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: ResponseMeta & {
    pagination?: PaginationMeta;
  };
}

export interface FieldErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: FieldErrorDetail[];
  };
  meta: ResponseMeta;
}

export interface HealthStatusPayload {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: EnvironmentMode;
  uptimeSeconds: number;
  database: {
    status: 'up' | 'down';
    latencyMs: number | null;
  };
}

export interface ModuleRoadmapSummary {
  moduleNumber: string;
  name: string;
  routePrefix: string;
  status: 'active' | 'planned';
}
