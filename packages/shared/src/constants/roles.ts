/**
 * Canonical platform user roles matching the Master Project Blueprint.
 */
export const USER_ROLES = [
  'GUEST',
  'CUSTOMER',
  'SELLER',
  'DELIVERY_STAFF',
  'SUPPORT_AGENT',
  'ADMIN',
  'SUPER_ADMIN',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

/**
 * Route groups defining the five isolated frontend workspace shells.
 */
export const ROUTE_GROUPS = ['public', 'customer', 'seller', 'delivery', 'admin'] as const;

export type RouteGroup = (typeof ROUTE_GROUPS)[number];

export interface RoleMetadata {
  code: UserRole;
  label: string;
  routeGroup: RouteGroup;
  description: string;
}

export const ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  GUEST: {
    code: 'GUEST',
    label: 'Guest',
    routeGroup: 'public',
    description: 'Browse public catalog, categories, and vendor shops.',
  },
  CUSTOMER: {
    code: 'CUSTOMER',
    label: 'Customer',
    routeGroup: 'customer',
    description: 'Manage profile, addresses, cart, wishlist, orders, and support tickets.',
  },
  SELLER: {
    code: 'SELLER',
    label: 'Seller',
    routeGroup: 'seller',
    description: 'Manage shop profile, products, variants, stock, and seller order items.',
  },
  DELIVERY_STAFF: {
    code: 'DELIVERY_STAFF',
    label: 'Delivery Staff',
    routeGroup: 'delivery',
    description:
      'View assigned shipments, update delivery milestones, and capture proof of delivery.',
  },
  SUPPORT_AGENT: {
    code: 'SUPPORT_AGENT',
    label: 'Support Agent',
    routeGroup: 'admin',
    description: 'Handle customer support tickets and return requests within assigned permissions.',
  },
  ADMIN: {
    code: 'ADMIN',
    label: 'Administrator',
    routeGroup: 'admin',
    description:
      'Moderate sellers and products, manage categories, monitor orders, and inspect reports.',
  },
  SUPER_ADMIN: {
    code: 'SUPER_ADMIN',
    label: 'Super Administrator',
    routeGroup: 'admin',
    description:
      'Manage admin accounts, RBAC policies, security settings, and platform operations.',
  },
};
