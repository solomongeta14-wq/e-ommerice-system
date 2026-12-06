import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailCheck, ShieldAlert } from 'lucide-react';
import type { VerificationChannel, VerificationPreviewDto } from '@ecommerce/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/contexts/AuthContext';
import { ApiClientError, resendVerification, verifyContact } from '@/lib/apiClient';

export function VerifyContactPage() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated, refreshUser } = useAuth();

  const initialChannel =
    searchParams.get('channel') === 'PHONE' ? ('PHONE' as const) : ('EMAIL' as const);
  const [channel, setChannel] = useState<VerificationChannel>(initialChannel);
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [resendIdentifier, setResendIdentifier] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<VerificationPreviewDto | null>(null);

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await verifyContact({ channel, token: token.trim() });
      setSuccessMsg(res.data.message);
      if (isAuthenticated) {
        await refreshUser();
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Verification failed. Check your code.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setResending(true);
    try {
      const res = await resendVerification({ channel, identifier: resendIdentifier.trim() });
      setSuccessMsg(res.data.message);
      setPreview(res.data.verificationPreview ?? null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not resend verification code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-2xl gap-6 py-6 md:grid-cols-2">
      <Card
        title="Verify Contact"
        description="Confirm your email token or 6-digit SMS code to unlock seller applications and password updates."
      >
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={(e) => void handleVerify(e)}>
          <Select
            label="Channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value as VerificationChannel)}
            options={[
              { value: 'EMAIL', label: 'Email Verification' },
              { value: 'PHONE', label: 'Phone Verification' },
            ]}
          />
          <Input
            label="Verification Token / Code"
            placeholder={channel === 'PHONE' ? '6-digit code' : 'Paste verification token'}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" isLoading={submitting}>
            <MailCheck className="h-4 w-4" aria-hidden="true" />
            Verify Now
          </Button>
        </form>
      </Card>

      <Card
        title="Resend Verification"
        description="Need a fresh verification code? Request a new single-use token."
      >
        <form className="space-y-4" onSubmit={(e) => void handleResend(e)}>
          <Input
            label="Registered Email or Phone"
            placeholder="abebe@example.com or 0911223344"
            value={resendIdentifier}
            onChange={(e) => setResendIdentifier(e.target.value)}
            required
          />
          <Button type="submit" variant="outline" className="w-full" isLoading={resending}>
            Send New Code
          </Button>
        </form>

        {preview && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">Dev Preview ({preview.channel})</p>
            <p className="mt-1 break-all font-mono">{preview.token}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => setToken(preview.token)}
            >
              Autofill Token
            </Button>
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <Link to="/auth/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Back to Sign In &rarr;
          </Link>
        </div>
      </Card>
    </div>
  );
}
