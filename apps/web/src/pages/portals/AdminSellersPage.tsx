import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AdminSellerApplicationDto, SellerApplicationStatus } from '@ecommerce/shared';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import {
  ApiClientError,
  fetchAdminSellerApplications,
  reviewAdminSellerApplication,
} from '@/lib/apiClient';

const APP_TONE: Record<SellerApplicationStatus, BadgeTone> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'danger',
};

export function AdminSellersPage() {
  const [applications, setApplications] = useState<AdminSellerApplicationDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<SellerApplicationStatus | ''>('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<AdminSellerApplicationDto | null>(null);
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [reviewNotes, setReviewNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminSellerApplications({
        page: 1,
        limit: 50,
        status: statusFilter || undefined,
      });
      setApplications(res.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load seller applications.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const handleReviewSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await reviewAdminSellerApplication(reviewTarget.id, {
        decision,
        reviewNotes: reviewNotes.trim() || undefined,
      });
      setFeedback(`Seller application for "${reviewTarget.businessName}" marked as ${decision}.`);
      setReviewTarget(null);
      setReviewNotes('');
      await loadApplications();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to submit seller review decision.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const columns: TableColumn<AdminSellerApplicationDto>[] = [
    {
      key: 'business',
      header: 'Business / Applicant',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-900">{row.businessName}</p>
          <p className="text-xs text-slate-500">
            {row.applicantName} · {row.contactPhone}
          </p>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description & Tax ID',
      render: (row) => (
        <div className="max-w-xs space-y-0.5 text-xs">
          <p className="line-clamp-2 text-slate-700">{row.businessDescription}</p>
          {row.taxId && <p className="font-mono text-slate-500">TIN: {row.taxId}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge tone={APP_TONE[row.status]}>{row.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Review',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setReviewTarget(row);
            setDecision('APPROVED');
            setReviewNotes(row.reviewNotes ?? '');
          }}
        >
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Seller Moderation &amp; Approvals</h1>
        <p className="text-sm text-slate-600">
          Approving a seller application automatically assigns the RBAC SELLER role to the
          applicant.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <Card
        title="Seller Onboarding Queue"
        action={
          <Select
            label="Filter Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as SellerApplicationStatus | '')}
            options={[
              { value: '', label: 'All Applications' },
              { value: 'PENDING', label: 'PENDING' },
              { value: 'APPROVED', label: 'APPROVED' },
              { value: 'REJECTED', label: 'REJECTED' },
              { value: 'SUSPENDED', label: 'SUSPENDED' },
            ]}
          />
        }
      >
        <DataTable
          columns={columns}
          rows={applications}
          rowKey={(row) => row.id}
          isLoading={loading}
          error={error}
          onRetry={() => void loadApplications()}
          caption="Seller applications review queue"
          emptyTitle="No seller applications"
          emptyDescription="No onboarding requests match the selected status."
        />
      </Card>

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget ? `Review ${reviewTarget.businessName}` : 'Review Seller'}
        description="Select an approval or rejection decision and optional review notes."
      >
        <form className="space-y-4" onSubmit={(e) => void handleReviewSubmit(e)}>
          <Select
            label="Decision"
            value={decision}
            onChange={(e) => setDecision(e.target.value as 'APPROVED' | 'REJECTED')}
            options={[
              { value: 'APPROVED', label: 'APPROVE (Grant SELLER Role)' },
              { value: 'REJECTED', label: 'REJECT' },
            ]}
          />
          <Input
            label="Review Notes (Optional)"
            placeholder="KYC verified / missing business license..."
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Save Decision
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
