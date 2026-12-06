import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldAlert, Store } from 'lucide-react';
import { sellerApplicationSchema, type SellerApplicationSummaryDto } from '@ecommerce/shared';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import { ApiClientError, fetchMySellerApplication, submitSellerApplication } from '@/lib/apiClient';

const STATUS_TONE: Record<SellerApplicationSummaryDto['status'], BadgeTone> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'danger',
};

export function SellerOnboardingCard() {
  const { user, refreshUser } = useAuth();
  const [application, setApplication] = useState<SellerApplicationSummaryDto | null>(
    user?.sellerApplication ?? null,
  );
  const [businessName, setBusinessName] = useState(user?.sellerApplication?.businessName ?? '');
  const [contactPhone, setContactPhone] = useState(
    user?.sellerApplication?.contactPhone ?? user?.phone ?? '',
  );
  const [businessEmail, setBusinessEmail] = useState(
    user?.sellerApplication?.businessEmail ?? user?.email ?? '',
  );
  const [businessDescription, setBusinessDescription] = useState(
    user?.sellerApplication?.businessDescription ?? '',
  );
  const [taxId, setTaxId] = useState(user?.sellerApplication?.taxId ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    void fetchMySellerApplication()
      .then((res) => {
        if (res.data.application) {
          setApplication(res.data.application);
          setBusinessName(res.data.application.businessName);
          setContactPhone(res.data.application.contactPhone);
          setBusinessEmail(res.data.application.businessEmail ?? '');
          setBusinessDescription(res.data.application.businessDescription);
          setTaxId(res.data.application.taxId ?? '');
        }
      })
      .catch(() => {
        // Ignore silent fetch error; user can still submit fresh application.
      });
  }, []);

  if (!user) return null;

  const isVerified = Boolean(user.emailVerifiedAt || user.phoneVerifiedAt);
  const canEdit = !application || application.status === 'REJECTED';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = sellerApplicationSchema.safeParse({
      businessName,
      contactPhone,
      businessEmail: businessEmail || undefined,
      businessDescription,
      taxId: taxId || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please review your seller application fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitSellerApplication(parsed.data);
      setApplication(res.data.application);
      setSuccess('Seller onboarding application submitted for administrator review.');
      await refreshUser();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to submit seller application.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card
      title="Become a Marketplace Seller"
      description="Submit your business KYC profile. Once an administrator approves it, your account gains Seller Center access."
      action={
        application ? (
          <Badge tone={STATUS_TONE[application.status]}>{application.status}</Badge>
        ) : undefined
      }
    >
      {application && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">{application.businessName}</span>
            <Badge tone={STATUS_TONE[application.status]}>{application.status}</Badge>
          </div>
          {application.reviewNotes && (
            <p className="mt-2 text-xs text-slate-600">
              Reviewer notes: <strong>{application.reviewNotes}</strong>
            </p>
          )}
          {application.status === 'APPROVED' && (
            <div className="mt-3">
              <Link
                to="/seller"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                <Store className="h-4 w-4" aria-hidden="true" />
                Open Seller Center &rarr;
              </Link>
            </div>
          )}
        </div>
      )}

      {!isVerified && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Please{' '}
          <Link to="/auth/verify-contact" className="font-semibold underline">
            verify your email or phone number
          </Link>{' '}
          before submitting a seller onboarding application.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      {canEdit && (
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void handleSubmit(e)}>
          <Input
            label="Business / Shop Name"
            placeholder="Addis Craft Studio"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            required
          />
          <Input
            label="Business Contact Phone"
            placeholder="0911223344 or +251911223344"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            required
          />
          <Input
            label="Business Email (Optional)"
            type="email"
            placeholder="sales@addiscraft.et"
            value={businessEmail}
            onChange={(e) => setBusinessEmail(e.target.value)}
          />
          <Input
            label="TIN / Tax ID (Optional)"
            placeholder="TIN-00998877"
            value={taxId}
            onChange={(e) => setTaxId(e.target.value)}
          />
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Business Description <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              placeholder="Describe the products you plan to sell, fulfillment location, and experience."
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={!isVerified} isLoading={submitting}>
              <Store className="h-4 w-4" aria-hidden="true" />
              {application?.status === 'REJECTED'
                ? 'Resubmit Seller Application'
                : 'Submit Seller Application'}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
