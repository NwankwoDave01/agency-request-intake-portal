import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Link2,
  MessageSquare,
  Paperclip,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react';
import { CLIENT_USER, getMemberById, TEAM_MEMBERS } from '../../data/seedData';
import type {
  PortalRequest,
  RequestCategory,
  RequestPriority,
  RequestStatus,
  ViewMode,
} from '../../types/portal';
import {
  Avatar,
  CATEGORY_LIST,
  CategoryBadge,
  PriorityIndicator,
  STATUS_META,
  StatusBadge,
} from '../ui/Badges';

interface RequestDetailViewProps {
  request: PortalRequest;
  allRequests: PortalRequest[];
  viewMode: ViewMode;
  userDisplayName?: string;
  onBack: () => void;
  onSelectRequest: (docId: string) => void;
  onUpdateStatus: (docId: string, status: RequestStatus, note?: string) => void;
  onUpdatePriority: (docId: string, priority: RequestPriority) => void;
  onUpdateCategory: (docId: string, category: RequestCategory) => void;
  onAssign: (docId: string, assigneeId: string | null) => void;
  onToggleDeliverable: (docId: string, deliverableId: string) => void;
  onAddComment: (docId: string, message: string, authorId: string) => void;
  onApprove: (docId: string) => void;
  onRequestRevisions: (docId: string, feedback: string) => void;
  onDelete: (docId: string) => void;
}

const STATUS_OPTIONS: RequestStatus[] = ['new', 'progress', 'review', 'done'];
const PRIORITY_OPTIONS: RequestPriority[] = ['low', 'normal', 'urgent'];

