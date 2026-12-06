import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Database,
  Layers,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  User,
} from 'lucide-react';
import { formatEtb, type HealthStatusPayload } from '@ecommerce/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, LoadingState } from '@/components/ui/States';
import {
  fetchFoundationOverview,
  fetchHealthStatus,
  type FoundationOverviewDto,
} from '@/lib/apiClient';

type ModuleRow = FoundationOverviewDto['modules'][number];

const PORTAL_CARDS = [
  {
    title: 'Customer Portal',
    route: '/customer',
    role: 'CUSTOMER',
    description: 'Manage profile, addresses, persistent cart, wishlist, and order tracking.',
    icon: <User className="h-5 w-5 text-brand-600" aria-hidden="true" />,
  },
  {
    title: 'Seller Center',
    route: '/seller',
    role: 'SELLER',
    description: 'Manage vendor shop profile, products, variants, stock, and fulfillment.',
    icon: <Store className="h-5 w-5 text-emerald-600" aria-hidden="true" />,
  },
  {
    title: 'Delivery Portal',
    route: '/delivery',
    role: 'DELIVERY_STAFF',
    description: 'Mobile-first courier delivery queue, milestones, and proof of delivery.',
    icon: <Truck className="h-5 w-5 text-amber-600" aria-hidden="true" />,
  },
  {
    title: 'Admin Console',
    route: '/admin',
    role: 'ADMIN / SUPER_ADMIN',
    description: 'Seller approvals, catalog moderation, RBAC, audit logs, and platform settings.',
    icon: <ShieldCheck className="h-5 w-5 text-indigo-600" aria-hidden="true" />,
  },
];

export function HomePage() {
  const [health, setHealth] = useState<HealthStatusPayload | null>(null);
  const [overview, setOverview] = useState<FoundationOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedModule, setSelectedModule] = useState<ModuleRow | null>(null);

  const loadFoundationTelemetry = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, overviewRes] = await Promise.all([
        fetchHealthStatus(),
        fetchFoundationOverview(),
      ]);
      setHealth(healthRes.data);
      setOverview(overviewRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to the API server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFoundationTelemetry();
  }, [loadFoundationTelemetry]);

  const moduleColumns: TableColumn<ModuleRow>[] = [
    {
      key: 'moduleNumber',
      header: 'Module',
      render: (row) => (
        <span className="font-mono font-semibold text-slate-900">M{row.moduleNumber}</span>
      ),
    },
    {
      key: 'name',
      header: 'Capability',
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
    },
    {
      key: 'routePrefix',
      header: 'API Prefix',
      render: (row) => (
        <code className="rounded bg-slate-100 px-2 py-0.5 text-xs">{row.routePrefix}</code>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Inspect',
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => setSelectedModule(row)}>
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-brand-900 to-brand-700 px-6 py-10 text-white shadow-md sm:px-10">
        <div className="max-w-3xl space-y-4">
          <Badge tone="info" className="border-white/20 bg-white/10 text-white">
            Module 02 · Authentication, RBAC &amp; Portal Security
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Multi-Vendor E-Commerce Platform
          </h1>
          <p className="text-base text-slate-200 sm:text-lg">
            Production-ready monorepo featuring isolated public, customer, seller, delivery, and
            admin workspaces with HttpOnly cookie auth, TOTP MFA, CSRF protection, and RBAC.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/auth/login"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Sign In / Portal Access
            </Link>
            <Link
              to="/auth/register"
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              Create Customer Account
            </Link>
            <Link
              to="/docs"
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              Explore Architecture &amp; API
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Live platform telemetry" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Live System Health &amp; Defaults
          </h2>
          <Button variant="outline" size="sm" onClick={() => void loadFoundationTelemetry()}>
            Refresh Health
          </Button>
        </div>

        {loading ? (
          <LoadingState message="Checking API and MySQL connectivity..." />
        ) : error ? (
          <ErrorState
            title="Backend API offline or unreachable"
            message={error}
            onRetry={() => void loadFoundationTelemetry()}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  API Service
                </span>
                <Activity className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {health?.status === 'ok' ? 'Healthy' : 'Degraded'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {health?.service} · v{health?.version} ({health?.environment})
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  MySQL / Prisma
                </span>
                <Database className="h-4 w-4 text-brand-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {health?.database.status === 'up' ? 'Connected' : 'Down'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Query latency: {health?.database.latencyMs ?? '--'} ms
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  RBAC Roles Seeded
                </span>
                <ShieldCheck className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {overview?.roles.length ?? 0} Roles
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Customer, Seller, Delivery, Support, Admin
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Decimal Currency Demo
                </span>
                <ShoppingBag className="h-4 w-4 text-amber-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{formatEtb('2499.50')}</p>
              <p className="mt-1 text-xs text-slate-500">
                Decimal-safe minor-unit arithmetic (ETB)
              </p>
            </Card>
          </div>
        )}
      </section>

      <section aria-label="Role workspaces" className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Role-Based Route Groups</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PORTAL_CARDS.map((portal) => (
            <Card key={portal.route} className="flex flex-col justify-between">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded-lg bg-slate-100 p-2">{portal.icon}</span>
                  <Badge tone="neutral">{portal.role}</Badge>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{portal.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{portal.description}</p>
              </div>
              <div className="mt-4 pt-2">
                <Link
                  to={portal.route}
                  className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Open workspace &rarr;
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <Card
        title="Module Registry"
        description="Seeded from MySQL via Prisma ORM and served by GET /api/v1/foundation/overview."
      >
        <DataTable
          columns={moduleColumns}
          rows={overview?.modules ?? []}
          rowKey={(row) => row.moduleNumber}
          isLoading={loading}
          error={error}
          onRetry={() => void loadFoundationTelemetry()}
          caption="Marketplace module registry"
          emptyTitle="No modules registered"
          emptyDescription="Run database migrations and seed data to populate the module registry."
        />
      </Card>

      <Modal
        isOpen={Boolean(selectedModule)}
        onClose={() => setSelectedModule(null)}
        title={
          selectedModule ? `Module ${selectedModule.moduleNumber}: ${selectedModule.name}` : ''
        }
        description="Registered API surface and module lifecycle metadata"
        footer={
          <Button variant="secondary" onClick={() => setSelectedModule(null)}>
            Close
          </Button>
        }
      >
        {selectedModule && (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-slate-500">Slug</dt>
              <dd className="font-mono font-medium text-slate-900">{selectedModule.slug}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Version</dt>
              <dd className="font-medium text-slate-900">{selectedModule.version}</dd>
            </div>
            <div>
              <dt className="text-slate-500">API Route Prefix</dt>
              <dd className="font-mono text-slate-900">{selectedModule.routePrefix}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Lifecycle Status</dt>
              <dd>
                <Badge tone={selectedModule.status === 'ACTIVE' ? 'success' : 'neutral'}>
                  {selectedModule.status}
                </Badge>
              </dd>
            </div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
