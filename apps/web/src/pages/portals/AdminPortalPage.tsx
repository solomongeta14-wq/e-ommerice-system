import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { fetchFoundationOverview, type FoundationOverviewDto } from '@/lib/apiClient';

type SettingRow = FoundationOverviewDto['settings'][number];

export function AdminOverviewPage() {
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFoundationOverview()
      .then((res) => setSettings(res.data.settings))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load settings.'))
      .finally(() => setLoading(false));
  }, []);

  const columns: TableColumn<SettingRow>[] = [
    {
      key: 'key',
      header: 'Setting Key',
      render: (row) => <code className="font-mono text-xs text-slate-900">{row.key}</code>,
    },
    {
      key: 'value',
      header: 'Value',
      render: (row) => <span className="font-semibold text-slate-900">{row.value}</span>,
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <Badge tone="info">{row.category}</Badge>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => <span className="text-slate-600">{row.description}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
        <p className="text-sm text-slate-600">
          Platform governance shell displaying seeded MySQL configuration parameters.
        </p>
      </div>

      <Card
        title="Platform Settings (Seeded in MySQL)"
        description="Read-only preview in Module 01; full governance controls arrive in Module 03."
      >
        <DataTable
          columns={columns}
          rows={settings}
          rowKey={(row) => row.key}
          isLoading={loading}
          error={error}
          caption="Platform settings table"
        />
      </Card>
    </div>
  );
}
