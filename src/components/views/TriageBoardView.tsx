import { useMemo, useState, type DragEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Plus,
  Search,
} from 'lucide-react';
import { getMemberById, TEAM_MEMBERS } from '../../data/seedData';
import type {
  Company,
  PortalRequest,
  RequestCategory,
  RequestPriority,
  RequestStatus,
} from '../../types/portal';
import {
  Avatar,
  CATEGORY_LIST,
  CategoryBadge,
  PRIORITY_META,
  PriorityIndicator,
  STATUS_META,
} from '../ui/Badges';

interface TriageBoardViewProps {
  requests: PortalRequest[];
  companies?: Company[];
  companyFilter?: string;
  onCompanyFilterChange?: (companyId: string) => void;
  onSelectRequest: (id: string) => void;
  onMoveStatus: (id: string, status: RequestStatus) => void;
  onAssign: (id: string, assigneeId: string | null) => void;
  onNewRequest: () => void;
}

const COLUMNS: { id: RequestStatus; label: string; dotColor: string }[] = [
  { id: 'new', label: 'New', dotColor: 'bg-status-new-text' },
  { id: 'progress', label: 'In Progress', dotColor: 'bg-status-progress-text' },
  { id: 'review', label: 'Review Needed', dotColor: 'bg-status-review-text' },
  { id: 'done', label: 'Completed', dotColor: 'bg-status-done-text' },
];

