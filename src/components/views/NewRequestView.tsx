import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Link2,
  Paperclip,
  Plus,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CLIENT_USER,
  formatActivityTimestamp,
  formatShortDate,
  TEAM_MEMBERS,
} from '../../data/seedData';
import type {
  Company,
  DeliverableItem,
  PortalRequest,
  ReferenceLink,
  RequestCategory,
  RequestPriority,
} from '../../types/portal';
import { CATEGORY_LIST, PRIORITY_META } from '../ui/Badges';

interface NewRequestViewProps {
  nextIdNumber: number;
  workspaceLabel?: string;
  isSuperAdmin?: boolean;
  companies?: Company[];
  defaultCompanyId?: string | null;
  onCancel: () => void;
  onCreate: (request: PortalRequest) => void;
}

const LANE_ESTIMATES: Record<RequestCategory, { lead: string; hours: number; note: string }> = {
  Design: { lead: 'Marcus R.', hours: 10, note: 'Product Design & Design Systems' },
  Dev: { lead: 'Devon L.', hours: 12, note: 'Full-Stack Engineering & QA' },
  Strategy: { lead: 'Sora K.', hours: 8, note: 'Messaging, Positioning & Research' },
  Ops: { lead: 'Priya N.', hours: 6, note: 'Analytics, Automation & Workspace Ops' },
};

const QUICK_DELIVERABLE_SUGGESTIONS: Record<RequestCategory, string[]> = {
  Design: ['Desktop & mobile Figma frames', 'Interactive prototype link', 'Empty & error states'],
  Dev: ['PR with unit tests', 'Staging deploy for QA', 'Migration or rollback notes'],
  Strategy: ['Messaging brief document', 'Stakeholder summary deck', 'Competitive proof points'],
  Ops: ['Updated workflow documentation', 'Permission audit checklist', 'Verification summary'],
};

function getDefaultDueDate(priority: RequestPriority): string {
  const date = new Date('2026-12-25T12:00:00Z');
  const daysToAdd = priority === 'urgent' ? 2 : priority === 'normal' ? 5 : 10;
  date.setUTCDate(date.getUTCDate() + daysToAdd);
  return date.toISOString().split('T')[0];
}

