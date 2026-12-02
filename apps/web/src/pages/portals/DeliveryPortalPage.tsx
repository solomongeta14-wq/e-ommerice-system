import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/States';

export function DeliveryOverviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Delivery Staff Portal</h1>
        <p className="text-sm text-slate-600">
          Mobile-first courier workspace for shipment assignments and proof-of-delivery capture.
        </p>
      </div>

      <Card title="Active Delivery Queue" description="Prepared for Module 11 Shipment Management">
        <EmptyState
          title="No shipments assigned"
          description="Assigned seller-order shipments and milestone updates will appear here once Module 11 is active."
        />
      </Card>
    </div>
  );
}
