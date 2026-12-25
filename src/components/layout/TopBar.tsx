import { useEffect, useRef, useState } from 'react';
import { Database, LogOut, Menu, Plus, SwitchCamera } from 'lucide-react';
import type { AppPage, ViewMode } from '../../types/portal';

interface TopBarProps {
  activePage: AppPage;
  viewMode: ViewMode;
  isSuperAdmin: boolean;
  selectedRequestId?: string;
  workspaceLabel: string;
  userName: string;
  userEmail: string;
  userInitials: string;
  showLoadSamples: boolean;
  onNewRequest: () => void;
  onOpenMobileMenu: () => void;
  onViewModeChange: (mode: ViewMode) => void;
  onLoadSamples: () => void;
  onSignOut: () => void;
}

const PAGE_LABELS: Record<AppPage, { section: string; sub: string }> = {
  dashboard: { section: 'Client Portal', sub: 'Company Workspace' },
  'new-request': { section: 'Client Portal', sub: 'New Request Intake' },
  'request-detail': { section: 'Request Detail', sub: 'Activity & Deliverables' },
  'triage-board': { section: 'Agency Workspace', sub: 'Triage Board' },
  clients: { section: 'Clients & Teams', sub: 'Access & Invites' },
  assistant: { section: 'AI Assistant', sub: 'Gemini Multi-Turn Chat' },
};

export function TopBar({
  activePage,
  viewMode,
  isSuperAdmin,
  selectedRequestId,
  workspaceLabel,
  userName,
  userEmail,
  userInitials,
  showLoadSamples,
  onNewRequest,
  onOpenMobileMenu,
  onViewModeChange,
  onLoadSamples,
  onSignOut,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const labels = PAGE_LABELS[activePage];
  const sectionLabel =
    activePage === 'clients'
      ? isSuperAdmin
        ? 'Clients & Teams'
        : 'Team & Invite'
      : isSuperAdmin && viewMode === 'agency' && activePage === 'dashboard'
        ? 'Agency Portal'
        : labels.section;
  const subLabel =
    activePage === 'request-detail' && selectedRequestId
      ? selectedRequestId
      : activePage === 'dashboard'
        ? workspaceLabel
        : activePage === 'clients'
          ? isSuperAdmin
            ? 'All Client Companies'
            : workspaceLabel
          : labels.sub;

  return (
    <header className="h-16 bg-surface-card border-b border-outline px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded text-on-surface-secondary hover:text-on-surface hover:bg-surface-subtle transition-colors"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <h1 className="font-headline text-[18px] leading-[26px] font-semibold tracking-[-0.25px] text-on-surface whitespace-nowrap shrink-0">
          {sectionLabel}
        </h1>
        <span className="text-outline-strong hidden sm:inline" aria-hidden="true">
          /
        </span>
        <span
          className={`hidden sm:inline text-[14px] leading-5 text-on-surface-secondary truncate ${
            activePage === 'request-detail' ? 'font-mono text-[13px]' : ''
          }`}
        >
          {subLabel}
        </span>
      </div>

      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <button
          type="button"
          onClick={onNewRequest}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded bg-primary text-on-primary font-label text-[13px] leading-[18px] font-medium hover:bg-primary-hover transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
          <span className="hidden sm:inline">Submit New Request</span>
          <span className="sm:hidden">New</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            title={userName}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="w-8 h-8 rounded-full bg-surface-subtle border border-outline flex items-center justify-center font-label text-[12px] leading-4 font-medium text-on-surface hover:border-outline-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            {userInitials}
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 bg-surface-card border border-outline rounded-md shadow-lg py-1.5 z-30 animate-slide-up"
            >
              <div className="px-3.5 py-2 border-b border-outline">
                <p className="text-[13px] font-medium text-on-surface truncate">{userName}</p>
                <p className="text-[12px] text-on-surface-muted truncate">{userEmail}</p>
              </div>

              {isSuperAdmin && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onViewModeChange(viewMode === 'client' ? 'agency' : 'client');
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13px] text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <SwitchCamera className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Switch to {viewMode === 'client' ? 'Agency View' : 'Client View'}
                  </span>
                </button>
              )}

              {showLoadSamples && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onLoadSamples();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13px] text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Load 6 sample requests</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onSignOut();
                }}
                className="w-full px-3.5 py-2 text-left text-[13px] text-status-urgent-text hover:bg-status-urgent-bg flex items-center gap-2 transition-colors cursor-pointer border-t border-outline mt-1"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