export function NewRequestView({
  nextIdNumber,
  workspaceLabel = 'Client Workspace',
  isSuperAdmin = false,
  companies = [],
  defaultCompanyId = null,
  onCancel,
  onCreate,
}: NewRequestViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RequestCategory>('Design');
  const [priority, setPriority] = useState<RequestPriority>('normal');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    defaultCompanyId ?? companies[0]?.id ?? '',
  );
  const [dueDateInput, setDueDateInput] = useState(getDefaultDueDate('normal'));
  const [summary, setSummary] = useState('');
  const [deliverables, setDeliverables] = useState<string[]>([
    'Desktop & mobile Figma frames',
    'Interactive prototype link',
  ]);
  const [deliverableDraft, setDeliverableDraft] = useState('');
  const [links, setLinks] = useState<{ label: string; url: string }[]>([]);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [attachments, setAttachments] = useState<{ id: string; name: string; size: string }[]>([]);
  const [attachmentDraft, setAttachmentDraft] = useState('');
  const [autoAssign, setAutoAssign] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lane = LANE_ESTIMATES[category];
  const estimatedHours =
    priority === 'urgent' ? Math.max(4, lane.hours - 2) : lane.hours + (priority === 'low' ? 2 : 0);

  const handleCategoryChange = (next: RequestCategory) => {
    setCategory(next);
  };

  const handlePriorityChange = (next: RequestPriority) => {
    setPriority(next);
    setDueDateInput(getDefaultDueDate(next));
  };

  const handleAddDeliverable = () => {
    const value = deliverableDraft.trim();
    if (!value) return;
    setDeliverables((prev) => [...prev, value]);
    setDeliverableDraft('');
  };

  const handleAddLink = () => {
    const rawUrl = linkUrl.trim();
    if (!rawUrl) return;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const label = linkLabel.trim() || normalizedUrl.replace(/^https?:\/\//i, '').split('/')[0];
    setLinks((prev) => [...prev, { label, url: normalizedUrl }]);
    setLinkLabel('');
    setLinkUrl('');
  };

  const handleAddAttachment = () => {
    const name = attachmentDraft.trim();
    if (!name) return;
    setAttachments((prev) => [
      ...prev,
      { id: `att-${Date.now()}`, name, size: '320 KB' },
    ]);
    setAttachmentDraft('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      setError('Please enter a clear request title (at least 4 characters).');
      return;
    }
    if (summary.trim().length < 12) {
      setError('Please share a brief scope summary so the team can triage quickly.');
      return;
    }
    setError(null);

    const now = new Date();
    const requestId = `REQ-${nextIdNumber}`;
    const parsedDue = dueDateInput ? new Date(`${dueDateInput}T12:00:00Z`) : now;

    const assignedMember = autoAssign
      ? TEAM_MEMBERS.find((m) => m.shortName === lane.lead)
      : undefined;

    const finalDeliverables: DeliverableItem[] = deliverables.map((label, idx) => ({
      id: `d-${nextIdNumber}-${idx + 1}`,
      label,
      completed: false,
    }));

    const finalLinks: ReferenceLink[] = links.map((l, idx) => {
      const lower = l.url.toLowerCase();
      const kind: ReferenceLink['kind'] = lower.includes('figma')
        ? 'Figma'
        : lower.includes('github')
          ? 'GitHub'
          : lower.includes('loom')
            ? 'Video'
            : lower.includes('docs.google') || lower.includes('notion')
              ? 'Document'
              : 'Link';
      return {
        id: `l-${nextIdNumber}-${idx + 1}`,
        label: l.label,
        url: l.url,
        kind,
      };
    });

    const targetCompany = isSuperAdmin
      ? companies.find((c) => c.id === selectedCompanyId) ?? companies[0]
      : undefined;

    const newRequest: PortalRequest = {
      id: requestId,
      ...(targetCompany
        ? { companyId: targetCompany.id, companyName: targetCompany.name }
        : {}),
      title: title.trim(),
      category,
      priority,
      status: 'new',
      assigneeId: assignedMember ? assignedMember.id : null,
      createdAt: formatShortDate(now),
      updatedAt: formatShortDate(now),
      updatedTimestamp: now.getTime(),
      dueDate: formatShortDate(parsedDue),
      estimatedHours,
      summary: summary.trim(),
      deliverables: finalDeliverables,
      links: finalLinks,
      attachments,
      activity: [
        {
          id: `act-${nextIdNumber}-1`,
          authorId: CLIENT_USER.id,
          authorName: CLIENT_USER.name,
          authorInitials: CLIENT_USER.initials,
          authorRole: 'Client',
          avatarTone: 'primary',
          timestamp: formatActivityTimestamp(now),
          type: 'created',
          message: `Submitted request under ${category} with ${PRIORITY_META[priority].label} priority.${
            assignedMember ? ` Routed directly to ${assignedMember.shortName}.` : ' Queued for agency triage.'
          }`,
        },
      ],
    };

    onCreate(newRequest);
  };

  return (
    <main className="flex-1 p-4 sm:p-8 max-w-[1200px] w-full mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-on-surface-secondary hover:text-primary transition-colors w-fit cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.5px] text-on-surface mt-1">
            Submit New Request
          </h2>
          <p className="text-[14px] text-on-surface-secondary">
            Capture scope, deliverables, and reference links so Vanguard Studio can triage without back-and-forth.
          </p>
        </div>
        <span className="hidden sm:inline font-mono text-[12px] font-medium text-on-surface-muted bg-surface-subtle border border-outline px-2.5 py-1 rounded">
          Next ID: REQ-{nextIdNumber}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Intake Form */}
        <div className="lg:col-span-8 bg-surface-card border border-outline rounded-md shadow-sm p-6 flex flex-col gap-6">
          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded bg-status-urgent-bg text-status-urgent-text text-[13px] font-medium border border-status-urgent-text/15"
            >
              {error}
            </div>
          )}

          {isSuperAdmin && companies.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-company" className="text-[13px] font-medium text-on-surface">
                Client Company <span className="text-status-urgent-text">*</span>
              </label>
              <select
                id="req-company"
                value={selectedCompanyId || companies[0]?.id || ''}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.plan})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="req-title" className="text-[13px] font-medium text-on-surface">
              Request Title <span className="text-status-urgent-text">*</span>
            </label>
            <input
              id="req-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Enterprise Security Trust Center Page"
              className="w-full px-3.5 py-2.5 bg-surface-card border border-outline rounded text-[14px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Category + Priority + Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-category" className="text-[13px] font-medium text-on-surface">
                Category
              </label>
              <select
                id="req-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as RequestCategory)}
                className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-priority" className="text-[13px] font-medium text-on-surface">
                Priority
              </label>
              <select
                id="req-priority"
                value={priority}
                onChange={(e) => handlePriorityChange(e.target.value as RequestPriority)}
                className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
              >
                <option value="low">Low — Backlog</option>
                <option value="normal">Normal — Standard SLA</option>
                <option value="urgent">Urgent — 24h Triage</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-due" className="text-[13px] font-medium text-on-surface">
                Target Due Date
              </label>
              <input
                id="req-due"
                type="date"
                value={dueDateInput}
                onChange={(e) => setDueDateInput(e.target.value)}
                className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary tabular-nums"
              />
            </div>
          </div>

          {/* Scope Summary */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="req-summary" className="text-[13px] font-medium text-on-surface">
              Project Brief &amp; Context <span className="text-status-urgent-text">*</span>
            </label>
            <textarea
              id="req-summary"
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Outline the goal, target audience, constraints, and what success looks like..."
              className="w-full px-3.5 py-2.5 bg-surface-card border border-outline rounded text-[14px] leading-relaxed text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y"
            />
          </div>

          {/* Deliverables Checklist */}
          <div className="flex flex-col gap-2.5 pt-2 border-t border-outline">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="req-deliverable" className="text-[13px] font-medium text-on-surface">
                Expected Deliverables
              </label>
              <span className="text-[12px] text-on-surface-muted tabular-nums">
                {deliverables.length} added
              </span>
            </div>

            {deliverables.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {deliverables.map((item, index) => (
                  <li
                    key={`${item}-${index}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-surface rounded border border-outline text-[13px] text-on-surface"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Check className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                      <span className="truncate">{item}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDeliverables((prev) => prev.filter((_, i) => i !== index))
                      }
                      aria-label={`Remove ${item}`}
                      className="text-on-surface-placeholder hover:text-status-urgent-text transition-colors p-0.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex gap-2">
              <input
                id="req-deliverable"
                type="text"
                value={deliverableDraft}
                onChange={(e) => setDeliverableDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDeliverable();
                  }
                }}
                placeholder="Add a deliverable item..."
                className="flex-1 px-3 py-2 bg-surface-card border border-outline rounded text-[13px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <button
                type="button"
                onClick={handleAddDeliverable}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded border border-outline bg-surface-card text-[13px] font-medium text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[12px] text-on-surface-muted">
              <span>Quick add:</span>
              {QUICK_DELIVERABLE_SUGGESTIONS[category].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    if (!deliverables.includes(suggestion)) {
                      setDeliverables((prev) => [...prev, suggestion]);
                    }
                  }}
                  className="text-primary hover:underline cursor-pointer"
                >
                  + {suggestion}
                </button>
              ))}
            </div>
          </div>

          {/* Reference Links */}
          <div className="flex flex-col gap-2.5 pt-2 border-t border-outline">
            <span className="text-[13px] font-medium text-on-surface flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-on-surface-muted" aria-hidden="true" />
              <span>Reference Links</span>
            </span>

            {links.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {links.map((l, idx) => (
                  <li
                    key={`${l.url}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-surface rounded border border-outline text-[13px]"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-medium text-on-surface truncate">{l.label}</span>
                      <span className="text-[12px] text-on-surface-muted truncate">{l.url}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLinks((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove link ${l.label}`}
                      className="text-on-surface-placeholder hover:text-status-urgent-text p-0.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Label (e.g., Figma file)"
                aria-label="Reference link label"
                className="sm:col-span-4 px-3 py-2 bg-surface-card border border-outline rounded text-[13px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddLink();
                  }
                }}
                placeholder="https://figma.com/file/..."
                aria-label="Reference link URL"
                className="sm:col-span-6 px-3 py-2 bg-surface-card border border-outline rounded text-[13px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <button
                type="button"
                onClick={handleAddLink}
                className="sm:col-span-2 px-3 py-2 rounded border border-outline bg-surface-card text-[13px] font-medium text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer"
              >
                Add Link
              </button>
            </div>
          </div>

          {/* Attachments metadata */}
          <div className="flex flex-col gap-2.5 pt-2 border-t border-outline">
            <span className="text-[13px] font-medium text-on-surface flex items-center gap-1.5">
              <Paperclip className="w-4 h-4 text-on-surface-muted" aria-hidden="true" />
              <span>Supporting Specs / Files</span>
            </span>

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachments.map((att) => (
                  <span
                    key={att.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-surface-subtle border border-outline text-[12px] text-on-surface"
                  >
                    <Paperclip className="w-3 h-3 text-on-surface-muted" aria-hidden="true" />
                    <span>{att.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                      }
                      aria-label={`Remove ${att.name}`}
                      className="text-on-surface-placeholder hover:text-status-urgent-text cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={attachmentDraft}
                onChange={(e) => setAttachmentDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddAttachment();
                  }
                }}
                placeholder="Spec filename (e.g., q1-requirements.pdf)"
                aria-label="Attachment filename"
                className="flex-1 px-3 py-2 bg-surface-card border border-outline rounded text-[13px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <button
                type="button"
                onClick={handleAddAttachment}
                className="px-3.5 py-2 rounded border border-outline bg-surface-card text-[13px] font-medium text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
              >
                Attach
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded border border-outline bg-surface-card text-[13px] font-medium text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 rounded bg-primary text-on-primary text-[13px] font-medium hover:bg-primary-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Submit Request</span>
            </button>
          </div>
        </div>

        {/* Intake Summary Sidebar */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-surface-card border border-outline rounded-md shadow-sm p-5 flex flex-col gap-4">
            <h3 className="font-headline text-[15px] font-semibold text-on-surface">
              Intake Summary
            </h3>

            <dl className="flex flex-col gap-3 text-[13px]">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline">
                <dt className="text-on-surface-muted flex items-center gap-1.5">
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>SLA Window</span>
                </dt>
                <dd className="text-right font-medium text-on-surface">
                  {PRIORITY_META[priority].sla.replace('Target turnaround: ', '')}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline">
                <dt className="text-on-surface-muted flex items-center gap-1.5">
                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Suggested Lane</span>
                </dt>
                <dd className="text-right">
                  <span className="font-medium text-on-surface block">{lane.lead}</span>
                  <span className="text-[12px] text-on-surface-muted">{lane.note}</span>
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline">
                <dt className="text-on-surface-muted flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Est. Effort</span>
                </dt>
                <dd className="font-medium text-on-surface tabular-nums">~{estimatedHours} hrs</dd>
              </div>
            </dl>

            <label className="flex items-start gap-2.5 text-[13px] text-on-surface-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoAssign}
                onChange={(e) => setAutoAssign(e.target.checked)}
                className="mt-0.5 rounded border-outline-strong text-primary focus:ring-primary"
              />
              <span>
                Route directly to <strong className="font-medium text-on-surface">{lane.lead}</strong> instead of general triage queue
              </span>
            </label>

            <div className="pt-3 border-t border-outline text-[12px] leading-relaxed text-on-surface-muted">
              Included under your <span className="text-on-surface font-medium">{workspaceLabel}</span> retainer plan. Requests submitted before 3:00 PM local time enter same-day triage.
            </div>
          </div>
        </aside>
      </form>
    </main>
  );
}
