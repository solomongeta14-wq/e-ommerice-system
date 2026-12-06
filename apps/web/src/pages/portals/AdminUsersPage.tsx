import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  INVITABLE_STAFF_ROLES,
  PERMISSION_CODES,
  type AdminInvitationDto,
  type AdminUserSummaryDto,
  type InvitableStaffRole,
  type UserAccountStatus,
} from '@ecommerce/shared';
import { CheckCircle2, MailPlus, ShieldAlert, UserCheck, UserX } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiClientError,
  createAdminInvitation,
  fetchAdminInvitations,
  fetchAdminUsers,
  reactivateAdminUser,
  revokeAdminInvitation,
  revokeAdminUserSessions,
  suspendAdminUser,
} from '@/lib/apiClient';

const USER_STATUS_TONE: Record<UserAccountStatus, BadgeTone> = {
  ACTIVE: 'success',
  PENDING_VERIFICATION: 'warning',
  SUSPENDED: 'danger',
};

export function AdminUsersPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const canManageUsers = hasPermission(PERMISSION_CODES.ADMIN_USERS_MANAGE);
  const canManageInvitations = hasPermission(PERMISSION_CODES.ADMIN_INVITATIONS_MANAGE);

  const [users, setUsers] = useState<AdminUserSummaryDto[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserAccountStatus | ''>('');
  const [roleFilter, setRoleFilter] = useState('');

  const [suspendTarget, setSuspendTarget] = useState<AdminUserSummaryDto | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [invitations, setInvitations] = useState<AdminInvitationDto[]>([]);
  const [invLoading, setInvLoading] = useState(false);
  const [invError, setInvError] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<InvitableStaffRole>('ADMIN');
  const [inviteHours, setInviteHours] = useState('48');
  const [createdInvite, setCreatedInvite] = useState<AdminInvitationDto | null>(null);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const res = await fetchAdminUsers({
        page: 1,
        limit: 50,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        role: roleFilter || undefined,
      });
      setUsers(res.data);
    } catch (err) {
      setUsersError(err instanceof ApiClientError ? err.message : 'Unable to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [search, statusFilter, roleFilter]);

  const loadInvitations = useCallback(async () => {
    if (!canManageInvitations) return;
    setInvLoading(true);
    setInvError(null);
    try {
      const res = await fetchAdminInvitations({ page: 1, limit: 25 });
      setInvitations(res.data);
    } catch (err) {
      setInvError(err instanceof ApiClientError ? err.message : 'Unable to load invitations.');
    } finally {
      setInvLoading(false);
    }
  }, [canManageInvitations]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    void loadInvitations();
  }, [loadInvitations]);

  const handleConfirmSuspend = async (event: FormEvent) => {
    event.preventDefault();
    if (!suspendTarget) return;
    setActionError(null);
    setActionFeedback(null);
    setActionBusyId(suspendTarget.id);
    try {
      await suspendAdminUser(suspendTarget.id, suspendReason);
      setActionFeedback(`Suspended ${suspendTarget.fullName} and revoked all active sessions.`);
      setSuspendTarget(null);
      setSuspendReason('');
      await loadUsers();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Failed to suspend user.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleReactivate = async (target: AdminUserSummaryDto) => {
    setActionError(null);
    setActionFeedback(null);
    setActionBusyId(target.id);
    try {
      await reactivateAdminUser(target.id);
      setActionFeedback(`Reactivated ${target.fullName}.`);
      await loadUsers();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Failed to reactivate user.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleForceRevokeSessions = async (target: AdminUserSummaryDto) => {
    setActionError(null);
    setActionFeedback(null);
    setActionBusyId(target.id);
    try {
      const res = await revokeAdminUserSessions(target.id);
      setActionFeedback(
        `Revoked ${res.data.revokedCount} active session(s) for ${target.fullName}.`,
      );
      await loadUsers();
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Failed to revoke user sessions.',
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCreateInvitation = async (event: FormEvent) => {
    event.preventDefault();
    setInvError(null);
    setCreatedInvite(null);
    try {
      const res = await createAdminInvitation({
        email: inviteEmail.trim(),
        roleCode: inviteRole,
        expiresInHours: Number(inviteHours) || 48,
      });
      setCreatedInvite(res.data.invitation);
      setInviteEmail('');
      await loadInvitations();
    } catch (err) {
      setInvError(
        err instanceof ApiClientError ? err.message : 'Unable to create staff invitation.',
      );
    }
  };

  const handleRevokeInvitation = async (id: string) => {
    setInvError(null);
    try {
      await revokeAdminInvitation(id);
      await loadInvitations();
    } catch (err) {
      setInvError(err instanceof ApiClientError ? err.message : 'Failed to revoke invitation.');
    }
  };

  const userColumns: TableColumn<AdminUserSummaryDto>[] = [
    {
      key: 'user',
      header: 'User',
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-900">{row.fullName}</p>
          <p className="text-xs text-slate-500">{row.email || row.phone || row.id}</p>
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Roles',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.roles.map((r) => (
            <Badge key={r} tone="info">
              {r}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge tone={USER_STATUS_TONE[row.status]}>{row.status}</Badge>,
    },
    {
      key: 'security',
      header: 'MFA & Sessions',
      render: (row) => (
        <div className="flex items-center gap-2 text-xs">
          <Badge tone={row.mfaEnabled ? 'success' : 'neutral'}>
            {row.mfaEnabled ? 'MFA On' : 'MFA Off'}
          </Badge>
          <span className="text-slate-600">{row.activeSessionsCount} active</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Governance',
      render: (row) =>
        canManageUsers ? (
          <div className="flex flex-wrap gap-1.5">
            {row.status === 'SUSPENDED' ? (
              <Button
                size="sm"
                variant="outline"
                isLoading={actionBusyId === row.id}
                onClick={() => void handleReactivate(row)}
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Reactivate
              </Button>
            ) : (
              <Button
                size="sm"
                variant="danger"
                disabled={row.id === currentUser?.id}
                isLoading={actionBusyId === row.id}
                onClick={() => {
                  setSuspendTarget(row);
                  setSuspendReason('');
                }}
              >
                <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                Suspend
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              disabled={row.activeSessionsCount === 0}
              isLoading={actionBusyId === row.id}
              onClick={() => void handleForceRevokeSessions(row)}
            >
              Revoke Sessions
            </Button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Read-only</span>
        ),
    },
  ];

  const invitationColumns: TableColumn<AdminInvitationDto>[] = [
    {
      key: 'email',
      header: 'Invited Email',
      render: (row) => <span className="font-medium text-slate-900">{row.email}</span>,
    },
    {
      key: 'roleCode',
      header: 'Assigned Role',
      render: (row) => <Badge tone="info">{row.roleCode}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          tone={
            row.status === 'ACCEPTED' ? 'success' : row.status === 'PENDING' ? 'warning' : 'neutral'
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'expiresAt',
      header: 'Expires',
      render: (row) => (
        <span className="text-xs text-slate-600">{new Date(row.expiresAt).toLocaleString()}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          disabled={row.status !== 'PENDING'}
          onClick={() => void handleRevokeInvitation(row.id)}
        >
          Revoke
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users &amp; RBAC Governance</h1>
        <p className="text-sm text-slate-600">
          Inspect marketplace accounts, enforce account suspensions, revoke active sessions, and
          issue controlled staff invitations.
        </p>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}
      {actionFeedback && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{actionFeedback}</span>
        </div>
      )}

      <Card
        title="Marketplace Users"
        description="Filter by search term, account status, or RBAC role."
      >
        <form
          className="mb-4 grid gap-3 sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            void loadUsers();
          }}
        >
          <Input
            label="Search"
            placeholder="Name, email, or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as UserAccountStatus | '')}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'ACTIVE', label: 'ACTIVE' },
              { value: 'SUSPENDED', label: 'SUSPENDED' },
              { value: 'PENDING_VERIFICATION', label: 'PENDING_VERIFICATION' },
            ]}
          />
          <Select
            label="Role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: '', label: 'All Roles' },
              { value: 'CUSTOMER', label: 'CUSTOMER' },
              { value: 'SELLER', label: 'SELLER' },
              { value: 'DELIVERY_STAFF', label: 'DELIVERY_STAFF' },
              { value: 'SUPPORT_AGENT', label: 'SUPPORT_AGENT' },
              { value: 'ADMIN', label: 'ADMIN' },
              { value: 'SUPER_ADMIN', label: 'SUPER_ADMIN' },
            ]}
          />
          <div className="flex items-end">
            <Button type="submit" variant="outline" className="w-full">
              Apply Filters
            </Button>
          </div>
        </form>

        <DataTable
          columns={userColumns}
          rows={users}
          rowKey={(row) => row.id}
          isLoading={usersLoading}
          error={usersError}
          onRetry={() => void loadUsers()}
          caption="Marketplace user governance table"
        />
      </Card>

      {canManageInvitations && (
        <Card
          title="Controlled Staff & Admin Invitations"
          description="Only Super Administrators can invite ADMIN, SUPPORT_AGENT, DELIVERY_STAFF, or SUPER_ADMIN accounts."
        >
          {invError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{invError}</span>
            </div>
          )}

          {createdInvite?.inviteTokenPreview && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <p className="font-semibold">
                Invitation created for {createdInvite.email} ({createdInvite.roleCode})
              </p>
              <p className="mt-1 break-all font-mono">Token: {createdInvite.inviteTokenPreview}</p>
              <Link
                to={`/auth/accept-invitation?token=${encodeURIComponent(createdInvite.inviteTokenPreview)}`}
                className="mt-2 inline-block font-semibold text-brand-700 underline"
              >
                Open Invitation Acceptance Page &rarr;
              </Link>
            </div>
          )}

          <form
            className="mb-6 grid gap-3 sm:grid-cols-4"
            onSubmit={(e) => void handleCreateInvitation(e)}
          >
            <Input
              label="Staff Email"
              type="email"
              placeholder="staff@ethiomarket.et"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />
            <Select
              label="Staff Role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as InvitableStaffRole)}
              options={INVITABLE_STAFF_ROLES.map((role) => ({ value: role, label: role }))}
            />
            <Input
              label="Expires In (Hours)"
              type="number"
              min={1}
              max={168}
              value={inviteHours}
              onChange={(e) => setInviteHours(e.target.value)}
              required
            />
            <div className="flex items-end">
              <Button type="submit" className="w-full">
                <MailPlus className="h-4 w-4" aria-hidden="true" />
                Send Invitation
              </Button>
            </div>
          </form>

          <DataTable
            columns={invitationColumns}
            rows={invitations}
            rowKey={(row) => row.id}
            isLoading={invLoading}
            error={invError}
            onRetry={() => void loadInvitations()}
            caption="Admin staff invitations table"
            emptyTitle="No invitations issued"
            emptyDescription="Issue an invitation above to onboard staff or administrators."
          />
        </Card>
      )}

      <Modal
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={suspendTarget ? `Suspend ${suspendTarget.fullName}` : 'Suspend User'}
        description="Suspending an account immediately blocks sign-in and revokes all active sessions."
      >
        <form className="space-y-4" onSubmit={(e) => void handleConfirmSuspend(e)}>
          <Input
            label="Suspension Reason"
            placeholder="Describe policy violation or security reason (min 5 chars)"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSuspendTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={Boolean(suspendTarget && actionBusyId === suspendTarget.id)}
            >
              Confirm Suspension
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
