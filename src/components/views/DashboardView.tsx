import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  Inbox,
  Loader2,
  Plus,
  Search,
} from 'lucide-react';
import { getMemberById, PRIOR_COMPLETED_THIS_MONTH } from '../../data/seedData';
import type {
  Company,
  PortalRequest,
  RequestCategory,
  RequestStatus,
  ViewMode,
} from '../../types/portal';
import {
  Avatar,
  CATEGORY_LIST,
  CategoryBadge,
  PRIORITY_META,
  PriorityIndicator,
  StatusBadge,
} from '../ui/Badges';

type FilterTab = 'all' | RequestStatus;
type SortKey = 'updated' | 'priority' | 'title';
type SortDir = 'asc' | 'desc';

interface DashboardViewProps {
  requests: PortalRequest[];
  viewMode: ViewMode;
  isSuperAdmin?: boolean;
  companies?: Company[];
  companyFilter?: string;
  onCompanyFilterChange?: (companyId: string) => void;
  loading?: boolean;
  seeding?: boolean;
  onSelectRequest: (docId: string) => void;
  onNewRequest: () => void;
  onLoadSamples?: () => void;
}

export function DashboardView({
  requests,
  viewMode,
  isSuperAdmin = false,
  companies = [],
  companyFilter = 'all',
  onCompanyFilterChange,
  loading = false,
  seeding = false,
  onSelectRequest,
  onNewRequest,
  onLoadSamples,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RequestCategory>('all');
  const [sortKey, setSortKey] = useState<SortKey>('updated');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const counts = useMemo(() => {
    const newCount = requests.filter((r) => r.status === 'new').length;
    const progressCount = requests.filter((r) => r.status === 'progress').length;
    const reviewCount = requests.filter((r) => r.status === 'review').length;
    const doneCount = requests.filter((r) => r.status === 'done').length;
    return {
      all: requests.length,
      new: newCount,
      progress: progressCount,
      review: reviewCount,
      done: doneCount,
      active: newCount + progressCount + reviewCount,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = requests.filter((req) => {
      if (activeTab !== 'all' && req.status !== activeTab) return false;
      if (categoryFilter !== 'all' && req.category !== categoryFilter) return false;
      if (q) {
        const member = getMemberById(req.assigneeId);
        const haystack = [
          req.title,
          req.id,
          req.category,
          req.companyName ?? '',
          member?.name ?? 'triaging unassigned',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'updated') {
        cmp = a.updatedTimestamp - b.updatedTimestamp;
      } else if (sortKey === 'priority') {
        cmp = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
      } else {
        cmp = a.title.localeCompare(b.title);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [requests, activeTab, categoryFilter, searchQuery, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'title' ? 'asc' : 'desc');
    }
  };

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'new', label: 'New', count: counts.new },
    { id: 'progress', label: 'In Progress', count: counts.progress },
    { id: 'review', label: 'Review Needed', count: counts.review },
    { id: 'done', label: 'Completed', count: counts.done },
  ];

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-on-surface-placeholder" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
    );
  };

  return (
    <main className="flex-1 p-4 sm:p-8 max-w-[1200px] w-full mx-auto flex flex-col gap-8">
      {/* 3 KPI Summary Cards */}
      <section aria-label="Request summary" className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <article className="h-full bg-surface-card border border-outline rounded-md p-5 shadow-sm flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-[13px] leading-[18px] font-medium text-on-surface-secondary">
              Active Requests
            </h2>
            <Clock className="w-[18px] h-[18px] text-primary shrink-0" aria-hidden="true" />
          </header>
          <div>
            <p className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.5px] text-on-surface tabular-nums">
              {counts.active}
            </p>
            <p className="text-[13px] leading-[18px] text-on-surface-muted mt-1">
              {counts.progress} in progress, {counts.new} new intake
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-card border border-outline rounded-md p-5 shadow-sm flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-[13px] leading-[18px] font-medium text-on-surface-secondary">
              {viewMode === 'client' ? 'Awaiting My Review' : 'Awaiting Client Review'}
            </h2>
            <ClipboardCheck
              className="w-[18px] h-[18px] text-status-review-text shrink-0"
              aria-hidden="true"
            />
          </header>
          <div>
            <p className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.5px] text-on-surface tabular-nums">
              {counts.review}
            </p>
            <p className="text-[13px] leading-[18px] text-on-surface-muted mt-1">
              Deliverables ready for sign-off
            </p>
          </div>
        </article>

        <article className="h-full bg-surface-card border border-outline rounded-md p-5 shadow-sm flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-[13px] leading-[18px] font-medium text-on-surface-secondary">
              Completed This Month
            </h2>
            <CheckCircle2
              className="w-[18px] h-[18px] text-status-done-text shrink-0"
              aria-hidden="true"
            />
          </header>
          <div>
            <p className="font-headline text-[24px] leading-8 font-semibold tracking-[-0.5px] text-on-surface tabular-nums">
              {PRIOR_COMPLETED_THIS_MONTH + counts.done}
            </p>
            <p className="text-[13px] leading-[18px] text-on-surface-muted mt-1">
              Avg. 38h turnaround time
            </p>
          </div>
        </article>
      </section>

      {/* Active Requests Section with Filter Tabs & Table */}
      <section aria-label="Active requests" className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-outline">
          <div
            role="tablist"
            aria-label="Filter requests by status"
            className="flex items-center gap-5 sm:gap-6 overflow-x-auto pb-px -mb-px"
          >
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 border-b-2 font-label text-[13px] leading-[18px] font-medium inline-flex items-center gap-2 transition-colors duration-120 ease-out whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-t ${
                    isSelected
                      ? 'border-primary text-primary'
                      : 'border-transparent text-on-surface-secondary hover:text-on-surface'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[12px] leading-4 font-medium tabular-nums ${
                      isSelected
                        ? 'bg-primary-tint text-on-primary-tint'
                        : 'bg-surface-subtle text-on-surface-secondary'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-2.5 shrink-0">
            <div className="relative flex-1 sm:flex-none">
              <Search
                className="w-3.5 h-3.5 text-on-surface-placeholder absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or ID..."
                aria-label="Search requests"
                className="w-full sm:w-48 pl-8 pr-3 py-1.5 bg-surface-card border border-outline rounded text-[13px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              />
            </div>

            {isSuperAdmin && companies.length > 0 && onCompanyFilterChange && (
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
              {CATEGORY_LIST.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-surface-card border border-outline rounded-md overflow-hidden shadow-sm">
          {loading ? (
            <div className="divide-y divide-outline">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="px-4 py-4 flex items-center justify-between gap-4 animate-pulse">
                  <div className="flex flex-col gap-1.5 w-1/3">
                    <div className="h-4 bg-surface-subtle rounded w-4/5" />
                    <div className="h-3 bg-surface-subtle rounded w-20" />
                  </div>
                  <div className="h-5 bg-surface-subtle rounded w-16" />
                  <div className="h-4 bg-surface-subtle rounded w-16" />
                  <div className="h-5 bg-surface-subtle rounded-full w-24" />
                  <div className="h-4 bg-surface-subtle rounded w-24" />
                  <div className="h-4 bg-surface-subtle rounded w-20" />
                </div>
              ))}
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="px-6 py-16 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full bg-surface-subtle flex items-center justify-center text-on-surface-muted mb-3">
                <Inbox className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-headline text-[15px] font-semibold text-on-surface">
                {requests.length === 0 ? 'Your workspace is ready' : 'No matching requests'}
              </h3>
              <p className="text-[13px] text-on-surface-muted mt-1 max-w-sm">
                {requests.length === 0
                  ? 'Submit your first project request or load the 6 sample Vanguard Studio requests into Firestore.'
                  : 'Try adjusting your status tab, category filter, or search query.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
                {requests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('all');
                      setCategoryFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-3.5 py-2 rounded border border-outline bg-surface-card text-[13px] font-medium text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
                {requests.length === 0 && onLoadSamples && (
                  <button
                    type="button"
                    onClick={onLoadSamples}
                    disabled={seeding}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-strong bg-surface-card text-[13px] font-medium text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {seeding ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Database className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{seeding ? 'Loading samples...' : 'Load 6 sample requests'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onNewRequest}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary text-[13px] font-medium hover:bg-primary-hover transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Submit New Request</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-outline bg-surface">
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-[12px] leading-4 font-medium text-on-surface-muted uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        onClick={() => handleSort('title')}
                        className="inline-flex items-center gap-1 hover:text-on-surface transition-colors uppercase cursor-pointer"
                      >
                        <span>Request Title</span>
                        {renderSortIcon('title')}
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-[12px] leading-4 font-medium text-on-surface-muted uppercase tracking-wider"
                    >
                      Category
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-[12px] leading-4 font-medium text-on-surface-muted uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        onClick={() => handleSort('priority')}
                        className="inline-flex items-center gap-1 hover:text-on-surface transition-colors uppercase cursor-pointer"
                      >
                        <span>Priority</span>
                        {renderSortIcon('priority')}
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-[12px] leading-4 font-medium text-on-surface-muted uppercase tracking-wider"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-[12px] leading-4 font-medium text-on-surface-muted uppercase tracking-wider"
                    >
                      Assignee
                    </th>
                    <th
                      scope="col"
                      className="py-3 px-4 font-label text-[12px] leading-4 font-medium text-on-surface-muted uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        onClick={() => handleSort('updated')}
                        className="inline-flex items-center gap-1 hover:text-on-surface transition-colors uppercase cursor-pointer"
                      >
                        <span>Last Updated</span>
                        {renderSortIcon('updated')}
                      </button>
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      <span className="sr-only">View Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {filteredRequests.map((req) => {
                    const member = getMemberById(req.assigneeId);
                    const rowKey = req.docId ?? req.id;
                    return (
                      <tr
                        key={rowKey}
                        onClick={() => onSelectRequest(rowKey)}
                        className="hover:bg-surface transition-colors duration-120 ease-out cursor-pointer group"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-label text-[14px] leading-5 font-medium text-on-surface group-hover:text-primary transition-colors">
                              {req.title}
                            </span>
                            <span className="text-[12px] leading-4 font-medium text-on-surface-muted flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono">{req.id}</span>
                              {isSuperAdmin && req.companyName && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-on-surface-secondary">{req.companyName}</span>
                                </>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <CategoryBadge category={req.category} />
                        </td>
                        <td className="py-3.5 px-4">
                          <PriorityIndicator priority={req.priority} />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={req.status} />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            {member ? (
                              <>
                                <Avatar
                                  initials={member.initials}
                                  tone={member.avatarTone}
                                  size="sm"
                                  title={member.name}
                                />
                                <span className="text-[13px] leading-[18px] text-on-surface-secondary">
                                  {member.shortName}
                                </span>
                              </>
                            ) : (
                              <>
                                <Avatar initials="—" tone="subtle" size="sm" title="Unassigned" />
                                <span className="text-[13px] leading-[18px] text-on-surface-muted">
                                  Triaging
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="text-[13px] leading-[18px] text-on-surface-muted tabular-nums">
                            {req.updatedAt}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectRequest(rowKey);
                            }}
                            aria-label={`View details for ${req.title}`}
                            className="inline-flex items-center gap-1 text-[12px] leading-4 font-medium text-on-surface-secondary group-hover:text-primary transition-colors cursor-pointer"
                          >
                            <span>View Details</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
