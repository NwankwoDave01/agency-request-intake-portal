import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
} from 'lucide-react';
import type { CompanyPlan } from '../../types/portal';

interface WorkspaceOnboardingProps {
  userName: string;
  userEmail: string;
  onCreateCompany: (name: string, plan: CompanyPlan) => Promise<void>;
  onJoinCompany: (inviteCode: string) => Promise<void>;
  onSignOut: () => void;
}

export function WorkspaceOnboarding({
  userName,
  userEmail,
  onCreateCompany,
  onJoinCompany,
  onSignOut,
}: WorkspaceOnboardingProps) {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [companyName, setCompanyName] = useState('');
  const [plan, setPlan] = useState<CompanyPlan>('Retainer');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (companyName.trim().length < 2) {
      setError('Please enter your company or team name (at least 2 characters).');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onCreateCompany(companyName.trim(), plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create company workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (inviteCode.trim().length < 6) {
      setError('Enter the invite code shared by your workspace owner or agency.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onJoinCompany(inviteCode.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join workspace with that code.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[480px] bg-surface-card border border-outline rounded-md shadow-sm p-8 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-primary flex items-center justify-center text-on-primary shrink-0">
              <Layers className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-headline text-[18px] leading-tight font-semibold text-on-surface">
                Set up your company workspace
              </h1>
              <p className="text-[12px] text-on-surface-muted truncate">
                Signed in as {userName} ({userEmail})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 rounded text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Workspace onboarding option"
          className="grid grid-cols-2 gap-1 p-1 bg-surface-subtle rounded"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'create'}
            onClick={() => {
              setTab('create');
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-sm text-[13px] font-medium transition-colors cursor-pointer ${
              tab === 'create'
                ? 'bg-surface-card text-on-surface shadow-sm'
                : 'text-on-surface-secondary hover:text-on-surface'
            }`}
          >
            <Building2 className="w-4 h-4" aria-hidden="true" />
            <span>Create Company</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'join'}
            onClick={() => {
              setTab('join');
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-sm text-[13px] font-medium transition-colors cursor-pointer ${
              tab === 'join'
                ? 'bg-surface-card text-on-surface shadow-sm'
                : 'text-on-surface-secondary hover:text-on-surface'
            }`}
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>Join with Code</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-2.5 rounded bg-status-urgent-bg border border-status-urgent-text/15 text-[13px] text-status-urgent-text"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="leading-snug">{error}</span>
          </div>
        )}

        {tab === 'create' ? (
          <form onSubmit={(e) => void handleCreate(e)} className="flex flex-col gap-4">
            <p className="text-[13px] text-on-surface-secondary leading-relaxed">
              Create a private workspace for your company. You will get an invite code so coworkers can collaborate on the same requests and deliverable sign-offs.
            </p>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onboard-company" className="text-[13px] font-medium text-on-surface">
                Company Name
              </label>
              <input
                id="onboard-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Acme Corp"
                className="w-full px-3.5 py-2.5 bg-surface-card border border-outline rounded text-[14px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onboard-plan" className="text-[13px] font-medium text-on-surface">
                Workspace Plan
              </label>
              <select
                id="onboard-plan"
                value={plan}
                onChange={(e) => setPlan(e.target.value as CompanyPlan)}
                className="w-full px-3 py-2.5 bg-surface-card border border-outline rounded text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
              >
                <option value="Retainer">Retainer</option>
                <option value="Growth">Growth</option>
                <option value="Enterprise">Enterprise</option>
                <option value="Trial">Trial</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary text-[14px] font-medium hover:bg-primary-hover transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'Creating workspace...' : 'Create Workspace'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleJoin(e)} className="flex flex-col gap-4">
            <p className="text-[13px] text-on-surface-secondary leading-relaxed">
              Enter the invite code shared by your company owner or Vanguard Studio to join your team&apos;s shared portal.
            </p>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onboard-code" className="text-[13px] font-medium text-on-surface">
                Company Invite Code
              </label>
              <input
                id="onboard-code"
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="e.g., ACME-7K2P"
                className="w-full px-3.5 py-2.5 bg-surface-card border border-outline rounded text-[14px] font-mono tracking-wide text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary text-[14px] font-medium hover:bg-primary-hover transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'Joining workspace...' : 'Join Company Workspace'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
