import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldAlert } from 'lucide-react';
import { resetPasswordSchema } from '@ecommerce/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ApiClientError, resetPassword } from '@/lib/apiClient';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = resetPasswordSchema.safeParse({ token, newPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid reset input.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword(parsed.data);
      setDoneMessage(res.data.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card
        title="Reset Password"
        description="Completing a password reset automatically revokes all existing sessions."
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

        {doneMessage ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>{doneMessage}</span>
            </div>
            <Link
              to="/auth/login"
              className="inline-flex w-full items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Sign In With New Password
            </Link>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
            <Input
              label="Reset Token"
              placeholder="Paste password reset token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
            <Input
              label="New Password"
              type="password"
              autoComplete="new-password"
              placeholder="Strong password (8+ chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              helperText="Must include uppercase, lowercase, number, and special character."
              required
            />
            <Button type="submit" className="w-full" isLoading={submitting}>
              <Lock className="h-4 w-4" aria-hidden="true" />
              Update Password
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
