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

export const PERMISSION_CODES = {
  PLATFORM_HEALTH_READ: 'platform.health.read',
  PLATFORM_SETTINGS_READ: 'platform.settings.read',
  PLATFORM_SETTINGS_WRITE: 'platform.settings.write',
  CATALOG_PUBLIC_READ: 'catalog.public.read',
  CUSTOMER_PROFILE_MANAGE: 'customer.profile.manage',
  CUSTOMER_SELLER_APPLY: 'customer.seller.apply',
  SELLER_SHOP_MANAGE: 'seller.shop.manage',
  DELIVERY_SHIPMENT_UPDATE: 'delivery.shipment.update',
  SUPPORT_TICKET_MANAGE: 'support.ticket.manage',
  ADMIN_USERS_READ: 'admin.users.read',
  ADMIN_USERS_MANAGE: 'admin.users.manage',
  ADMIN_SELLERS_REVIEW: 'admin.sellers.review',
  ADMIN_INVITATIONS_MANAGE: 'admin.invitations.manage',
  ADMIN_AUDIT_READ: 'admin.audit.read',
} as const;

export type PermissionCode = (typeof PERMISSION_CODES)[keyof typeof PERMISSION_CODES];

export const INVITABLE_STAFF_ROLES = [
  'ADMIN',
  'SUPPORT_AGENT',
  'DELIVERY_STAFF',
  'SUPER_ADMIN',
] as const;

export type InvitableStaffRole = (typeof INVITABLE_STAFF_ROLES)[number];
