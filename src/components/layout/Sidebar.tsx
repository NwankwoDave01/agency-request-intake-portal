import {
  Bot,
  Building2,
  ClipboardList,
  Kanban,
  Layers,
  LayoutDashboard,
  PlusCircle,
  Users,
  X,
} from 'lucide-react';
import type { AppPage, CompanyRole, ViewMode } from '../../types/portal';
import { Avatar } from '../ui/Badges';

interface SidebarProps {
  activePage: AppPage;
  viewMode: ViewMode;
  isSuperAdmin: boolean;
  companyName: string | null;
  companyRole: CompanyRole | null;
  onNavigate: (page: AppPage) => void;
  onViewModeChange: (mode: ViewMode) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  reviewCount: number;
  newCount: number;
  userName: string;
  userEmail: string;
  userInitials: string;
}

export function Sidebar({
  activePage,
  viewMode,
  isSuperAdmin,
  companyName,
  companyRole,
  onNavigate,
  onViewModeChange,
  mobileOpen,
  onCloseMobile,
  reviewCount,
  newCount,
  userName,
  userEmail,
  userInitials,
}: SidebarProps) {
  const effectiveViewMode: ViewMode = isSuperAdmin ? viewMode : 'client';

  const navItems: {
    id: AppPage;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'new-request', label: 'New Request', icon: PlusCircle },
    {
      id: 'request-detail',
      label: 'Request Detail',
      icon: ClipboardList,
      count: effectiveViewMode === 'client' && reviewCount > 0 ? reviewCount : undefined,
    },
    ...(isSuperAdmin
      ? [
          {
            id: 'triage-board' as AppPage,
            label: 'Triage Board',
            icon: Kanban,
            count: effectiveViewMode === 'agency' && newCount > 0 ? newCount : undefined,
          },
        ]
      : []),
    {
      id: 'clients',
      label: isSuperAdmin ? 'Clients & Teams' : 'Team & Invite',
      icon: isSuperAdmin ? Building2 : Users,
    },
    { id: 'assistant', label: 'AI Assistant', icon: Bot },
  ];

  const handleNavClick = (page: AppPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const clientRoleLabel = companyName
    ? `${companyName} · ${companyRole === 'owner' ? 'Owner' : 'Member'}`
    : userEmail;

  const sidebarContent = (
    <aside className="w-60 shrink-0 h-full min-h-screen bg-surface-card border-r border-outline flex flex-col justify-between p-4">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between px-2 py-1">
          <button
            type="button"
            onClick={() => handleNavClick(isSuperAdmin && effectiveViewMode === 'agency' ? 'triage-board' : 'dashboard')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded cursor-pointer"
          >
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-on-primary shrink-0">
              <Layers className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-[15px] leading-none font-semibold tracking-[-0.15px] text-on-surface">
                IntakeFlow
              </span>
              <span className="text-[12px] leading-4 font-medium tracking-[0.2px] text-on-surface-muted mt-0.5 truncate">
                Vanguard Studio
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Primary" className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded font-label text-[13px] leading-[18px] font-medium transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                  isActive
                    ? 'bg-primary-tint text-on-primary-tint'
                    : 'text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] leading-none font-medium tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-white/80 text-primary'
                        : 'bg-surface-subtle text-on-surface-secondary'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3 pt-4 border-t border-outline">
        {isSuperAdmin && (
          <div
            className="bg-surface-subtle p-1 rounded grid grid-cols-2 gap-1"
            role="group"
            aria-label="Portal view mode"
          >
            <button
              type="button"
              onClick={() => {
                onViewModeChange('client');
                onCloseMobile();
              }}
              className={`text-center py-1.5 px-2 rounded-sm font-label text-[12px] leading-4 font-medium transition-all duration-120 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                effectiveViewMode === 'client'
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-secondary hover:text-on-surface'
              }`}
            >
              Client View
            </button>
            <button
              type="button"
              onClick={() => {
                onViewModeChange('agency');
                onCloseMobile();
              }}
              className={`text-center py-1.5 px-2 rounded-sm font-label text-[12px] leading-4 font-medium transition-all duration-120 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                effectiveViewMode === 'agency'
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-secondary hover:text-on-surface'
              }`}
            >
              Agency View
            </button>
          </div>
        )}

        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <Avatar
            initials={effectiveViewMode === 'client' ? userInitials : 'VS'}
            tone={effectiveViewMode === 'client' ? 'primary' : 'review'}
            size="md"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-label text-[13px] leading-[18px] font-medium text-on-surface truncate">
              {effectiveViewMode === 'client' ? userName : 'Vanguard Admin'}
            </span>
            <span className="text-[12px] leading-4 font-medium tracking-[0.2px] text-on-surface-muted truncate">
              {effectiveViewMode === 'client' ? clientRoleLabel : 'Super Admin · All Clients'}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:flex shrink-0 sticky top-0 h-screen">{sidebarContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            className="fixed inset-0 bg-on-surface/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
