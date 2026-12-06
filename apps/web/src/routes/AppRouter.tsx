import { BrowserRouter, Route, Routes } from 'react-router-dom';
import {
  Activity,
  Box,
  ClipboardList,
  Heart,
  Home,
  Lock,
  MapPin,
  Package,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { AccountSecurityPanel } from '@/components/auth/AccountSecurityPanel';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalLayout } from '@/layouts/PortalLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AcceptInvitationPage } from '@/pages/auth/AcceptInvitationPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { VerifyContactPage } from '@/pages/auth/VerifyContactPage';
import { AdminOverviewPage } from '@/pages/portals/AdminPortalPage';
import { AdminSellersPage } from '@/pages/portals/AdminSellersPage';
import { AdminUsersPage } from '@/pages/portals/AdminUsersPage';
import { CustomerOverviewPage, CustomerSectionPage } from '@/pages/portals/CustomerPortalPage';
import { DeliveryOverviewPage } from '@/pages/portals/DeliveryPortalPage';
import { SellerOverviewPage, SellerSectionPage } from '@/pages/portals/SellerPortalPage';
import { DocsPage } from '@/pages/public/DocsPage';
import { HomePage } from '@/pages/public/HomePage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public storefront & authentication route group */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/auth/verify-contact" element={<VerifyContactPage />} />
          <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/accept-invitation" element={<AcceptInvitationPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Customer route group */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN', 'SUPER_ADMIN']}>
              <PortalLayout
                portalTitle="Customer Portal"
                roleLabel="CUSTOMER"
                roleTone="info"
                securityPath="/customer/security"
                navItems={[
                  {
                    to: '/customer',
                    label: 'Overview',
                    icon: <Home className="h-4 w-4" />,
                    end: true,
                  },
                  {
                    to: '/customer/orders',
                    label: 'My Orders',
                    icon: <ShoppingBag className="h-4 w-4" />,
                  },
                  {
                    to: '/customer/wishlist',
                    label: 'Wishlist',
                    icon: <Heart className="h-4 w-4" />,
                  },
                  {
                    to: '/customer/addresses',
                    label: 'Addresses',
                    icon: <MapPin className="h-4 w-4" />,
                  },
                  {
                    to: '/customer/security',
                    label: 'Security & MFA',
                    icon: <Lock className="h-4 w-4" />,
                  },
                ]}
              />
            </ProtectedRoute>
          }
        >
          <Route index element={<CustomerOverviewPage />} />
          <Route
            path="orders"
            element={
              <CustomerSectionPage title="My Orders" description="Order history & tracking" />
            }
          />
          <Route
            path="wishlist"
            element={<CustomerSectionPage title="Wishlist" description="Saved marketplace items" />}
          />
          <Route
            path="addresses"
            element={
              <CustomerSectionPage title="Addresses" description="Saved delivery locations" />
            }
          />
          <Route path="security" element={<AccountSecurityPanel />} />
        </Route>

        {/* Seller route group */}
        <Route
          path="/seller"
          element={
            <ProtectedRoute allowedRoles={['SELLER']}>
              <PortalLayout
                portalTitle="Seller Center"
                roleLabel="SELLER"
                roleTone="success"
                securityPath="/seller/security"
                navItems={[
                  {
                    to: '/seller',
                    label: 'Dashboard',
                    icon: <Home className="h-4 w-4" />,
                    end: true,
                  },
                  {
                    to: '/seller/shop',
                    label: 'Shop Profile',
                    icon: <Store className="h-4 w-4" />,
                  },
                  {
                    to: '/seller/products',
                    label: 'Products',
                    icon: <Package className="h-4 w-4" />,
                  },
                  {
                    to: '/seller/inventory',
                    label: 'Inventory',
                    icon: <Box className="h-4 w-4" />,
                  },
                  {
                    to: '/seller/orders',
                    label: 'Seller Orders',
                    icon: <ClipboardList className="h-4 w-4" />,
                  },
                  {
                    to: '/seller/security',
                    label: 'Security & MFA',
                    icon: <Lock className="h-4 w-4" />,
                  },
                ]}
              />
            </ProtectedRoute>
          }
        >
          <Route index element={<SellerOverviewPage />} />
          <Route
            path="shop"
            element={<SellerSectionPage title="Shop Profile" description="Vendor branding & KYC" />}
          />
          <Route
            path="products"
            element={<SellerSectionPage title="Products" description="Catalog & SKU variants" />}
          />
          <Route
            path="inventory"
            element={<SellerSectionPage title="Inventory" description="Stock levels & movements" />}
          />
          <Route
            path="orders"
            element={<SellerSectionPage title="Seller Orders" description="Fulfillment groups" />}
          />
          <Route path="security" element={<AccountSecurityPanel />} />
        </Route>

        {/* Delivery staff route group */}
        <Route
          path="/delivery"
          element={
            <ProtectedRoute allowedRoles={['DELIVERY_STAFF']}>
              <PortalLayout
                portalTitle="Delivery Portal"
                roleLabel="DELIVERY_STAFF"
                roleTone="warning"
                securityPath="/delivery/security"
                navItems={[
                  {
                    to: '/delivery',
                    label: 'Active Queue',
                    icon: <Truck className="h-4 w-4" />,
                    end: true,
                  },
                  {
                    to: '/delivery/history',
                    label: 'Completed',
                    icon: <Activity className="h-4 w-4" />,
                  },
                  {
                    to: '/delivery/security',
                    label: 'Security & MFA',
                    icon: <Lock className="h-4 w-4" />,
                  },
                ]}
              />
            </ProtectedRoute>
          }
        >
          <Route index element={<DeliveryOverviewPage />} />
          <Route
            path="history"
            element={
              <CustomerSectionPage
                title="Completed Deliveries"
                description="Proof of delivery archive"
              />
            }
          />
          <Route path="security" element={<AccountSecurityPanel />} />
        </Route>

        {/* Admin route group */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'SUPER_ADMIN', 'SUPPORT_AGENT']}>
              <PortalLayout
                portalTitle="Admin Console"
                roleLabel="ADMIN"
                roleTone="danger"
                securityPath="/admin/security"
                navItems={[
                  {
                    to: '/admin',
                    label: 'Overview',
                    icon: <Shield className="h-4 w-4" />,
                    end: true,
                  },
                  { to: '/admin/sellers', label: 'Sellers', icon: <Store className="h-4 w-4" /> },
                  {
                    to: '/admin/users',
                    label: 'Users & RBAC',
                    icon: <Users className="h-4 w-4" />,
                  },
                  {
                    to: '/admin/security',
                    label: 'Security & MFA',
                    icon: <Lock className="h-4 w-4" />,
                  },
                  {
                    to: '/admin/settings',
                    label: 'Settings',
                    icon: <Settings className="h-4 w-4" />,
                  },
                ]}
              />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route
            path="sellers"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'SUPER_ADMIN']}>
                <AdminSellersPage />
              </ProtectedRoute>
            }
          />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="security" element={<AccountSecurityPanel />} />
          <Route path="settings" element={<AdminOverviewPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
