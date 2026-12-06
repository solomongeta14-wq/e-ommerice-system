import { PrismaClient, ModuleLifecycleStatus, SettingValueType } from '@prisma/client';

const prisma = new PrismaClient();

const SEED_ROLES = [
  {
    code: 'CUSTOMER',
    name: 'Customer',
    description: 'Browse products, manage cart/wishlist, place orders, and request support.',
  },
  {
    code: 'SELLER',
    name: 'Seller',
    description: 'Apply for onboarding, manage shop profile, products, stock, and seller orders.',
  },
  {
    code: 'DELIVERY_STAFF',
    name: 'Delivery Staff',
    description:
      'View assigned shipments, update delivery milestones, and record proof of delivery.',
  },
  {
    code: 'SUPPORT_AGENT',
    name: 'Support Agent',
    description:
      'Handle support tickets, disputes, and return requests within assigned permissions.',
  },
  {
    code: 'ADMIN',
    name: 'Administrator',
    description:
      'Moderate sellers and products, manage categories, monitor orders, and view reports.',
  },
  {
    code: 'SUPER_ADMIN',
    name: 'Super Administrator',
    description: 'Manage administrator accounts, RBAC policies, and high-risk platform settings.',
  },
] as const;

const SEED_PERMISSIONS = [
  {
    code: 'platform.health.read',
    module: 'foundation',
    description: 'View platform health status',
  },
  { code: 'platform.settings.read', module: 'foundation', description: 'Read platform settings' },
  { code: 'platform.settings.write', module: 'admin', description: 'Update platform settings' },
  {
    code: 'catalog.public.read',
    module: 'catalog',
    description: 'Browse public products and shops',
  },
  {
    code: 'customer.profile.manage',
    module: 'auth',
    description: 'Manage own customer account, password, and sessions',
  },
  {
    code: 'customer.seller.apply',
    module: 'auth',
    description: 'Submit seller onboarding application',
  },
  { code: 'seller.shop.manage', module: 'seller', description: 'Manage own shop and products' },
  {
    code: 'delivery.shipment.update',
    module: 'delivery',
    description: 'Update assigned delivery milestones',
  },
  {
    code: 'support.ticket.manage',
    module: 'support',
    description: 'Manage customer support tickets and return disputes',
  },
  {
    code: 'admin.users.read',
    module: 'auth',
    description: 'View marketplace user accounts and sessions',
  },
  {
    code: 'admin.users.manage',
    module: 'auth',
    description: 'Suspend, reactivate, and revoke user sessions',
  },
  {
    code: 'admin.sellers.review',
    module: 'auth',
    description: 'Approve or reject seller onboarding applications',
  },
  {
    code: 'admin.invitations.manage',
    module: 'auth',
    description: 'Create and revoke controlled admin/staff invitations',
  },
  {
    code: 'admin.audit.read',
    module: 'admin',
    description: 'Inspect immutable platform audit logs',
  },
] as const;

const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  CUSTOMER: ['catalog.public.read', 'customer.profile.manage', 'customer.seller.apply'],
  SELLER: ['catalog.public.read', 'customer.profile.manage', 'seller.shop.manage'],
  DELIVERY_STAFF: ['catalog.public.read', 'customer.profile.manage', 'delivery.shipment.update'],
  SUPPORT_AGENT: [
    'catalog.public.read',
    'customer.profile.manage',
    'support.ticket.manage',
    'admin.users.read',
  ],
  ADMIN: [
    'platform.health.read',
    'platform.settings.read',
    'platform.settings.write',
    'catalog.public.read',
    'customer.profile.manage',
    'support.ticket.manage',
    'admin.users.read',
    'admin.users.manage',
    'admin.sellers.review',
    'admin.audit.read',
  ],
  SUPER_ADMIN: SEED_PERMISSIONS.map((p) => p.code),
};

