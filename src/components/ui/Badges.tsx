import type { RequestCategory, RequestPriority, RequestStatus } from '../../types/portal';

export const STATUS_META: Record<
  RequestStatus,
  { label: string; bgClass: string; textClass: string; borderClass: string }
> = {
  new: {
    label: 'New',
    bgClass: 'bg-status-new-bg',
    textClass: 'text-status-new-text',
    borderClass: 'border-status-new-text/20',
  },
  progress: {
    label: 'In Progress',
    bgClass: 'bg-status-progress-bg',
    textClass: 'text-status-progress-text',
    borderClass: 'border-status-progress-text/20',
  },
  review: {
    label: 'Review Needed',
    bgClass: 'bg-status-review-bg',
    textClass: 'text-status-review-text',
    borderClass: 'border-status-review-text/20',
  },
  done: {
    label: 'Completed',
    bgClass: 'bg-status-done-bg',
    textClass: 'text-status-done-text',
    borderClass: 'border-status-done-text/20',
  },
};

export const PRIORITY_META: Record<
  RequestPriority,
  { label: string; dotClass: string; textClass: string; rank: number; sla: string }
> = {
  urgent: {
    label: 'Urgent',
    dotClass: 'bg-status-urgent-text',
    textClass: 'text-status-urgent-text',
    rank: 3,
    sla: 'Target turnaround: 24 hours',
  },
  normal: {
    label: 'Normal',
    dotClass: 'bg-primary',
    textClass: 'text-on-surface',
    rank: 2,
    sla: 'Target turnaround: 2–3 business days',
  },
  low: {
    label: 'Low',
    dotClass: 'bg-on-surface-muted',
    textClass: 'text-on-surface-secondary',
    rank: 1,
    sla: 'Target turnaround: 5–7 business days',
  },
};

export const CATEGORY_LIST: RequestCategory[] = ['Design', 'Dev', 'Strategy', 'Ops'];

export function StatusBadge({ status }: { status: RequestStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] leading-4 font-medium whitespace-nowrap ${meta.bgClass} ${meta.textClass}`}
    >
      {meta.label}
    </span>
  );
}

export function CategoryBadge({ category }: { category: RequestCategory }) {
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-surface-subtle text-on-surface-secondary text-[12px] leading-4 font-medium whitespace-nowrap">
      {category}
    </span>
  );
}

export function PriorityIndicator({ priority }: { priority: RequestPriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} aria-hidden="true" />
      <span className="text-[13px] leading-[18px] text-on-surface">{meta.label}</span>
    </span>
  );
}

const AVATAR_TONES = {
  primary: 'bg-primary-tint text-on-primary-tint',
  new: 'bg-status-new-bg text-status-new-text',
  review: 'bg-status-review-bg text-status-review-text',
  done: 'bg-status-done-bg text-status-done-text',
  subtle: 'bg-surface-subtle text-on-surface-secondary',
} as const;

export function Avatar({
  initials,
  tone = 'primary',
  size = 'md',
  title,
}: {
  initials: string;
  tone?: keyof typeof AVATAR_TONES;
  size?: 'xs' | 'sm' | 'md';
  title?: string;
}) {
  const sizeClasses =
    size === 'xs'
      ? 'w-5 h-5 text-[10px]'
      : size === 'sm'
        ? 'w-6 h-6 text-[11px]'
        : 'w-8 h-8 text-[12px]';

  return (
    <span
      title={title}
      className={`${sizeClasses} ${AVATAR_TONES[tone]} rounded-full inline-flex items-center justify-center font-medium shrink-0 select-none`}
    >
      {initials}
    </span>
  );
}
