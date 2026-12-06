import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, ShieldCheck, ShoppingBag, Store, Truck, User, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { webEnv } from '@/config/env';
import { getDefaultPortalPath, useAuth } from '@/contexts/AuthContext';

const PUBLIC_LINKS = [
  { to: '/', label: 'Storefront' },
  { to: '/docs', label: 'Architecture & API' },
  { to: '/customer', label: 'Customer Portal' },
  { to: '/seller', label: 'Seller Center' },
  { to: '/delivery', label: 'Delivery Portal' },
  { to: '/admin', label: 'Admin Console' },
];

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-xs">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base sm:text-lg">{webEnv.appName}</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 xl:inline-flex">
              {webEnv.defaultCurrency}
            </span>

            {user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to={getDefaultPortalPath(user)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                >
                  <span>{user.fullName}</span>
                  <Badge tone="info">{user.roles[0] ?? 'USER'}</Badge>
                </Link>
                <Button size="sm" variant="outline" onClick={() => void handleSignOut()}>
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/auth/login"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 sm:text-sm"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth/register"
                  className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 sm:text-sm"
                >
                  Register
                </Link>
              </div>
            )}

            <button
              type="button"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
          >
            <div className="grid gap-1">
              {PUBLIC_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-100 pt-2">
                {user ? (
                  <>
                    <Link
                      to={getDefaultPortalPath(user)}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      My Workspace ({user.fullName})
                    </Link>
                    <Button size="sm" variant="outline" onClick={() => void handleSignOut()}>
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/auth/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/auth/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold text-slate-800">{webEnv.appName}</span>
            <span>Module 02 Auth &amp; RBAC</span>
            <span>Currency: {webEnv.defaultCurrency}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/customer" className="inline-flex items-center gap-1 hover:text-brand-600">
              <User className="h-3.5 w-3.5" aria-hidden="true" /> Customer
            </Link>
            <Link to="/seller" className="inline-flex items-center gap-1 hover:text-brand-600">
              <Store className="h-3.5 w-3.5" aria-hidden="true" /> Seller
            </Link>
            <Link to="/delivery" className="inline-flex items-center gap-1 hover:text-brand-600">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" /> Delivery
            </Link>
            <Link to="/admin" className="inline-flex items-center gap-1 hover:text-brand-600">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
