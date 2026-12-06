import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthUserDto, UserRole } from '@ecommerce/shared';
import { ApiClientError, fetchCurrentUser, logoutAccount } from '@/lib/apiClient';

export interface AuthContextValue {
  user: AuthUserDto | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refreshUser: () => Promise<AuthUserDto | null>;
  setAuthenticatedUser: (user: AuthUserDto | null) => void;
  signOut: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
  hasPermission: (...permissions: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getDefaultPortalPath(user: AuthUserDto | null): string {
  if (!user) return '/';
  const roles = user.roles;
  if (roles.includes('SUPER_ADMIN') || roles.includes('ADMIN') || roles.includes('SUPPORT_AGENT')) {
    return '/admin';
  }
  if (roles.includes('SELLER')) return '/seller';
  if (roles.includes('DELIVERY_STAFF')) return '/delivery';
  return '/customer';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<AuthUserDto | null> => {
    try {
      const res = await fetchCurrentUser();
      setUser(res.data.user);
      return res.data.user;
    } catch (err) {
      if (err instanceof ApiClientError && (err.status === 401 || err.status === 403)) {
        setUser(null);
        return null;
      }
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const setAuthenticatedUser = useCallback((nextUser: AuthUserDto | null) => {
    setUser(nextUser);
    setIsLoading(false);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logoutAccount();
    } catch {
      // Clear local session state even if server session already expired or was revoked.
    } finally {
      setUser(null);
    }
  }, []);

  const hasRole = useCallback(
    (...roles: UserRole[]) => {
      if (!user) return false;
      return roles.some((role) => user.roles.includes(role));
    },
    [user],
  );

  const hasPermission = useCallback(
    (...permissions: string[]) => {
      if (!user) return false;
      return permissions.every((perm) => user.permissions.includes(perm));
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      refreshUser,
      setAuthenticatedUser,
      signOut,
      hasRole,
      hasPermission,
    }),
    [user, isLoading, refreshUser, setAuthenticatedUser, signOut, hasRole, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
