import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldAlert, UserPlus } from 'lucide-react';
import { registerSchema, type RegisterResultDto } from '@ecommerce/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ApiClientError, registerAccount } from '@/lib/apiClient';

export function RegisterPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<RegisterResultDto | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = registerSchema.safeParse({
      fullName,
      email: email || undefined,
      phone: phone || undefined,
      password,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please review the registration fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerAccount(parsed.data);
      setCreated(res.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not register account. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg py-6">
      <Card
        title="Create Customer Account"
        description="Register with your email or Ethiopian mobile number. Approved sellers start as customers and apply from the Customer Portal."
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

        {created ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold">Account created for {created.user.fullName}</p>
                <p>{created.message}</p>
              </div>
            </div>

            {created.verificationPreview && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-semibold">Development Verification Preview</p>
                <p className="mt-1">
                  Channel: <strong>{created.verificationPreview.channel}</strong> · Target:{' '}
                  <strong>{created.verificationPreview.target}</strong>
                </p>
                <p className="mt-1 break-all">
                  Token: <code className="font-mono">{created.verificationPreview.token}</code>
                </p>
                <Button
                  size="sm"
                  className="mt-3"
                  onClick={() =>
                    navigate(
                      `/auth/verify-contact?channel=${encodeURIComponent(created.verificationPreview!.channel)}&token=${encodeURIComponent(created.verificationPreview!.token)}`,
                    )
                  }
                >
                  Verify Contact Now
                </Button>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Link
                to="/auth/verify-contact"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Go to Verification
              </Link>
              <Link
                to="/auth/login"
                className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Continue to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
            <Input
              label="Full Name"
              name="fullName"
              autoComplete="name"
              placeholder="Tigist Haile"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Email Address"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="tigist@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                helperText="Optional if phone is provided"
              />
              <Input
                label="Phone Number"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="0911223344 or +251911223344"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                helperText="Ethiopian 09/07 or E.164"
              />
            </div>
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Min 8 chars, upper, lower, number, symbol"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              helperText="Must include uppercase, lowercase, digit, and special character."
              required
            />
            <Button type="submit" className="w-full" isLoading={submitting}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Create Account
            </Button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/auth/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </div>
      </Card>
    </div>
  );
}
