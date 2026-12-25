import type { PortalRequest, TeamMember } from '../types/portal';

export const CLIENT_USER = {
  id: 'elena-vance',
  name: 'Elena Vance',
  shortName: 'Elena V.',
  initials: 'EV',
  company: 'Acme Corp',
  plan: 'Retainer',
  email: 'elena.vance@acmecorp.example',
};

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'marcus-r',
    name: 'Marcus Reid',
    shortName: 'Marcus R.',
    initials: 'MR',
    role: 'Lead Product Designer',
    avatarTone: 'primary',
    capacityHours: 32,
  },
  {
    id: 'devon-l',
    name: 'Devon Lin',
    shortName: 'Devon L.',
    initials: 'DL',
    role: 'Senior Full-Stack Engineer',
    avatarTone: 'new',
    capacityHours: 36,
  },
  {
    id: 'sora-k',
    name: 'Sora Kim',
    shortName: 'Sora K.',
    initials: 'SK',
    role: 'Brand & Strategy Director',
    avatarTone: 'review',
    capacityHours: 24,
  },
  {
    id: 'priya-n',
    name: 'Priya Nair',
    shortName: 'Priya N.',
    initials: 'PN',
    role: 'Solutions & Ops Lead',
    avatarTone: 'done',
    capacityHours: 28,
  },
];

export const PRIOR_COMPLETED_THIS_MONTH = 13;

