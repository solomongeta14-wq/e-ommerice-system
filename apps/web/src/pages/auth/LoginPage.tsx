import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, ShieldAlert } from 'lucide-react';
import { loginSchema, mfaLoginVerifySchema } from '@ecommerce/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { getDefaultPortalPath, useAuth } from '@/contexts/AuthContext';
import { ApiClientError, loginAccount, verifyMfaLogin } from '@/lib/apiClient';

interface LocationState {
  from?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuthenticatedUser } = useAuth();
  const state = (location.state as LocationState | null) ?? null;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCredentialsSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter valid credentials.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginAccount(parsed.data);
      if (res.data.requiresMfa) {
        setMfaChallengeToken(res.data.mfaChallengeToken);
        setMfaCode('');
        return;
      }

      setAuthenticatedUser(res.data.user);
      const target =
        state?.from && !state.from.startsWith('/auth')
          ? state.from
          : getDefaultPortalPath(res.data.user);
      navigate(target, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to sign in. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleMfaSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!mfaChallengeToken) return;
    setError(null);

    const parsed = mfaLoginVerifySchema.safeParse({
      mfaChallengeToken,
      code: mfaCode,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid authenticator or backup code.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyMfaLogin(parsed.data);
      setAuthenticatedUser(res.data.user);
      const target =
        state?.from && !state.from.startsWith('/auth')
          ? state.from
          : getDefaultPortalPath(res.data.user);
      navigate(target, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'MFA verification failed. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card
        title={mfaChallengeToken ? 'Two-Factor Verification' : 'Sign in to EthioMarket'}
        description={
          mfaChallengeToken
            ? 'Enter the 6-digit code from your authenticator app or an unused backup recovery code.'
            : 'Use your registered email address or Ethiopian phone number.'
        }
      >
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {!mfaChallengeToken ? (
          <form className="space-y-4" onSubmit={(e) => void handleCredentialsSubmit(e)}>
            <Input
              label="Email or Phone Number"
              name="identifier"
              autoComplete="username"
              placeholder="abebe@example.com or 0911223344"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/auth/verify-contact"
                className="font-medium text-slate-600 hover:text-brand-600"
              >
                Verify contact
              </Link>
              <Link
                to="/auth/forgot-password"
                className="font-medium text-brand-600 hover:text-brand-700"
              >
                Forgot password?
              </Link>
            </div>
            <Button type="submit" className="w-full" isLoading={submitting}>
              <Lock className="h-4 w-4" aria-hidden="true" />
              Sign In
            </Button>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={(e) => void handleMfaSubmit(e)}>
            <Input
              label="Authenticator or Backup Code"
              name="code"
              autoComplete="one-time-code"
              placeholder="123456 or ABCD-1234"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              required
            />
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setMfaChallengeToken(null);
                  setError(null);
                }}
              >
                Back
              </Button>
              <Button type="submit" className="flex-1" isLoading={submitting}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Verify &amp; Sign In
              </Button>
            </div>
          </form>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
          New to the marketplace?{' '}
          <Link to="/auth/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Create customer account
          </Link>
        </div>
      </Card>
    </div>
  );
}
