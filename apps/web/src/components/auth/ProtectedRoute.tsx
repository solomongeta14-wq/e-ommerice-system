import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import type { UserRole } from '@ecommerce/shared';
import { Card } from '@/components/ui/Card';
import { LoadingState } from '@/components/ui/States';
import { getDefaultPortalPath, useAuth } from '@/contexts/AuthContext';

export interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  requiredPermissions?: string[];
  children: ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  requiredPermissions,
  children,
}: ProtectedRouteProps) {
  const location = useLocation();
  const { user, isLoading, hasRole, hasPermission } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LoadingState message="Verifying your authenticated session..." />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/auth/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  const roleAllowed = !allowedRoles || allowedRoles.length === 0 || hasRole(...allowedRoles);
  const permAllowed =
    !requiredPermissions ||
    requiredPermissions.length === 0 ||
    hasPermission(...requiredPermissions);

  if (!roleAllowed || !permAllowed) {
    const fallbackPortal = getDefaultPortalPath(user);
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Card>
          <div className="flex flex-col items-center space-y-4 py-4 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-slate-900">Access Denied (403)</h1>
              <p className="text-sm text-slate-600">
                Your current role ({user.roles.join(', ')}) does not have permission to open{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                  {location.pathname}
                </code>
                .
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to={fallbackPortal}
                className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Go to My Workspace
              </Link>
              <Link
                to="/"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Return to Storefront
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
