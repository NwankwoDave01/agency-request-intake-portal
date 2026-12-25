import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { loadCompanyMembers } from '../../services/firestoreService';
import type {
  Company,
  CompanyMember,
  CompanyPlan,
  CompanyRole,
  PortalRequest,
} from '../../types/portal';
import { Avatar } from '../ui/Badges';

interface ClientsTeamsViewProps {
  isSuperAdmin: boolean;
  currentUid: string;
  companies: Company[];
  activeCompany: Company | null;
  currentUserCompanyRole: CompanyRole | null;
  requests: PortalRequest[];
  onCreateCompany: (name: string, plan: CompanyPlan) => Promise<void>;
  onRegenerateInvite: (company: Company) => Promise<void>;
  onUpdatePlan: (companyId: string, plan: CompanyPlan) => Promise<void>;
  onRemoveMember: (companyId: string, memberUid: string) => Promise<void>;
  onViewCompanyRequests: (companyId: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ClientsTeamsView({
  isSuperAdmin,
  currentUid,
  companies,
  activeCompany,
  currentUserCompanyRole,
  requests,
  onCreateCompany,
  onRegenerateInvite,
  onUpdatePlan,
  onRemoveMember,
  onViewCompanyRequests,
}: ClientsTeamsViewProps) {
  const [newName, setNewName] = useState('');
  const [newPlan, setNewPlan] = useState<CompanyPlan>('Retainer');
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [membersByCompany, setMembersByCompany] = useState<Record<string, CompanyMember[]>>({});
  const [loadingMembers, setLoadingMembers] = useState<Record<string, boolean>>({});
  const [expandedCompanyId, setExpandedCompanyId] = useState<string | null>(
    activeCompany?.id ?? companies[0]?.id ?? null,
  );

  const visibleCompanies = isSuperAdmin
    ? companies
    : activeCompany
      ? [activeCompany]
      : [];

  useEffect(() => {
    const targetId = isSuperAdmin ? expandedCompanyId : activeCompany?.id ?? null;
    if (!targetId) return;
    if (membersByCompany[targetId]) return;

    let cancelled = false;
    setLoadingMembers((prev) => ({ ...prev, [targetId]: true }));
    loadCompanyMembers(targetId)
      .then((list) => {
        if (!cancelled) {
          setMembersByCompany((prev) => ({ ...prev, [targetId]: list }));
        }
      })
      .catch((err) => {
        console.error('Failed loading members:', err);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingMembers((prev) => ({ ...prev, [targetId]: false }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isSuperAdmin, expandedCompanyId, activeCompany?.id, membersByCompany]);

  const handleCopyCode = async (company: Company) => {
    try {
      await navigator.clipboard.writeText(company.inviteCode);
      setCopiedId(company.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === company.id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2 || creating) return;
    setCreating(true);
    try {
      await onCreateCompany(newName.trim(), newPlan);
      setNewName('');
    } finally {
      setCreating(false);
    }
  };

  const handleRemove = async (companyId: string, memberUid: string) => {
    await onRemoveMember(companyId, memberUid);
    setMembersByCompany((prev) => ({
      ...prev,
      [companyId]: (prev[companyId] ?? []).filter((m) => m.uid !== memberUid),
    }));
  };

  return (
    <main className="flex-1 p-4 sm:p-8 max-w-[1200px] w-full mx-auto flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.5px] text-on-surface">
            {isSuperAdmin ? 'Client Companies & Teams' : 'Team & Invite Code'}
          </h2>
          <p className="text-[14px] text-on-surface-secondary mt-0.5">
            {isSuperAdmin
              ? 'Provision client workspaces, share private invite codes, and manage teammate access across every company.'
              : 'Share your private invite code with coworkers so your entire company collaborates inside one isolated workspace.'}
          </p>
        </div>

        {isSuperAdmin && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-status-review-bg text-status-review-text text-[12px] font-medium w-fit">
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Super Admin</span>
          </span>
        )}
      </div>

      {/* Super Admin: Create New Client Company */}
      {isSuperAdmin && (
        <form
          onSubmit={(e) => void handleCreateSubmit(e)}
          className="bg-surface-card border border-outline rounded-md shadow-sm p-5 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1 flex flex-col gap-1.5">
            <label htmlFor="new-company-name" className="text-[13px] font-medium text-on-surface">
              Add Client Company
            </label>
            <input
              id="new-company-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Northwind Logistics"
              className="w-full px-3.5 py-2 bg-surface-card border border-outline rounded text-[14px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div className="sm:w-44 flex flex-col gap-1.5">
            <label htmlFor="new-company-plan" className="text-[13px] font-medium text-on-surface">
              Plan
            </label>
            <select
              id="new-company-plan"
              value={newPlan}
              onChange={(e) => setNewPlan(e.target.value as CompanyPlan)}
              className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
            >
              <option value="Retainer">Retainer</option>
              <option value="Growth">Growth</option>
              <option value="Enterprise">Enterprise</option>
              <option value="Trial">Trial</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={newName.trim().length < 2 || creating}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary text-[13px] font-medium hover:bg-primary-hover disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer h-[38px]"
          >
            {creating ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Create Client</span>
          </button>
        </form>
      )}

      {/* Company Cards */}
      {visibleCompanies.length === 0 ? (
        <div className="bg-surface-card border border-outline rounded-md shadow-sm p-12 text-center">
          <Building2 className="w-8 h-8 text-on-surface-muted mx-auto mb-3" aria-hidden="true" />
          <h3 className="font-headline text-[15px] font-semibold text-on-surface">
            No client companies yet
          </h3>
          <p className="text-[13px] text-on-surface-muted mt-1">
            Create your first client company above to generate an invite code and begin tracking requests.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visibleCompanies.map((company) => {
            const companyReqs = requests.filter((r) => r.companyId === company.id);
            const activeReqs = companyReqs.filter((r) => r.status !== 'done').length;
            const members = membersByCompany[company.id] ?? [];
            const isLoadingList = Boolean(loadingMembers[company.id]);
            const canManage = isSuperAdmin || currentUserCompanyRole === 'owner' || company.ownerId === currentUid;
            const isExpanded = !isSuperAdmin || expandedCompanyId === company.id;

            return (
              <section
                key={company.id}
                className="bg-surface-card border border-outline rounded-md shadow-sm overflow-hidden"
              >
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded bg-primary-tint text-primary flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-headline text-[16px] font-semibold text-on-surface truncate">
                          {company.name}
                        </h3>
                        <span className="text-[12px] text-on-surface-muted">
                          {company.plan} · {activeReqs} active / {companyReqs.length} total requests
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-on-surface-secondary">
                          <KeyRound className="w-3.5 h-3.5 text-on-surface-muted" aria-hidden="true" />
                          <span>Invite code:</span>
                          <code className="font-mono font-semibold text-on-surface bg-surface-subtle border border-outline px-2 py-0.5 rounded">
                            {company.inviteCode}
                          </code>
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(company)}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          {copiedId === company.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-status-done-text" aria-hidden="true" />
                              <span className="text-status-done-text">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => void onRegenerateInvite(company)}
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-on-surface-muted hover:text-on-surface cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" aria-hidden="true" />
                            <span>Rotate</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {isSuperAdmin && (
                      <select
                        value={company.plan}
                        onChange={(e) =>
                          void onUpdatePlan(company.id, e.target.value as CompanyPlan)
                        }
                        aria-label={`Plan for ${company.name}`}
                        className="py-1.5 pl-2.5 pr-7 bg-surface-card border border-outline rounded text-[12px] font-medium text-on-surface cursor-pointer"
                      >
                        <option value="Retainer">Retainer</option>
                        <option value="Growth">Growth</option>
                        <option value="Enterprise">Enterprise</option>
                        <option value="Trial">Trial</option>
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={() => onViewCompanyRequests(company.id)}
                      className="px-3 py-1.5 rounded border border-outline bg-surface-card text-[12px] font-medium text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer"
                    >
                      View Requests
                    </button>

                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCompanyId((prev) => (prev === company.id ? null : company.id))
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-subtle text-[12px] font-medium text-on-surface-secondary hover:text-on-surface transition-colors cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isExpanded ? 'Hide Team' : 'Team'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-outline bg-surface/60 px-5 py-4">
                    <h4 className="font-label text-[12px] font-medium text-on-surface-muted uppercase tracking-wider mb-3">
                      Workspace Members
                    </h4>
                    {isLoadingList ? (
                      <div className="inline-flex items-center gap-2 text-[13px] text-on-surface-muted">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        <span>Loading team members...</span>
                      </div>
                    ) : members.length === 0 ? (
                      <p className="text-[13px] text-on-surface-muted">
                        No client teammates have joined yet. Share invite code{' '}
                        <span className="font-mono font-medium text-on-surface">
                          {company.inviteCode}
                        </span>{' '}
                        to onboard them.
                      </p>
                    ) : (
                      <ul className="divide-y divide-outline bg-surface-card border border-outline rounded">
                        {members.map((m) => (
                          <li
                            key={m.uid}
                            className="px-4 py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar
                                initials={getInitials(m.displayName)}
                                tone={m.role === 'owner' ? 'primary' : 'new'}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-on-surface truncate">
                                  {m.displayName}
                                  {m.uid === currentUid && (
                                    <span className="text-on-surface-muted font-normal"> (You)</span>
                                  )}
                                </p>
                                <p className="text-[12px] text-on-surface-muted truncate">
                                  {m.email} · {m.role === 'owner' ? 'Owner' : 'Member'}
                                </p>
                              </div>
                            </div>

                            {canManage && m.uid !== currentUid && m.role !== 'owner' && (
                              <button
                                type="button"
                                onClick={() => void handleRemove(company.id, m.uid)}
                                aria-label={`Remove ${m.displayName}`}
                                className="p-1.5 rounded text-on-surface-muted hover:text-status-urgent-text hover:bg-status-urgent-bg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
