import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { acceptAdminInvitationSchema } from '@ecommerce/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { getDefaultPortalPath, useAuth } from '@/contexts/AuthContext';
import { acceptAdminInvitation, ApiClientError } from '@/lib/apiClient';

export function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuthenticatedUser } = useAuth();

  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = acceptAdminInvitationSchema.safeParse({
      token,
      fullName,
      phone: phone || undefined,
      password,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please review invitation details.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await acceptAdminInvitation(parsed.data);
      setAuthenticatedUser(res.data.user);
      navigate(getDefaultPortalPath(res.data.user), { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not accept staff invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card
        title="Accept Staff Invitation"
        description="Complete onboarding for an administrator, support agent, or delivery staff account."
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

        <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
          <Input
            label="Invitation Token"
            placeholder="Paste invitation token from Super Admin"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
          <Input
            label="Full Name"
            placeholder="Dawit Mekonnen"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            label="Phone Number (Optional)"
            placeholder="0911223344"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="Strong password (8+ chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" isLoading={submitting}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Activate Staff Account
          </Button>
        </form>
      </Card>
    </div>
  );
}
