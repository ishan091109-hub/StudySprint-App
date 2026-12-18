import { ReactNode } from 'react';
import {
  BookOpen,
  History,
  LayoutGrid,
  Plus,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { NavSection } from '../types/study';

interface LayoutProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  hasDemoData: boolean;
  demoCount: number;
  alertCount: number;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  index: string;
  label: string;
  shortLabel: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'overview', index: '01', label: 'Overview', shortLabel: 'Overview', icon: LayoutGrid },
  { id: 'log', index: '02', label: 'Study Log', shortLabel: 'Log', icon: Plus },
  { id: 'history', index: '03', label: 'Study History', shortLabel: 'History', icon: History },
  { id: 'insights', index: '04', label: 'Study Insights', shortLabel: 'Insights', icon: BookOpen },
  { id: 'settings', index: '05', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export function Layout({
  activeSection,
  onNavigate,
  hasDemoData,
  demoCount,
  alertCount,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen bg-atelier-bg text-atelier-ink">
      {/* Desktop Persistent Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col justify-between border-r border-atelier-border bg-atelier-surface lg:flex"
      >
        <div>
          {/* Brand Lockup */}
          <div className="border-b border-atelier-border px-6 py-7">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="group block text-left"
            >
              <span className="block font-serif text-2xl font-semibold tracking-tight text-atelier-ink">
                StudySprint
              </span>
              <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-atelier-muted">
                The Study Atelier
              </span>
            </button>
            <p className="mt-4 text-xs leading-relaxed text-atelier-muted">
              Learning is a practice. Make every hour count.
            </p>
          </div>

          {/* Navigation Links */}
          <nav className="px-4 py-6">
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group flex min-h-[44px] w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-atelier-dark text-[#F4F1E9]'
                          : 'text-atelier-ink hover:bg-atelier-bg'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-atelier-accent' : 'text-atelier-muted'
                          }`}
                        >
                          {item.index}
                        </span>
                        <span className={isActive ? 'font-medium' : 'font-normal'}>
                          {item.label}
                        </span>
                      </span>
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? 'text-[#F4F1E9]'
                            : 'text-atelier-muted group-hover:text-atelier-ink'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Primary Quick Action */}
          <div className="px-6 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 bg-atelier-accent px-4 py-2.5 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Study Session</span>
            </button>
          </div>
        </div>

        {/* Bottom Workspace Notice */}
        <div className="border-t border-atelier-border px-6 py-5 text-xs">
          {hasDemoData ? (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-atelier-accent">
                DEMO DATA ACTIVE · {demoCount} RECORDS
              </p>
              <p className="leading-relaxed text-atelier-muted">
                Sample entries are clearly marked. Manage or clear them in Settings.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-atelier-muted">
                Local Workspace
              </p>
              <p className="text-atelier-muted">
                Stored privately in browser LocalStorage.
                {alertCount > 0 ? ` ${alertCount} active ${alertCount === 1 ? 'alert' : 'alerts'}.` : ''}
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Compact Header (strictly <= 56px height to respect 15% mobile sticky cap) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-atelier-border bg-atelier-surface px-4 lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="font-serif text-xl font-semibold tracking-tight text-atelier-ink whitespace-nowrap shrink-0"
        >
          StudySprint
        </button>

        <div className="flex items-center gap-3 shrink-0">
          {hasDemoData && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-atelier-accent underline-offset-2 hover:underline whitespace-nowrap shrink-0"
            >
              Demo Data
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('log')}
            className="flex min-h-[36px] items-center gap-1.5 bg-atelier-accent px-3 py-1.5 text-xs font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log</span>
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="min-h-screen pb-24 lg:pb-14 lg:pl-[252px]">
        <div className="mx-auto w-full max-w-[1160px] px-4 py-7 sm:px-8 sm:py-10 lg:px-10 lg:py-11">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (56px height, >= 44px touch targets) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-5 border-t border-atelier-border bg-atelier-surface lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.id === 'settings' ? SlidersHorizontal : item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium transition-colors ${
                isActive ? 'text-atelier-accent' : 'text-atelier-muted hover:text-atelier-ink'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
