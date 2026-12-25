export type RequestStatus = 'new' | 'progress' | 'review' | 'done';

export type RequestPriority = 'low' | 'normal' | 'urgent';

export type RequestCategory = 'Design' | 'Dev' | 'Strategy' | 'Ops';

export type ViewMode = 'client' | 'agency';

export type AppPage =
  | 'dashboard'
  | 'new-request'
  | 'request-detail'
  | 'triage-board'
  | 'clients'
  | 'assistant';

export type CompanyPlan = 'Retainer' | 'Growth' | 'Enterprise' | 'Trial';

export type CompanyRole = 'owner' | 'member';

export type ChatModel = 'gemini-helium' | 'gemini-3.5-flash-lite';

export type ChatRolePreset = 'strategist' | 'triage' | 'comms';

export interface Company {
  id: string;
  name: string;
  plan: CompanyPlan;
  ownerId: string;
  inviteCode: string;
  createdTimestamp: number;
}

export interface CompanyMember {
  uid: string;
  companyId: string;
  displayName: string;
  email: string;
  role: CompanyRole;
  joinedTimestamp: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  companyId: string | null;
  companyName: string | null;
  companyRole: CompanyRole | null;
}

export interface TeamMember {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  role: string;
  avatarTone: 'primary' | 'new' | 'review' | 'done' | 'subtle';
  capacityHours: number;
}

export interface DeliverableItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface ReferenceLink {
  id: string;
  label: string;
  url: string;
  kind: 'Figma' | 'GitHub' | 'Document' | 'Video' | 'Link';
}

export interface ActivityEntry {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  authorRole: 'Client' | 'Agency' | 'System';
  avatarTone: 'primary' | 'new' | 'review' | 'done' | 'subtle';
  timestamp: string;
  type: 'comment' | 'status' | 'approval' | 'revision' | 'created' | 'assignment';
  message: string;
}

export interface PortalRequest {
  docId?: string;
  id: string;
  companyId?: string;
  companyName?: string;
  title: string;
  category: RequestCategory;
  priority: RequestPriority;
  status: RequestStatus;
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
  updatedTimestamp: number;
  dueDate: string;
  estimatedHours: number;
  summary: string;
  deliverables: DeliverableItem[];
  links: ReferenceLink[];
  attachments: { id: string; name: string; size: string }[];
  activity: ActivityEntry[];
  activityCount?: number;
}

export interface ChatThread {
  id: string;
  ownerId: string;
  title: string;
  rolePreset: ChatRolePreset;
  model: ChatModel;
  messageCount: number;
  updatedTimestamp: number;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  model: ChatModel;
  createdTimestamp: number;
}
