import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  changePasswordSchema,
  mfaCodeSchema,
  mfaDisableSchema,
  type AuthSessionDto,
  type MfaSetupDto,
} from '@ecommerce/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiClientError,
  changePassword,
  disableMfa,
  enableMfa,
  listActiveSessions,
  logoutAllSessions,
  revokeSession,
  setupMfa,
} from '@/lib/apiClient';

export function AccountSecurityPanel() {
  const { user, refreshUser, setAuthenticatedUser } = useAuth();

  const [sessions, setSessions] = useState<AuthSessionDto[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  const [mfaSetup, setMfaSetup] = useState<MfaSetupDto | null>(null);
  const [mfaEnableCode, setMfaEnableCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);
  const [mfaMessage, setMfaMessage] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const res = await listActiveSessions();
      setSessions(res.data.sessions);
    } catch (err) {
      setSessionsError(
        err instanceof ApiClientError ? err.message : 'Unable to load active sessions.',
      );
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handlePasswordChange = async (event: FormEvent) => {
    event.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
    if (!parsed.success) {
      setPwError(parsed.error.issues[0]?.message ?? 'Invalid password fields.');
      return;
    }

    setPwSubmitting(true);
    try {
      const res = await changePassword(parsed.data);
      setPwSuccess(res.data.message);
      setCurrentPassword('');
      setNewPassword('');
      await loadSessions();
    } catch (err) {
      setPwError(err instanceof ApiClientError ? err.message : 'Failed to update password.');
    } finally {
      setPwSubmitting(false);
    }
  };

  const handleStartMfaSetup = async () => {
    setMfaError(null);
    setMfaMessage(null);
    setBackupCodes(null);
    setMfaBusy(true);
    try {
      const res = await setupMfa();
      setMfaSetup(res.data);
    } catch (err) {
      setMfaError(err instanceof ApiClientError ? err.message : 'Failed to initialize MFA setup.');
    } finally {
      setMfaBusy(false);
    }
  };

  const handleEnableMfa = async (event: FormEvent) => {
    event.preventDefault();
    setMfaError(null);
    const parsed = mfaCodeSchema.safeParse({ code: mfaEnableCode });
    if (!parsed.success) {
      setMfaError(parsed.error.issues[0]?.message ?? 'Enter a valid 6-digit code.');
      return;
    }

    setMfaBusy(true);
    try {
      const res = await enableMfa(parsed.data.code);
      setBackupCodes(res.data.backupCodes);
      setMfaSetup(null);
      setMfaEnableCode('');
      setMfaMessage('Two-factor authentication is now enabled. Save your backup codes securely.');
      await refreshUser();
    } catch (err) {
      setMfaError(err instanceof ApiClientError ? err.message : 'Failed to enable MFA.');
    } finally {
      setMfaBusy(false);
    }
  };

  const handleDisableMfa = async (event: FormEvent) => {
    event.preventDefault();
    setMfaError(null);
    setMfaMessage(null);

    const parsed = mfaDisableSchema.safeParse({
      currentPassword: disablePassword,
      code: disableCode,
    });
    if (!parsed.success) {
      setMfaError(parsed.error.issues[0]?.message ?? 'Enter current password and code.');
      return;
    }

    setMfaBusy(true);
    try {
      const res = await disableMfa(parsed.data);
      setAuthenticatedUser(res.data.user);
      setDisablePassword('');
      setDisableCode('');
      setBackupCodes(null);
      setMfaMessage('Two-factor authentication has been disabled.');
    } catch (err) {
      setMfaError(err instanceof ApiClientError ? err.message : 'Failed to disable MFA.');
    } finally {
      setMfaBusy(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await revokeSession(sessionId);
      await loadSessions();
    } catch (err) {
      setSessionsError(err instanceof ApiClientError ? err.message : 'Failed to revoke session.');
    }
  };

  const handleLogoutAll = async () => {
    try {
      await logoutAllSessions();
      setAuthenticatedUser(null);
    } catch (err) {
      setSessionsError(
        err instanceof ApiClientError ? err.message : 'Failed to revoke all sessions.',
      );
    }
  };

  const sessionColumns: TableColumn<AuthSessionDto>[] = [
    {
      key: 'device',
      header: 'Device / Client',
      render: (row) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Laptop className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span className="max-w-xs truncate font-medium text-slate-900">
              {row.userAgent || 'Browser / API Client'}
            </span>
            {row.isCurrent && <Badge tone="success">Current</Badge>}
          </div>
          <p className="text-xs text-slate-500">IP: {row.ipAddress ?? 'Unknown'}</p>
        </div>
      ),
    },
    {
      key: 'lastActiveAt',
      header: 'Last Active',
      render: (row) => (
        <span className="text-xs text-slate-600">
          {new Date(row.lastActiveAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'expiresAt',
      header: 'Expires',
      render: (row) => (
        <span className="text-xs text-slate-600">
          {new Date(row.expiresAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          disabled={row.isCurrent}
          onClick={() => void handleRevokeSession(row.id)}
        >
          Revoke
        </Button>
      ),
    },
  ];

  if (!user) return null;

  return (
    <div className="space-y-6">
      <Card
        title="Account & Contact Verification"
        description="Verified contact information is required for password updates and seller applications."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Email
              </span>
              <Badge tone={user.emailVerifiedAt ? 'success' : 'warning'}>
                {user.emailVerifiedAt ? 'Verified' : user.email ? 'Unverified' : 'Not Set'}
              </Badge>
            </div>
            <p className="mt-1 text-sm font-medium text-slate-900">{user.email ?? '—'}</p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Phone
              </span>
              <Badge tone={user.phoneVerifiedAt ? 'success' : 'warning'}>
                {user.phoneVerifiedAt ? 'Verified' : user.phone ? 'Unverified' : 'Not Set'}
              </Badge>
            </div>
            <p className="mt-1 text-sm font-medium text-slate-900">{user.phone ?? '—'}</p>
          </div>
        </div>
        {!user.emailVerifiedAt && !user.phoneVerifiedAt && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>Verify your email or phone number to unlock sensitive account actions.</span>
            <Link
              to="/auth/verify-contact"
              className="font-semibold text-amber-900 underline hover:text-amber-700"
            >
              Verify Contact &rarr;
            </Link>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Change Password"
          description="Updating your password automatically revokes all other active sessions."
        >
          {pwError && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{pwError}</span>
            </div>
          )}
          {pwSuccess && (
            <div className="mb-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>{pwSuccess}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={(e) => void handlePasswordChange(e)}>
            <Input
              label="Current Password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <Input
              label="New Password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              helperText="8+ chars with upper, lower, digit, and special character."
              required
            />
            <Button type="submit" isLoading={pwSubmitting}>
              <Lock className="h-4 w-4" aria-hidden="true" />
              Update Password
            </Button>
          </form>
        </Card>

        <Card
          title="Two-Factor Authentication (TOTP MFA)"
          description="Protect your account with an authenticator app and one-time backup codes."
          action={
            <Badge tone={user.mfaEnabled ? 'success' : user.mfaRequired ? 'danger' : 'neutral'}>
              {user.mfaEnabled ? 'Enabled' : user.mfaRequired ? 'Required by Policy' : 'Disabled'}
            </Badge>
          }
        >
          {mfaError && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{mfaError}</span>
            </div>
          )}
          {mfaMessage && (
            <div className="mb-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>{mfaMessage}</span>
            </div>
          )}

          {backupCodes && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <p className="font-semibold">Save your one-time backup recovery codes:</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono">
                {backupCodes.map((code) => (
                  <span key={code} className="rounded bg-white px-2 py-1 text-center">
                    {code}
                  </span>
                ))}
              </div>
            </div>
          )}

          {!user.mfaEnabled ? (
            !mfaSetup ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">
                  Add a TOTP authenticator app (Google Authenticator, Authy, 1Password) for stronger
                  sign-in protection.
                </p>
                <Button onClick={() => void handleStartMfaSetup()} isLoading={mfaBusy}>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Setup Authenticator MFA
                </Button>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={(e) => void handleEnableMfa(e)}>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="font-semibold text-slate-800">Manual Secret Key</p>
                  <p className="mt-1 break-all font-mono text-slate-900">{mfaSetup.secret}</p>
                  <p className="mt-2 font-semibold text-slate-800">otpauth URI</p>
                  <p className="mt-1 break-all font-mono text-slate-600">{mfaSetup.otpauthUrl}</p>
                </div>
                <Input
                  label="6-Digit Authenticator Code"
                  placeholder="123456"
                  value={mfaEnableCode}
                  onChange={(e) => setMfaEnableCode(e.target.value)}
                  required
                />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setMfaSetup(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={mfaBusy}>
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    Verify &amp; Enable MFA
                  </Button>
                </div>
              </form>
            )
          ) : user.mfaRequired ? (
            <p className="text-sm text-slate-600">
              MFA is active and enforced by platform security policy for your administrator role.
            </p>
          ) : (
            <form className="space-y-3" onSubmit={(e) => void handleDisableMfa(e)}>
              <Input
                label="Current Password"
                type="password"
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                required
              />
              <Input
                label="Authenticator Code"
                placeholder="6-digit code"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
                required
              />
              <Button type="submit" variant="danger" isLoading={mfaBusy}>
                Disable MFA
              </Button>
            </form>
          )}
        </Card>
      </div>

      <Card
        title="Active Sessions"
        description="Inspect signed-in devices and revoke unfamiliar sessions immediately."
        action={
          <Button variant="outline" size="sm" onClick={() => void handleLogoutAll()}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out All Devices
          </Button>
        }
      >
        <DataTable
          columns={sessionColumns}
          rows={sessions}
          rowKey={(row) => row.id}
          isLoading={sessionsLoading}
          error={sessionsError}
          onRetry={() => void loadSessions()}
          caption="Active user sessions"
          emptyTitle="No active sessions"
          emptyDescription="Sign in again to establish a new session."
        />
      </Card>
    </div>
  );
}
