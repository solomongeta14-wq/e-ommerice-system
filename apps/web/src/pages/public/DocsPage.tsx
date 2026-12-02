import { ExternalLink, FileCode2, Shield, Terminal } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export function DocsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Architecture &amp; API Reference</h1>
          <p className="text-sm text-slate-600">
            Versioned REST API conventions, request correlation, and OpenAPI documentation.
          </p>
        </div>
        <a
          href="/api/v1/docs"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Open Swagger UI
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card title="API Versioning" description="Every endpoint uses /api/v1">
          <div className="flex items-start gap-3 text-sm text-slate-600">
            <FileCode2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
            <p>
              Standard JSON envelopes include <code className="font-mono">requestId</code> and{' '}
              <code className="font-mono">timestamp</code> metadata for end-to-end observability.
            </p>
          </div>
        </Card>

        <Card title="Security Controls" description="Baseline protection enabled">
          <div className="flex items-start gap-3 text-sm text-slate-600">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <p>
              Helmet headers, strict CORS allow-lists, bounded request bodies, rate limiting, and
              stack trace suppression in production.
            </p>
          </div>
        </Card>

        <Card title="Health Verification" description="Real MySQL connectivity check">
          <div className="flex items-start gap-3 text-sm text-slate-600">
            <Terminal className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" aria-hidden="true" />
            <p>
              <Badge tone="success">GET /api/v1/health</Badge> executes a lightweight{' '}
              <code className="font-mono">SELECT 1</code> query without exposing secrets.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
