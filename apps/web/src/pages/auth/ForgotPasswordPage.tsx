import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, KeyRound, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ApiClientError, forgotPassword } from '@/lib/apiClient';

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    message: string;
    resetTokenPreview?: string;
  } | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await forgotPassword({ identifier: identifier.trim() });
      setResult(res.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to process password reset request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card
        title="Forgot Password"
        description="Request a single-use password reset token using your email or phone number."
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

        {result ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>{result.message}</span>
            </div>

            {result.resetTokenPreview && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-semibold">Development Reset Token Preview</p>
                <p className="mt-1 break-all font-mono">{result.resetTokenPreview}</p>
                <Link
                  to={`/auth/reset-password?token=${encodeURIComponent(result.resetTokenPreview)}`}
                  className="mt-2 inline-block font-semibold text-brand-700 underline"
                >
                  Open Reset Password Form &rarr;
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
            <Input
              label="Email or Phone Number"
              placeholder="abebe@example.com or 0911223344"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <Button type="submit" className="w-full" isLoading={submitting}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Request Reset Token
            </Button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
          <Link to="/auth/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Back to Sign In
          </Link>
        </div>
      </Card>
    </div>
  );
}