export function TriageBoardView({
  requests,
  companies = [],
  companyFilter = 'all',
  onCompanyFilterChange,
  onSelectRequest,
  onMoveStatus,
  onAssign,
  onNewRequest,
}: TriageBoardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RequestCategory>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | RequestPriority>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<RequestStatus | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests
      .filter((req) => {
        if (categoryFilter !== 'all' && req.category !== categoryFilter) return false;
        if (priorityFilter !== 'all' && req.priority !== priorityFilter) return false;
        if (assigneeFilter === 'unassigned' && req.assigneeId !== null) return false;
        if (
          assigneeFilter !== 'all' &&
          assigneeFilter !== 'unassigned' &&
          req.assigneeId !== assigneeFilter
        ) {
          return false;
        }
        if (q) {
          const hay = `${req.title} ${req.id} ${req.category} ${req.companyName ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank);
  }, [requests, searchQuery, categoryFilter, priorityFilter, assigneeFilter]);

  const workload = useMemo(() => {
    const active = requests.filter((r) => r.status !== 'done');
    return {
      unassigned: active.filter((r) => r.assigneeId === null).length,
      members: TEAM_MEMBERS.map((member) => {
        const assigned = active.filter((r) => r.assigneeId === member.id);
        const hours = assigned.reduce((acc, r) => acc + r.estimatedHours, 0);
        return { member, count: assigned.length, hours };
      }),
    };
  }, [requests]);

  const handleDragStart = (e: DragEvent<HTMLElement>, id: string) => {
    setDraggedId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, status: RequestStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== status) setDragOverCol(status);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, status: RequestStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedId;
    if (id) {
      onMoveStatus(id, status);
    }
    setDraggedId(null);
    setDragOverCol(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverCol(null);
  };

  return (
    <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto flex flex-col gap-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.5px] text-on-surface">
            Triage Board
          </h2>
          <p className="text-[14px] text-on-surface-secondary mt-0.5">
            Drag cards across columns to update client-facing status, or reassign workload across the studio team.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewRequest}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline bg-surface-card text-[13px] font-medium text-on-surface hover:bg-surface-subtle transition-colors whitespace-nowrap w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Intake Card</span>
        </button>
      </div>

      {/* Team workload strip */}
      <section aria-label="Team capacity filter" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() =>
            setAssigneeFilter((prev) => (prev === 'unassigned' ? 'all' : 'unassigned'))
          }
          className={`text-left p-3.5 rounded-md border transition-colors cursor-pointer ${
            assigneeFilter === 'unassigned'
              ? 'bg-primary-tint border-primary/40'
              : 'bg-surface-card border-outline hover:border-outline-strong'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-on-surface-muted">Needs Triage</span>
            <Avatar initials="—" tone="subtle" size="xs" />
          </div>
          <p className="font-headline text-[20px] font-semibold text-on-surface tabular-nums mt-1.5">
            {workload.unassigned}
          </p>
          <p className="text-[12px] text-on-surface-muted">Unassigned requests</p>
        </button>

        {workload.members.map(({ member, count, hours }) => {
          const isSelected = assigneeFilter === member.id;
          return (
            <button
              key={member.id}
              type="button"
              onClick={() =>
                setAssigneeFilter((prev) => (prev === member.id ? 'all' : member.id))
              }
              className={`text-left p-3.5 rounded-md border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-primary-tint border-primary/40'
                  : 'bg-surface-card border-outline hover:border-outline-strong'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-on-surface truncate">
                  {member.shortName}
                </span>
                <Avatar initials={member.initials} tone={member.avatarTone} size="xs" />
              </div>
              <p className="font-headline text-[20px] font-semibold text-on-surface tabular-nums mt-1.5">
                {count}
              </p>
              <p className="text-[12px] text-on-surface-muted tabular-nums">
                {hours}h / {member.capacityHours}h allocated
              </p>
            </button>
          );
        })}
      </section>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 sm:flex-none">
            <Search
              className="w-3.5 h-3.5 text-on-surface-placeholder absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter board cards..."
              aria-label="Filter board cards"
              className="w-full sm:w-56 pl-8 pr-3 py-1.5 bg-surface-card border border-outline rounded text-[13px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {companies.length > 0 && onCompanyFilterChange && (
            <select
              value={companyFilter}
              onChange={(e) => onCompanyFilterChange(e.target.value)}
              aria-label="Filter by client company"
              className="py-1.5 pl-2.5 pr-7 bg-surface-card border border-outline rounded text-[13px] text-on-surface-secondary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
            >
              <option value="all">All companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | RequestCategory)}
            aria-label="Filter by category"
            className="py-1.5 pl-2.5 pr-7 bg-surface-card border border-outline rounded text-[13px] text-on-surface-secondary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
          >
            <option value="all">All categories</option>
            {CATEGORY_LIST.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | RequestPriority)}
            aria-label="Filter by priority"
            className="py-1.5 pl-2.5 pr-7 bg-surface-card border border-outline rounded text-[13px] text-on-surface-secondary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
          >
            <option value="all">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>

          {(categoryFilter !== 'all' ||
            priorityFilter !== 'all' ||
            assigneeFilter !== 'all' ||
            companyFilter !== 'all' ||
            searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setPriorityFilter('all');
                setAssigneeFilter('all');
                setSearchQuery('');
                onCompanyFilterChange?.('all');
              }}
              className="text-[12px] font-medium text-primary hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        <span className="text-[12px] text-on-surface-muted tabular-nums">
          Showing {filtered.length} of {requests.length} requests
        </span>
      </div>

      {/* Kanban Columns */}
      <section
        aria-label="Kanban request columns"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start"
      >
        {COLUMNS.map((col, colIndex) => {
          const cards = filtered.filter((r) => r.status === col.id);
          const isOver = dragOverCol === col.id;
          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={() => {
                if (dragOverCol === col.id) setDragOverCol(null);
              }}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`rounded-md border p-3 flex flex-col gap-3 min-h-[380px] transition-colors ${
                isOver
                  ? 'bg-primary-tint/50 border-primary border-dashed'
                  : 'bg-surface-subtle/70 border-outline'
              }`}
            >
              <header className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.dotColor}`} aria-hidden="true" />
                  <h3 className="font-headline text-[13px] font-semibold text-on-surface">
                    {col.label}
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-surface-card border border-outline text-[12px] font-medium text-on-surface-secondary tabular-nums">
                  {cards.length}
                </span>
              </header>

              <div className="flex flex-col gap-2.5 flex-1">
                {cards.length === 0 ? (
                  <div className="flex-1 min-h-[120px] rounded border border-dashed border-outline-strong/60 flex items-center justify-center text-center px-4 text-[12px] text-on-surface-muted">
                    Drop a request here to mark {STATUS_META[col.id].label}
                  </div>
                ) : (
                  cards.map((req) => {
                    const member = getMemberById(req.assigneeId);
                    const reqKey = req.docId ?? req.id;
                    const prevCol = colIndex > 0 ? COLUMNS[colIndex - 1] : null;
                    const nextCol = colIndex < COLUMNS.length - 1 ? COLUMNS[colIndex + 1] : null;

                    return (
                      <article
                        key={reqKey}
                        draggable
                        onDragStart={(e) => handleDragStart(e, reqKey)}
                        onDragEnd={handleDragEnd}
                        className={`bg-surface-card border border-outline rounded-md p-3.5 shadow-sm flex flex-col gap-3 transition-all cursor-grab active:cursor-grabbing hover:border-outline-strong ${
                          draggedId === reqKey ? 'opacity-50 scale-[0.98]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-on-surface-muted truncate">
                            <span className="font-mono">{req.id}</span>
                            {req.companyName && companyFilter === 'all' && (
                              <span className="text-on-surface-secondary"> · {req.companyName}</span>
                            )}
                          </span>
                          <PriorityIndicator priority={req.priority} />
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectRequest(reqKey)}
                          className="text-left font-label text-[14px] leading-snug font-medium text-on-surface hover:text-primary transition-colors cursor-pointer"
                        >
                          {req.title}
                        </button>

                        <div className="flex items-center justify-between gap-2">
                          <CategoryBadge category={req.category} />
                          <span className="inline-flex items-center gap-1 text-[12px] text-on-surface-muted tabular-nums">
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{req.activityCount ?? req.activity.length}</span>
                          </span>
                        </div>

                        <div className="pt-2.5 border-t border-outline flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Avatar
                              initials={member?.initials ?? '—'}
                              tone={member?.avatarTone ?? 'subtle'}
                              size="xs"
                              title={member?.name ?? 'Unassigned'}
                            />
                            <select
                              value={req.assigneeId ?? ''}
                              onChange={(e) => onAssign(reqKey, e.target.value || null)}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Assignee for ${req.title}`}
                              className="text-[12px] text-on-surface-secondary bg-transparent hover:text-on-surface focus:outline-none focus:text-primary cursor-pointer truncate max-w-[100px]"
                            >
                              <option value="">Triaging</option>
                              {TEAM_MEMBERS.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.shortName}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            {prevCol && (
                              <button
                                type="button"
                                onClick={() => onMoveStatus(reqKey, prevCol.id)}
                                title={`Move to ${prevCol.label}`}
                                aria-label={`Move ${req.title} to ${prevCol.label}`}
                                className="p-1 rounded text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                            {nextCol && (
                              <button
                                type="button"
                                onClick={() => onMoveStatus(reqKey, nextCol.id)}
                                title={`Move to ${nextCol.label}`}
                                aria-label={`Move ${req.title} to ${nextCol.label}`}
                                className="p-1 rounded text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer"
                              >
                                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}
