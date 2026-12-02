import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/States';

export function SellerOverviewPage() {
  const [shopName, setShopName] = useState('');
  const [category, setCategory] = useState('electronics');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Seller Center</h1>
        <p className="text-sm text-slate-600">
          Dedicated vendor route group for shop onboarding, product catalog, and inventory.
        </p>
      </div>

      <Card title="Shop Onboarding Preview" description="Accessible form controls prepared for Module 04">
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => event.preventDefault()}
        >
          <Input
            label="Proposed Shop Name"
            placeholder="Addis Tech Hub"
            value={shopName}
            onChange={(event) => setShopName(event.target.value)}
            required
          />
          <Select
            label="Primary Category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            options={[
              { value: 'electronics', label: 'Electronics & Accessories' },
              { value: 'fashion', label: 'Apparel & Fashion' },
              { value: 'home', label: 'Home & Living' },
            ]}
          />
          <div className="sm:col-span-2">
            <Button type="submit" disabled={!shopName.trim()}>
              Save Draft (Enabled in Module 04)
            </Button>
          </div>
        </form>
      </Card>

      <EmptyState
        title="No products published yet"
        description="Seller onboarding (Module 04) and Catalog CRUD (Module 05) will enable live inventory management."
      />
    </div>
  );
}

export function SellerSectionPage({ title, description }: { title: string; description: string }) {
  return (
    <Card title={title} description={description}>
      <EmptyState
        title={`${title} workspace initialized`}
        description="Seller isolation and shop-scoped endpoints will connect here in upcoming modules."
      />
    </Card>
  );
}
