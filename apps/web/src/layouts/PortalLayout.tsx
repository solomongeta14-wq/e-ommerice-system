import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';

export interface PortalNavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

export interface PortalLayoutProps {
  portalTitle: string;
  roleLabel: string;
  roleTone?: BadgeTone;
  navItems: PortalNavItem[];
}

export function PortalLayout({
  portalTitle,
  roleLabel,
  roleTone = 'info',
  navItems,
}: PortalLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const renderLinks = (onNavigate?: () => void) =>
    navItems.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            isActive
              ? 'bg-brand-50 text-brand-700'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`
        }
      >
        <span className="shrink-0" aria-hidden="true">
          {item.icon}
        </span>
        <span>{item.label}</span>
      </NavLink>
    ));

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to workspace content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label={drawerOpen ? 'Close workspace sidebar' : 'Open workspace sidebar'}
              aria-expanded={drawerOpen}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="text-base font-bold text-slate-900 sm:text-lg">{portalTitle}</span>
            <Badge tone={roleTone}>{roleLabel}</Badge>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Storefront
          </Link>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <aside
          aria-label={`${portalTitle} sidebar`}
          className="hidden w-60 shrink-0 flex-col gap-1 rounded-xl border border-slate-200 bg-white p-3 self-start lg:flex"
        >
          {renderLinks()}
        </aside>

        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 flex bg-slate-900/40 lg:hidden"
            onClick={() => setDrawerOpen(false)}
          >
            <aside
              aria-label={`${portalTitle} mobile navigation`}
              className="flex h-full w-72 flex-col gap-1 bg-white p-4 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="font-bold text-slate-900">{portalTitle}</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close mobile navigation"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderLinks(() => setDrawerOpen(false))}
            </aside>
          </div>
        )}

        <main id="portal-main" className="min-w-0 flex-1 space-y-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