export function RequestDetailView({
  request,
  allRequests,
  viewMode,
  userDisplayName,
  onBack,
  onSelectRequest,
  onUpdateStatus,
  onUpdatePriority,
  onUpdateCategory,
  onAssign,
  onToggleDeliverable,
  onAddComment,
  onApprove,
  onRequestRevisions,
  onDelete,
}: RequestDetailViewProps) {
  const [commentText, setCommentText] = useState('');
  const [replyAsId, setReplyAsId] = useState<string>(request.assigneeId ?? TEAM_MEMBERS[0].id);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revisionText, setRevisionText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const reqKey = request.docId ?? request.id;
  const member = getMemberById(request.assigneeId);
  const completedCount = request.deliverables.filter((d) => d.completed).length;
  const totalDeliverables = request.deliverables.length;
  const progressPct =
    totalDeliverables > 0 ? Math.round((completedCount / totalDeliverables) * 100) : 0;

  const handleCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onAddComment(
      reqKey,
      trimmed,
      viewMode === 'client' ? CLIENT_USER.id : replyAsId,
    );
    setCommentText('');
  };

  const handleRevisionSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = revisionText.trim();
    if (!trimmed) return;
    onRequestRevisions(reqKey, trimmed);
    setRevisionText('');
    setRevisionOpen(false);
  };

  return (
    <main className="flex-1 p-4 sm:p-8 max-w-[1200px] w-full mx-auto flex flex-col gap-6">
      {/* Top action strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-on-surface-secondary hover:text-primary transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{viewMode === 'agency' ? 'Back to Triage Board' : 'Back to Dashboard'}</span>
        </button>

        <div className="flex items-center gap-2">
          <label htmlFor="req-switcher" className="text-[12px] text-on-surface-muted hidden sm:inline">
            Switch request:
          </label>
          <select
            id="req-switcher"
            value={reqKey}
            onChange={(e) => {
              onSelectRequest(e.target.value);
              setRevisionOpen(false);
              setConfirmDelete(false);
            }}
            className="max-w-[260px] py-1.5 pl-2.5 pr-7 bg-surface-card border border-outline rounded text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
          >
            {allRequests.map((item) => (
              <option key={item.docId ?? item.id} value={item.docId ?? item.id}>
                {item.id} — {item.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Review Decision Banner */}
      {request.status === 'review' && (
        <section
          aria-label="Deliverable review action"
          className="bg-status-review-bg border border-status-review-text/20 rounded-md p-5 flex flex-col gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[15px] font-semibold text-status-review-text">
                {viewMode === 'client'
                  ? 'Ready for your review and sign-off'
                  : 'Awaiting client sign-off'}
              </h2>
              <p className="text-[13px] text-on-surface-secondary">
                Inspect the deliverables and reference links below, then approve to mark completed or send revision notes back to the team.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setRevisionOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-strong bg-surface-card text-[13px] font-medium text-on-surface hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Request Revisions</span>
              </button>
              <button
                type="button"
                onClick={() => onApprove(reqKey)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-status-done-text text-white text-[13px] font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Approve Deliverable</span>
              </button>
            </div>
          </div>

          {revisionOpen && (
            <form
              onSubmit={handleRevisionSubmit}
              className="pt-3 border-t border-status-review-text/15 flex flex-col gap-2.5"
            >
              <label htmlFor="revision-feedback" className="text-[13px] font-medium text-on-surface">
                Revision feedback
              </label>
              <textarea
                id="revision-feedback"
                rows={2}
                value={revisionText}
                onChange={(e) => setRevisionText(e.target.value)}
                placeholder="Describe what needs adjustment so we can jump right back in..."
                className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[13px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRevisionOpen(false)}
                  className="px-3 py-1.5 rounded text-[13px] text-on-surface-secondary hover:text-on-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded bg-primary text-white text-[13px] font-medium hover:bg-primary-hover transition-colors cursor-pointer"
                >
                  Send Revisions
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Overview, Deliverables, Links, Activity */}
        <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          {/* Brief Card */}
          <article className="bg-surface-card border border-outline rounded-md shadow-sm p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[12px] font-medium text-on-surface-muted">
                  {request.id}
                </span>
                <span className="text-outline-strong" aria-hidden="true">·</span>
                <CategoryBadge category={request.category} />
                <StatusBadge status={request.status} />
              </div>
              <h2 className="font-headline text-[22px] sm:text-[24px] leading-8 font-semibold tracking-[-0.5px] text-on-surface">
                {request.title}
              </h2>
            </div>

            <div className="pt-4 border-t border-outline">
              <h3 className="font-label text-[12px] font-medium text-on-surface-muted uppercase tracking-wider mb-2">
                Request Brief
              </h3>
              <p className="text-[14px] leading-6 text-on-surface-secondary">{request.summary}</p>
            </div>

            {/* Deliverables */}
            <div className="pt-4 border-t border-outline flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-label text-[12px] font-medium text-on-surface-muted uppercase tracking-wider">
                  Deliverables
                </h3>
                <span className="text-[12px] text-on-surface-muted tabular-nums">
                  {completedCount}/{totalDeliverables} complete ({progressPct}%)
                </span>
              </div>

              {totalDeliverables > 0 && (
                <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      progressPct === 100 ? 'bg-status-done-text' : 'bg-primary'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}

              {request.deliverables.length === 0 ? (
                <p className="text-[13px] text-on-surface-muted">No checklist items listed for this request.</p>
              ) : (
                <ul className="divide-y divide-outline border border-outline rounded">
                  {request.deliverables.map((item) => (
                    <li key={item.id}>
                      <label className="flex items-start gap-3 px-3.5 py-2.5 text-[13px] hover:bg-surface transition-colors cursor-pointer select-none">
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            item.completed
                              ? 'bg-primary border-primary text-white'
                              : 'bg-surface-card border-outline-strong'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={() => onToggleDeliverable(reqKey, item.id)}
                            className="sr-only"
                          />
                          {item.completed && <Check className="w-3 h-3" aria-hidden="true" />}
                        </span>
                        <span
                          className={
                            item.completed
                              ? 'line-through text-on-surface-muted'
                              : 'text-on-surface'
                          }
                        >
                          {item.label}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Links & Attachments */}
            {(request.links.length > 0 || request.attachments.length > 0) && (
              <div className="pt-4 border-t border-outline grid grid-cols-1 sm:grid-cols-2 gap-4">
                {request.links.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <h3 className="font-label text-[12px] font-medium text-on-surface-muted uppercase tracking-wider flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reference Links</span>
                    </h3>
                    <ul className="flex flex-col gap-1.5">
                      {request.links.map((link) => (
                        <li key={link.id}>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded border border-outline bg-surface hover:border-primary/40 hover:bg-primary-tint/40 transition-colors text-[13px] text-on-surface group"
                          >
                            <span className="truncate font-medium group-hover:text-primary">
                              {link.label}
                            </span>
                            <ExternalLink
                              className="w-3.5 h-3.5 text-on-surface-muted shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {request.attachments.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <h3 className="font-label text-[12px] font-medium text-on-surface-muted uppercase tracking-wider flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Attached Specs</span>
                    </h3>
                    <ul className="flex flex-col gap-1.5">
                      {request.attachments.map((file) => (
                        <li
                          key={file.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded border border-outline bg-surface text-[13px]"
                        >
                          <span className="truncate text-on-surface">{file.name}</span>
                          <span className="text-[12px] text-on-surface-muted tabular-nums shrink-0">
                            {file.size}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </article>

          {/* Activity Feed */}
          <section
            aria-label="Activity and comments"
            className="bg-surface-card border border-outline rounded-md shadow-sm p-6 flex flex-col gap-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-[15px] font-semibold text-on-surface flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-on-surface-muted" aria-hidden="true" />
                <span>Activity &amp; Comments</span>
              </h3>
              <span className="text-[12px] text-on-surface-muted tabular-nums">
                {request.activity.length} {request.activity.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            <ol className="flex flex-col gap-4">
              {request.activity.map((entry, idx) => (
                <li
                  key={entry.id}
                  className={`flex items-start gap-3 ${
                    idx !== request.activity.length - 1 ? 'pb-4 border-b border-outline' : ''
                  }`}
                >
                  <Avatar
                    initials={entry.authorInitials}
                    tone={entry.avatarTone}
                    size="md"
                    title={entry.authorName}
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
                      <span className="font-medium text-on-surface">{entry.authorName}</span>
                      <span className="text-[12px] text-on-surface-muted">
                        {entry.authorRole}
                      </span>
                      <span className="text-outline-strong" aria-hidden="true">·</span>
                      <span className="text-[12px] text-on-surface-muted tabular-nums">
                        {entry.timestamp}
                      </span>
                    </div>
                    <p
                      className={`text-[13px] leading-relaxed ${
                        entry.type === 'approval'
                          ? 'text-status-done-text font-medium'
                          : entry.type === 'revision'
                            ? 'text-status-progress-text'
                            : 'text-on-surface-secondary'
                      }`}
                    >
                      {entry.message}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Comment Composer */}
            <form onSubmit={handleCommentSubmit} className="pt-4 border-t border-outline flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 text-[12px] text-on-surface-muted">
                <span>
                  Posting as{' '}
                  <strong className="font-medium text-on-surface">
                    {viewMode === 'client'
                      ? `${userDisplayName ?? CLIENT_USER.name} (Client)`
                      : `${getMemberById(replyAsId)?.name ?? 'Team Member'} (Agency)`}
                  </strong>
                </span>
                {viewMode === 'agency' && (
                  <select
                    value={replyAsId}
                    onChange={(e) => setReplyAsId(e.target.value)}
                    aria-label="Reply as team member"
                    className="py-1 pl-2 pr-6 bg-surface border border-outline rounded text-[12px] text-on-surface cursor-pointer"
                  >
                    {TEAM_MEMBERS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  viewMode === 'client'
                    ? 'Add context, ask a question, or share feedback on deliverables...'
                    : 'Post a progress update or delivery note for this workspace...'
                }
                aria-label="Write a comment"
                className="w-full px-3.5 py-2.5 bg-surface-card border border-outline rounded text-[13px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y"
              />
              <div className="flex items-center justify-end">
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary text-[13px] font-medium hover:bg-primary-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Post Comment</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right: Properties Panel */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-surface-card border border-outline rounded-md shadow-sm p-5 flex flex-col gap-4">
            <h3 className="font-headline text-[15px] font-semibold text-on-surface">
              Request Properties
            </h3>

            <dl className="flex flex-col gap-4 text-[13px]">
              {/* Status */}
              <div className="flex flex-col gap-1.5">
                <dt className="text-[12px] font-medium text-on-surface-muted uppercase tracking-wider">
                  Status
                </dt>
                <dd>
                  <select
                    value={request.status}
                    onChange={(e) => onUpdateStatus(reqKey, e.target.value as RequestStatus)}
                    aria-label="Update request status"
                    className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[13px] font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </dd>
              </div>

              {/* Priority */}
              <div className="flex flex-col gap-1.5">
                <dt className="text-[12px] font-medium text-on-surface-muted uppercase tracking-wider">
                  Priority
                </dt>
                <dd className="flex items-center justify-between gap-2">
                  <select
                    value={request.priority}
                    onChange={(e) =>
                      onUpdatePriority(reqKey, e.target.value as RequestPriority)
                    }
                    aria-label="Update request priority"
                    className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </option>
                    ))}
                  </select>
                </dd>
                <div className="mt-0.5">
                  <PriorityIndicator priority={request.priority} />
                </div>
              </div>

              {/* Category */}
              <div className="flex flex-col gap-1.5">
                <dt className="text-[12px] font-medium text-on-surface-muted uppercase tracking-wider">
                  Category
                </dt>
                <dd>
                  <select
                    value={request.category}
                    onChange={(e) =>
                      onUpdateCategory(reqKey, e.target.value as RequestCategory)
                    }
                    aria-label="Update request category"
                    className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
                  >
                    {CATEGORY_LIST.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </dd>
              </div>

              {/* Assignee */}
              <div className="flex flex-col gap-1.5">
                <dt className="text-[12px] font-medium text-on-surface-muted uppercase tracking-wider">
                  Assignee
                </dt>
                <dd className="flex flex-col gap-2">
                  <select
                    value={request.assigneeId ?? ''}
                    onChange={(e) => onAssign(reqKey, e.target.value || null)}
                    aria-label="Assign team member"
                    className="w-full px-3 py-2 bg-surface-card border border-outline rounded text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
                  >
                    <option value="">Unassigned (Triaging)</option>
                    {TEAM_MEMBERS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.role}
                      </option>
                    ))}
                  </select>
                  {member && (
                    <div className="flex items-center gap-2 text-[12px] text-on-surface-secondary">
                      <Avatar initials={member.initials} tone={member.avatarTone} size="xs" />
                      <span>{member.role}</span>
                    </div>
                  )}
                </dd>
              </div>

              {/* Metadata rows */}
              <div className="pt-3 border-t border-outline flex flex-col gap-2.5 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-on-surface-muted flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Target Due</span>
                  </span>
                  <span className="font-medium text-on-surface tabular-nums">
                    {request.dueDate}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-on-surface-muted flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Est. Effort</span>
                  </span>
                  <span className="font-medium text-on-surface tabular-nums">
                    {request.estimatedHours} hrs
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-on-surface-muted">Created</span>
                  <span className="text-on-surface-secondary tabular-nums">
                    {request.createdAt}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-on-surface-muted">Last Updated</span>
                  <span className="text-on-surface-secondary tabular-nums">
                    {request.updatedAt}
                  </span>
                </div>
              </div>
            </dl>

            {/* Danger zone delete confirmation */}
            <div className="pt-4 border-t border-outline">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-on-surface-muted hover:text-status-urgent-text transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete request</span>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 bg-status-urgent-bg border border-status-urgent-text/15 rounded px-3 py-2">
                  <span className="text-[12px] font-medium text-status-urgent-text">
                    Remove {request.id}?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-[12px] font-medium text-on-surface-secondary hover:text-on-surface px-2 py-1 rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(reqKey)}
                      className="text-[12px] font-medium bg-status-urgent-text text-white px-2.5 py-1 rounded hover:opacity-90 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
