import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/States';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function CustomerOverviewPage() {
  const [orderLookup, setOrderLookup] = useState('');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customer Workspace</h1>
        <p className="text-sm text-slate-600">
          Shell ready for customer profile, saved addresses, cart, wishlist, and order tracking.
        </p>
      </div>

      <Card title="Quick Order Lookup" description="Accessible form control pattern for Module 08">
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="flex-1">
            <Input
              label="Order Reference"
              placeholder="e.g. ORD-2026-0001"
              value={orderLookup}
              onChange={(event) => setOrderLookup(event.target.value)}
              helperText="Order tracking activates in Module 08."
            />
          </div>
          <Button type="submit" disabled={!orderLookup.trim()}>
            Search Order
          </Button>
        </form>
      </Card>

      <EmptyState
        title="No customer orders yet"
        description="Authentication (Module 02) and Checkout (Module 08) will populate your live order history here."
      />
    </div>
  );
}

export function CustomerSectionPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card title={title} description={description}>
      <EmptyState
        title={`${title} ready`}
        description="This route group is configured and ready for upcoming module implementation."
      />
    </Card>
  );
}