export const INITIAL_REQUESTS: PortalRequest[] = [
  {
    id: 'REQ-1042',
    title: 'Checkout Flow & Pricing Page Redesign',
    category: 'Design',
    priority: 'urgent',
    status: 'review',
    assigneeId: 'marcus-r',
    createdAt: 'Dec 18, 2026',
    updatedAt: 'Dec 24, 2026',
    updatedTimestamp: Date.parse('2026-12-24T16:40:00Z'),
    dueDate: 'Dec 27, 2026',
    estimatedHours: 14,
    summary:
      'Simplify the annual vs. monthly billing toggle on the pricing page, clarify seat-based enterprise add-ons, and reduce friction in the final Stripe checkout confirmation step before our Q1 launch campaign.',
    deliverables: [
      { id: 'd-1042-1', label: 'Desktop & mobile pricing comparison table', completed: true },
      { id: 'd-1042-2', label: 'Annual / monthly toggle with savings callout', completed: true },
      { id: 'd-1042-3', label: 'Checkout summary sidebar & error states', completed: true },
      { id: 'd-1042-4', label: 'Figma component tokens handed off for engineering', completed: true },
    ],
    links: [
      { id: 'l-1042-1', label: 'Pricing Page v3 (Figma Prototype)', url: 'https://www.figma.com', kind: 'Figma' },
      { id: 'l-1042-2', label: 'Walkthrough Loom (3m 18s)', url: 'https://www.loom.com', kind: 'Video' },
    ],
    attachments: [
      { id: 'a-1042-1', name: 'q1-pricing-matrix-final.pdf', size: '1.8 MB' },
      { id: 'a-1042-2', name: 'checkout-copy-edits.docx', size: '240 KB' },
    ],
    activity: [
      {
        id: 'act-1042-1',
        authorId: 'elena-vance',
        authorName: 'Elena Vance',
        authorInitials: 'EV',
        authorRole: 'Client',
        avatarTone: 'primary',
        timestamp: 'Dec 18, 2026 · 09:12 AM',
        type: 'created',
        message: 'Submitted request with Urgent priority ahead of the Q1 paid campaign launch.',
      },
      {
        id: 'act-1042-2',
        authorId: 'marcus-r',
        authorName: 'Marcus R.',
        authorInitials: 'MR',
        authorRole: 'Agency',
        avatarTone: 'primary',
        timestamp: 'Dec 21, 2026 · 02:30 PM',
        type: 'comment',
        message:
          'Shared first wireframe pass internally. We condensed the tier matrix from 28 rows to 12 scannable capability groups and moved SSO/Audit Logs into a dedicated Enterprise callout.',
      },
      {
        id: 'act-1042-3',
        authorId: 'marcus-r',
        authorName: 'Marcus R.',
        authorInitials: 'MR',
        authorRole: 'Agency',
        avatarTone: 'primary',
        timestamp: 'Dec 24, 2026 · 04:40 PM',
        type: 'status',
        message:
          'Moved status to Review Needed. Updated Figma prototype and 3-minute walkthrough video are linked above — ready for final sign-off before Devon starts implementation.',
      },
    ],
  },
  {
    id: 'REQ-1041',
    title: 'Stripe Billing Webhook Integration',
    category: 'Dev',
    priority: 'normal',
    status: 'progress',
    assigneeId: 'devon-l',
    createdAt: 'Dec 16, 2026',
    updatedAt: 'Dec 23, 2026',
    updatedTimestamp: Date.parse('2026-12-23T14:15:00Z'),
    dueDate: 'Dec 30, 2026',
    estimatedHours: 16,
    summary:
      'Wire idempotent handlers for customer.subscription.updated, invoice.payment_failed, and checkout.session.completed events so workspace seat quotas and dunning banners stay synced in real time.',
    deliverables: [
      { id: 'd-1041-1', label: 'Signature verification middleware & replay guard', completed: true },
      { id: 'd-1041-2', label: 'Idempotency store for duplicate event retries', completed: true },
      { id: 'd-1041-3', label: 'Staging test harness covering 6 lifecycle events', completed: false },
      { id: 'd-1041-4', label: 'Alert routing for repeated payment failures', completed: false },
    ],
    links: [
      { id: 'l-1041-1', label: 'PR #214 — Webhook Event Processor', url: 'https://github.com', kind: 'GitHub' },
    ],
    attachments: [
      { id: 'a-1041-1', name: 'stripe-event-mapping.json', size: '48 KB' },
    ],
    activity: [
      {
        id: 'act-1041-1',
        authorId: 'elena-vance',
        authorName: 'Elena Vance',
        authorInitials: 'EV',
        authorRole: 'Client',
        avatarTone: 'primary',
        timestamp: 'Dec 16, 2026 · 11:05 AM',
        type: 'created',
        message: 'Submitted request for production billing webhook sync.',
      },
      {
        id: 'act-1041-2',
        authorId: 'devon-l',
        authorName: 'Devon L.',
        authorInitials: 'DL',
        authorRole: 'Agency',
        avatarTone: 'new',
        timestamp: 'Dec 23, 2026 · 02:15 PM',
        type: 'comment',
        message:
          'Signature verification and idempotency checks are merged to staging. Running automated replay tests across failed-card recovery scenarios tomorrow morning.',
      },
    ],
  },
  {
    id: 'REQ-1039',
    title: 'Q1 Enterprise Positioning Messaging',
    category: 'Strategy',
    priority: 'normal',
    status: 'review',
    assigneeId: 'sora-k',
    createdAt: 'Dec 14, 2026',
    updatedAt: 'Dec 22, 2026',
    updatedTimestamp: Date.parse('2026-12-22T18:05:00Z'),
    dueDate: 'Dec 26, 2026',
    estimatedHours: 10,
    summary:
      'Refresh homepage hero narrative, security proof points, and outbound deck talking points targeting VP of Operations buyers across mid-market manufacturing and logistics accounts.',
    deliverables: [
      { id: 'd-1039-1', label: 'Messaging pillar matrix (3 buyer personas)', completed: true },
      { id: 'd-1039-2', label: 'Updated hero & sub-headline copy options', completed: true },
      { id: 'd-1039-3', label: 'Objection-handling quick sheet for sales calls', completed: true },
    ],
    links: [
      { id: 'l-1039-1', label: 'Q1 Positioning Brief (Google Doc)', url: 'https://docs.google.com', kind: 'Document' },
    ],
    attachments: [
      { id: 'a-1039-1', name: 'acme-enterprise-messaging-v2.pdf', size: '910 KB' },
    ],
    activity: [
      {
        id: 'act-1039-1',
        authorId: 'elena-vance',
        authorName: 'Elena Vance',
        authorInitials: 'EV',
        authorRole: 'Client',
        avatarTone: 'primary',
        timestamp: 'Dec 14, 2026 · 03:20 PM',
        type: 'created',
        message: 'Requested refreshed enterprise positioning ahead of January sales kickoff.',
      },
      {
        id: 'act-1039-2',
        authorId: 'sora-k',
        authorName: 'Sora K.',
        authorInitials: 'SK',
        authorRole: 'Agency',
        avatarTone: 'review',
        timestamp: 'Dec 22, 2026 · 06:05 PM',
        type: 'status',
        message:
          'Uploaded v2 messaging document incorporating the customer interview quotes. Ready for your review and headline preference.',
      },
    ],
  },
  {
    id: 'REQ-1043',
    title: 'SSO SAML Role Mapping Fix',
    category: 'Dev',
    priority: 'urgent',
    status: 'new',
    assigneeId: null,
    createdAt: 'Dec 25, 2026',
    updatedAt: 'Dec 25, 2026',
    updatedTimestamp: Date.parse('2026-12-25T08:50:00Z'),
    dueDate: 'Dec 28, 2026',
    estimatedHours: 6,
    summary:
      'Okta group attributes containing hyphens are falling back to Viewer role on first sign-in instead of mapping cleanly to Admin/Editor workspace roles for two enterprise pilot accounts.',
    deliverables: [
      { id: 'd-1043-1', label: 'Reproduce assertion parsing with sanitized Okta payload', completed: false },
      { id: 'd-1043-2', label: 'Normalize hyphenated role keys in mapper', completed: false },
      { id: 'd-1043-3', label: 'Unit tests covering mixed-case & custom groups', completed: false },
    ],
    links: [],
    attachments: [
      { id: 'a-1043-1', name: 'sanitized-saml-assertion.xml', size: '19 KB' },
    ],
    activity: [
      {
        id: 'act-1043-1',
        authorId: 'elena-vance',
        authorName: 'Elena Vance',
        authorInitials: 'EV',
        authorRole: 'Client',
        avatarTone: 'primary',
        timestamp: 'Dec 25, 2026 · 08:50 AM',
        type: 'created',
        message: 'Flagged as Urgent — two pilot accounts are onboarding additional admins next week.',
      },
    ],
  },
  {
    id: 'REQ-1037',
    title: 'Onboarding Checklist Empty States',
    category: 'Design',
    priority: 'low',
    status: 'progress',
    assigneeId: 'marcus-r',
    createdAt: 'Dec 11, 2026',
    updatedAt: 'Dec 20, 2026',
    updatedTimestamp: Date.parse('2026-12-20T11:30:00Z'),
    dueDate: 'Jan 4, 2027',
    estimatedHours: 8,
    summary:
      'Design clean, actionable empty states for zero-data workspaces across Reporting, Team Directory, and Webhook Logs so first-time admins know the exact next step to activate each module.',
    deliverables: [
      { id: 'd-1037-1', label: 'Reporting dashboard empty state + sample CTA', completed: true },
      { id: 'd-1037-2', label: 'Team directory invite prompt layout', completed: false },
      { id: 'd-1037-3', label: 'Webhook logs first-event helper state', completed: false },
    ],
    links: [
      { id: 'l-1037-1', label: 'Empty State Explorations (Figma)', url: 'https://www.figma.com', kind: 'Figma' },
    ],
    attachments: [],
    activity: [
      {
        id: 'act-1037-1',
        authorId: 'elena-vance',
        authorName: 'Elena Vance',
        authorInitials: 'EV',
        authorRole: 'Client',
        avatarTone: 'primary',
        timestamp: 'Dec 11, 2026 · 01:45 PM',
        type: 'created',
        message: 'Added to December backlog as Low priority.',
      },
      {
        id: 'act-1037-2',
        authorId: 'marcus-r',
        authorName: 'Marcus R.',
        authorInitials: 'MR',
        authorRole: 'Agency',
        avatarTone: 'primary',
        timestamp: 'Dec 20, 2026 · 11:30 AM',
        type: 'comment',
        message: 'Completed the Reporting empty state direction; finishing Team Directory and Webhook Logs right after the pricing page sign-off.',
      },
    ],
  },
  {
    id: 'REQ-1034',
    title: 'Analytics Export CSV Endpoint',
    category: 'Dev',
    priority: 'normal',
    status: 'done',
    assigneeId: 'devon-l',
    createdAt: 'Dec 08, 2026',
    updatedAt: 'Dec 18, 2026',
    updatedTimestamp: Date.parse('2026-12-18T15:10:00Z'),
    dueDate: 'Dec 19, 2026',
    estimatedHours: 12,
    summary:
      'Add a streaming CSV export endpoint supporting date range and segment filters up to 250,000 rows without exceeding API gateway memory limits.',
    deliverables: [
      { id: 'd-1034-1', label: 'Streaming cursor query & backpressure handler', completed: true },
      { id: 'd-1034-2', label: 'UTF-8 BOM header compatibility for Excel', completed: true },
      { id: 'd-1034-3', label: 'Load test verifying 250k row download under 12s', completed: true },
    ],
    links: [
      { id: 'l-1034-1', label: 'PR #198 — Streaming CSV Export (Merged)', url: 'https://github.com', kind: 'GitHub' },
    ],
    attachments: [
      { id: 'a-1034-1', name: 'benchmark-results-dec18.csv', size: '12 KB' },
    ],
    activity: [
      {
        id: 'act-1034-1',
        authorId: 'devon-l',
        authorName: 'Devon L.',
        authorInitials: 'DL',
        authorRole: 'Agency',
        avatarTone: 'new',
        timestamp: 'Dec 17, 2026 · 04:00 PM',
        type: 'status',
        message: 'Deployed to staging with benchmark report attached. 250k row export completed in 9.4s.',
      },
      {
        id: 'act-1034-2',
        authorId: 'elena-vance',
        authorName: 'Elena Vance',
        authorInitials: 'EV',
        authorRole: 'Client',
        avatarTone: 'primary',
        timestamp: 'Dec 18, 2026 · 03:10 PM',
        type: 'approval',
        message: 'Approved deliverable. Verified cleanly in Excel and Google Sheets — marked Completed.',
      },
    ],
  },
];

export function getMemberById(id: string | null): TeamMember | undefined {
  if (!id) return undefined;
  return TEAM_MEMBERS.find((member) => member.id === id);
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatActivityTimestamp(date: Date): string {
  const datePart = formatShortDate(date);
  const timePart = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}