const SEED_SETTINGS = [
  {
    key: 'platform.name',
    value: 'EthioMarket Multi-Vendor Storefront',
    valueType: SettingValueType.STRING,
    category: 'general',
    description: 'Public display name of the multi-vendor marketplace.',
    isPublic: true,
  },
  {
    key: 'platform.default_currency',
    value: 'ETB',
    valueType: SettingValueType.STRING,
    category: 'localization',
    description: 'Primary transactional currency code (Ethiopian Birr).',
    isPublic: true,
  },
  {
    key: 'platform.default_locale',
    value: 'en',
    valueType: SettingValueType.STRING,
    category: 'localization',
    description: 'Default UI locale (prepared for en, am, om).',
    isPublic: true,
  },
  {
    key: 'platform.vat_rate_percent',
    value: '15.00',
    valueType: SettingValueType.NUMBER,
    category: 'tax',
    description: 'Default VAT rate percentage stored as decimal-safe string.',
    isPublic: true,
  },
  {
    key: 'platform.maintenance_mode',
    value: 'false',
    valueType: SettingValueType.BOOLEAN,
    category: 'operations',
    description: 'Controls whether non-admin storefront checkout is paused.',
    isPublic: true,
  },
  {
    key: 'security.require_verified_contact_for_sensitive_actions',
    value: 'true',
    valueType: SettingValueType.BOOLEAN,
    category: 'security',
    description: 'Require email or phone verification before sensitive account actions.',
    isPublic: false,
  },
  {
    key: 'security.require_admin_mfa',
    value: 'true',
    valueType: SettingValueType.BOOLEAN,
    category: 'security',
    description: 'Enforce TOTP MFA setup for ADMIN and SUPER_ADMIN accounts.',
    isPublic: false,
  },
] as const;

const SEED_MODULES = [
  {
    moduleNumber: '01',
    slug: 'project-foundation',
    name: 'Project Foundation and Architecture',
    routePrefix: '/api/v1/health',
    status: ModuleLifecycleStatus.ACTIVE,
  },
  {
    moduleNumber: '02',
    slug: 'authentication-authorization',
    name: 'Authentication and Authorization',
    routePrefix: '/api/v1/auth',
    status: ModuleLifecycleStatus.ACTIVE,
  },
  {
    moduleNumber: '03',
    slug: 'admin-dashboard',
    name: 'Admin Dashboard and Platform Management',
    routePrefix: '/api/v1/admin',
    status: ModuleLifecycleStatus.PLANNED,
  },
  {
    moduleNumber: '04',
    slug: 'seller-onboarding',
    name: 'Seller Onboarding and Shop Management',
    routePrefix: '/api/v1/sellers',
    status: ModuleLifecycleStatus.PLANNED,
  },
  {
    moduleNumber: '05',
    slug: 'product-catalog',
    name: 'Product Catalog and Category Management',
    routePrefix: '/api/v1/products',
    status: ModuleLifecycleStatus.PLANNED,
  },
] as const;

async function main(): Promise<void> {
  for (const role of SEED_ROLES) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, description: role.description },
      create: role,
    });
  }

  for (const perm of SEED_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
  }

  for (const setting of SEED_SETTINGS) {
    await prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: {
        value: setting.value,
        valueType: setting.valueType,
        category: setting.category,
        description: setting.description,
        isPublic: setting.isPublic,
      },
      create: setting,
    });
  }

  for (const mod of SEED_MODULES) {
    await prisma.moduleRegistry.upsert({
      where: { moduleNumber: mod.moduleNumber },
      update: {
        slug: mod.slug,
        name: mod.name,
        routePrefix: mod.routePrefix,
        status: mod.status,
      },
      create: mod,
    });
  }

  const roles = await prisma.role.findMany();
  const permissions = await prisma.permission.findMany();
  const permByCode = new Map(permissions.map((p) => [p.code, p]));

  for (const role of roles) {
    const allowedCodes = ROLE_PERMISSION_MAP[role.code] ?? [];
    for (const permCode of allowedCodes) {
      const perm = permByCode.get(permCode);
      if (!perm) continue;
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: perm.id,
        },
      });
    }
  }

  console.info('Safe auth & foundation seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
