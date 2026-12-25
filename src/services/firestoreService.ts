import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { INITIAL_REQUESTS } from '../data/seedData';
import type {
  ActivityEntry,
  ChatModel,
  ChatRolePreset,
  Company,
  CompanyMember,
  CompanyPlan,
  DeliverableItem,
  PortalRequest,
  RequestCategory,
  RequestPriority,
  RequestStatus,
  UserProfileRecord,
} from '../types/portal';

export const SUPER_ADMIN_EMAIL = 'daveawesome001@gmail.com';

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function toTimestampMs(ts: unknown): number {
  if (
    ts &&
    typeof ts === 'object' &&
    'toMillis' in ts &&
    typeof (ts as Timestamp).toMillis === 'function'
  ) {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

export function generateInviteCode(companyName: string): string {
  const prefix = companyName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${suffix}`;
}

export function mapFirestoreCompany(id: string, data: Record<string, unknown>): Company {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : 'Workspace',
    plan: (data.plan as CompanyPlan) || 'Retainer',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    inviteCode: typeof data.inviteCode === 'string' ? data.inviteCode : '',
    createdTimestamp: toTimestampMs(data.createdAt),
  };
}

export function mapFirestoreMember(uid: string, data: Record<string, unknown>): CompanyMember {
  return {
    uid,
    companyId: typeof data.companyId === 'string' ? data.companyId : '',
    displayName: typeof data.displayName === 'string' ? data.displayName : 'Team Member',
    email: typeof data.email === 'string' ? data.email : '',
    role: data.role === 'owner' ? 'owner' : 'member',
    joinedTimestamp: toTimestampMs(data.joinedAt),
  };
}

export function mapFirestoreRequest(docId: string, data: Record<string, unknown>): PortalRequest {
  return {
    docId,
    id: typeof data.id === 'string' ? data.id : docId,
    companyId: typeof data.companyId === 'string' ? data.companyId : undefined,
    companyName: typeof data.companyName === 'string' ? data.companyName : undefined,
    title: typeof data.title === 'string' ? data.title : 'Untitled Request',
    category: (data.category as RequestCategory) || 'Design',
    priority: (data.priority as RequestPriority) || 'normal',
    status: (data.status as RequestStatus) || 'new',
    assigneeId: typeof data.assigneeId === 'string' ? data.assigneeId : null,
    createdAt: typeof data.createdLabel === 'string' ? data.createdLabel : '',
    updatedAt: typeof data.updatedLabel === 'string' ? data.updatedLabel : '',
    updatedTimestamp: toTimestampMs(data.updatedAt),
    dueDate: typeof data.dueDate === 'string' ? data.dueDate : '',
    estimatedHours: typeof data.estimatedHours === 'number' ? data.estimatedHours : 8,
    summary: typeof data.summary === 'string' ? data.summary : '',
    deliverables: Array.isArray(data.deliverables) ? (data.deliverables as DeliverableItem[]) : [],
    links: Array.isArray(data.links) ? (data.links as PortalRequest['links']) : [],
    attachments: Array.isArray(data.attachments)
      ? (data.attachments as PortalRequest['attachments'])
      : [],
    activityCount: typeof data.activityCount === 'number' ? data.activityCount : 0,
    activity: [],
  };
}

export function mapFirestoreActivity(id: string, data: Record<string, unknown>): ActivityEntry {
  return {
    id,
    authorId: typeof data.authorId === 'string' ? data.authorId : 'unknown',
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Member',
    authorInitials: typeof data.authorInitials === 'string' ? data.authorInitials : 'U',
    authorRole: (data.authorRole as ActivityEntry['authorRole']) || 'Client',
    avatarTone: (data.avatarTone as ActivityEntry['avatarTone']) || 'primary',
    timestamp: typeof data.timestampLabel === 'string' ? data.timestampLabel : '',
    type: (data.type as ActivityEntry['type']) || 'comment',
    message: typeof data.message === 'string' ? data.message : '',
  };
}

export async function checkIsSuperAdmin(user: User): Promise<boolean> {
  if (user.emailVerified && user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function upsertUserProfile(user: User): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const displayName = clampString(
      user.displayName || user.email?.split('@')[0] || 'IntakeFlow User',
      120,
    );

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.email) payload.email = clampString(user.email, 254);
      if (user.photoURL) payload.photoURL = clampString(user.photoURL, 500);
      await setDoc(ref, payload);
      return {
        uid: user.uid,
        displayName,
        email: user.email || '',
        photoURL: user.photoURL || undefined,
        companyId: null,
        companyName: null,
        companyRole: null,
      };
    }

    const existing = snap.data();
    await updateDoc(ref, {
      displayName,
      ...(user.email ? { email: clampString(user.email, 254) } : {}),
      ...(user.photoURL ? { photoURL: clampString(user.photoURL, 500) } : {}),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: user.uid,
      displayName,
      email: typeof existing.email === 'string' ? existing.email : user.email || '',
      photoURL: typeof existing.photoURL === 'string' ? existing.photoURL : undefined,
      companyId: typeof existing.companyId === 'string' ? existing.companyId : null,
      companyName: typeof existing.companyName === 'string' ? existing.companyName : null,
      companyRole:
        existing.companyRole === 'owner' || existing.companyRole === 'member'
          ? existing.companyRole
          : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCompanyWorkspace(params: {
  user: User;
  companyName: string;
  plan?: CompanyPlan;
  bindCreatorProfile?: boolean;
}): Promise<Company> {
  const path = 'companies';
  try {
    const cleanName = clampString(params.companyName, 100);
    const plan: CompanyPlan = params.plan ?? 'Retainer';
    const companyRef = doc(collection(db, 'companies'));
    const inviteCode = generateInviteCode(cleanName);
    const displayName = clampString(
      params.user.displayName || params.user.email?.split('@')[0] || 'Workspace Owner',
      120,
    );

    const batch = writeBatch(db);

    batch.set(companyRef, {
      name: cleanName,
      plan,
      ownerId: params.user.uid,
      inviteCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const inviteRef = doc(db, 'companyInvites', inviteCode);
    batch.set(inviteRef, {
      code: inviteCode,
      companyId: companyRef.id,
      companyName: cleanName,
      createdBy: params.user.uid,
      createdAt: serverTimestamp(),
    });

    if (params.bindCreatorProfile !== false) {
      const memberRef = doc(db, 'companies', companyRef.id, 'members', params.user.uid);
      batch.set(memberRef, {
        uid: params.user.uid,
        companyId: companyRef.id,
        displayName,
        ...(params.user.email ? { email: clampString(params.user.email, 254) } : {}),
        role: 'owner',
        joinedAt: serverTimestamp(),
      });

      const userRef = doc(db, 'users', params.user.uid);
      batch.update(userRef, {
        companyId: companyRef.id,
        companyName: cleanName,
        companyRole: 'owner',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      id: companyRef.id,
      name: cleanName,
      plan,
      ownerId: params.user.uid,
      inviteCode,
      createdTimestamp: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinCompanyByInviteCode(
  user: User,
  rawCode: string,
): Promise<{ companyId: string; companyName: string }> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (code.length < 6) {
    throw new Error('Please enter a valid invite code (for example, ACME-7K2P).');
  }

  const invitePath = `companyInvites/${code}`;
  let companyId = '';
  let companyName = '';

  try {
    const inviteSnap = await getDoc(doc(db, 'companyInvites', code));
    if (!inviteSnap.exists()) {
      throw new Error('Invite code not found. Double-check the code with your workspace owner or agency.');
    }
    const inviteData = inviteSnap.data();
    companyId = String(inviteData.companyId ?? '');
    companyName = String(inviteData.companyName ?? 'Company Workspace');
    if (!companyId) {
      throw new Error('Invite code is invalid or expired.');
    }
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Invite code') || error.message.includes('valid invite'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, invitePath);
  }

  const memberPath = `companies/${companyId}/members/${user.uid}`;
  try {
    const displayName = clampString(
      user.displayName || user.email?.split('@')[0] || 'Team Member',
      120,
    );
    const batch = writeBatch(db);

    batch.set(doc(db, 'companies', companyId, 'members', user.uid), {
      uid: user.uid,
      companyId,
      displayName,
      ...(user.email ? { email: clampString(user.email, 254) } : {}),
      role: 'member',
      inviteCode: code,
      joinedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', user.uid), {
      companyId,
      companyName: clampString(companyName, 100),
      companyRole: 'member',
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { companyId, companyName };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, memberPath);
  }
}

export async function regenerateCompanyInviteCode(
  company: Company,
  actorUid: string,
): Promise<string> {
  const newCode = generateInviteCode(company.name);
  const path = `companies/${company.id}`;
  try {
    const batch = writeBatch(db);
    if (company.inviteCode) {
      batch.delete(doc(db, 'companyInvites', company.inviteCode));
    }
    batch.set(doc(db, 'companyInvites', newCode), {
      code: newCode,
      companyId: company.id,
      companyName: clampString(company.name, 100),
      createdBy: actorUid,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'companies', company.id), {
      inviteCode: newCode,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCompanyPlan(
  companyId: string,
  plan: CompanyPlan,
): Promise<void> {
  const path = `companies/${companyId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId), {
      plan,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadCompanyMembers(companyId: string): Promise<CompanyMember[]> {
  const path = `companies/${companyId}/members`;
  try {
    const snap = await getDocs(collection(db, 'companies', companyId, 'members'));
    return snap.docs
      .map((d) => mapFirestoreMember(d.id, d.data()))
      .sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : a.joinedTimestamp - b.joinedTimestamp));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function removeCompanyMember(companyId: string, memberUid: string): Promise<void> {
  const path = `companies/${companyId}/members/${memberUid}`;
  try {
    await deleteDoc(doc(db, 'companies', companyId, 'members', memberUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadAllCompanies(): Promise<Company[]> {
  const path = 'companies';
  try {
    const snap = await getDocs(collection(db, 'companies'));
    return snap.docs
      .map((d) => mapFirestoreCompany(d.id, d.data()))
      .sort((a, b) => b.createdTimestamp - a.createdTimestamp);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedSampleRequests(
  ownerId: string,
  companyId: string,
  companyName: string,
): Promise<string | null> {
  const path = 'requests';
  try {
    const batch = writeBatch(db);
    let firstDocId: string | null = null;

    for (const req of INITIAL_REQUESTS) {
      const reqRef = doc(collection(db, 'requests'));
      if (!firstDocId) firstDocId = reqRef.id;

      batch.set(reqRef, {
        id: req.id,
        companyId,
        companyName: clampString(companyName, 100),
        ownerId,
        title: clampString(req.title, 160),
        category: req.category,
        priority: req.priority,
        status: req.status,
        assigneeId: req.assigneeId,
        createdLabel: clampString(req.createdAt, 40),
        updatedLabel: clampString(req.updatedAt, 40),
        dueDate: clampString(req.dueDate, 40),
        estimatedHours: Math.max(0, Math.min(500, req.estimatedHours)),
        summary: clampString(req.summary, 4000),
        deliverables: req.deliverables.slice(0, 25),
        links: req.links.slice(0, 15),
        attachments: req.attachments.slice(0, 15),
        activityCount: req.activity.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const entry of req.activity) {
        const actRef = doc(collection(db, 'requests', reqRef.id, 'activity'));
        batch.set(actRef, {
          authorId: clampString(entry.authorId, 128),
          ownerId,
          companyId,
          authorName: clampString(entry.authorName, 100),
          authorInitials: clampString(entry.authorInitials, 4),
          authorRole: entry.authorRole,
          avatarTone: entry.avatarTone,
          timestampLabel: clampString(entry.timestamp, 60),
          type: entry.type,
          message: clampString(entry.message, 2000),
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    return firstDocId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createPortalRequest(
  ownerId: string,
  companyId: string,
  companyName: string,
  req: PortalRequest,
): Promise<string> {
  const path = 'requests';
  try {
    const batch = writeBatch(db);
    const reqRef = doc(collection(db, 'requests'));

    batch.set(reqRef, {
      id: clampString(req.id, 32),
      companyId,
      companyName: clampString(companyName, 100),
      ownerId,
      title: clampString(req.title, 160),
      category: req.category,
      priority: req.priority,
      status: req.status,
      assigneeId: req.assigneeId,
      createdLabel: clampString(req.createdAt, 40),
      updatedLabel: clampString(req.updatedAt, 40),
      dueDate: clampString(req.dueDate, 40),
      estimatedHours: Math.max(0, Math.min(500, req.estimatedHours)),
      summary: clampString(req.summary, 4000),
      deliverables: req.deliverables.slice(0, 25),
      links: req.links.slice(0, 15),
      attachments: req.attachments.slice(0, 15),
      activityCount: req.activity.length,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const entry of req.activity) {
      const actRef = doc(collection(db, 'requests', reqRef.id, 'activity'));
      batch.set(actRef, {
        authorId: clampString(entry.authorId, 128),
        ownerId,
        companyId,
        authorName: clampString(entry.authorName, 100),
        authorInitials: clampString(entry.authorInitials, 4),
        authorRole: entry.authorRole,
        avatarTone: entry.avatarTone,
        timestampLabel: clampString(entry.timestamp, 60),
        type: entry.type,
        message: clampString(entry.message, 2000),
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return reqRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRequestStatusInDb(
  ownerId: string,
  companyId: string,
  docId: string,
  status: RequestStatus,
  updatedLabel: string,
  activityEntry: ActivityEntry,
  updatedDeliverables?: DeliverableItem[],
): Promise<void> {
  const path = `requests/${docId}`;
  try {
    const batch = writeBatch(db);
    const reqRef = doc(db, 'requests', docId);
    const actRef = doc(collection(db, 'requests', docId, 'activity'));

    batch.update(reqRef, {
      status,
      updatedLabel: clampString(updatedLabel, 40),
      updatedAt: serverTimestamp(),
      activityCount: increment(1),
      ...(updatedDeliverables ? { deliverables: updatedDeliverables.slice(0, 25) } : {}),
    });

    batch.set(actRef, {
      authorId: clampString(activityEntry.authorId, 128),
      ownerId,
      companyId,
      authorName: clampString(activityEntry.authorName, 100),
      authorInitials: clampString(activityEntry.authorInitials, 4),
      authorRole: activityEntry.authorRole,
      avatarTone: activityEntry.avatarTone,
      timestampLabel: clampString(activityEntry.timestamp, 60),
      type: activityEntry.type,
      message: clampString(activityEntry.message, 2000),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRequestFieldInDb(
  docId: string,
  updates:
    | { priority: RequestPriority; updatedLabel: string }
    | { category: RequestCategory; updatedLabel: string }
    | { deliverables: DeliverableItem[]; updatedLabel: string },
): Promise<void> {
  const path = `requests/${docId}`;
  try {
    await updateDoc(doc(db, 'requests', docId), {
      ...updates,
      updatedLabel: clampString(updates.updatedLabel, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignRequestInDb(
  ownerId: string,
  companyId: string,
  docId: string,
  assigneeId: string | null,
  updatedLabel: string,
  activityEntry: ActivityEntry,
): Promise<void> {
  const path = `requests/${docId}`;
  try {
    const batch = writeBatch(db);
    const reqRef = doc(db, 'requests', docId);
    const actRef = doc(collection(db, 'requests', docId, 'activity'));

    batch.update(reqRef, {
      assigneeId,
      updatedLabel: clampString(updatedLabel, 40),
      updatedAt: serverTimestamp(),
      activityCount: increment(1),
    });

    batch.set(actRef, {
      authorId: clampString(activityEntry.authorId, 128),
      ownerId,
      companyId,
      authorName: clampString(activityEntry.authorName, 100),
      authorInitials: clampString(activityEntry.authorInitials, 4),
      authorRole: activityEntry.authorRole,
      avatarTone: activityEntry.avatarTone,
      timestampLabel: clampString(activityEntry.timestamp, 60),
      type: activityEntry.type,
      message: clampString(activityEntry.message, 2000),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addActivityCommentInDb(
  ownerId: string,
  companyId: string,
  docId: string,
  updatedLabel: string,
  entry: ActivityEntry,
): Promise<void> {
  const path = `requests/${docId}/activity`;
  try {
    const batch = writeBatch(db);
    const reqRef = doc(db, 'requests', docId);
    const actRef = doc(collection(db, 'requests', docId, 'activity'));

    batch.update(reqRef, {
      activityCount: increment(1),
      updatedLabel: clampString(updatedLabel, 40),
      updatedAt: serverTimestamp(),
    });

    batch.set(actRef, {
      authorId: clampString(entry.authorId, 128),
      ownerId,
      companyId,
      authorName: clampString(entry.authorName, 100),
      authorInitials: clampString(entry.authorInitials, 4),
      authorRole: entry.authorRole,
      avatarTone: entry.avatarTone,
      timestampLabel: clampString(entry.timestamp, 60),
      type: entry.type,
      message: clampString(entry.message, 2000),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRequestInDb(docId: string): Promise<void> {
  const path = `requests/${docId}`;
  try {
    await deleteDoc(doc(db, 'requests', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createChatThread(
  ownerId: string,
  title: string,
  rolePreset: ChatRolePreset,
  model: ChatModel,
): Promise<string> {
  const path = 'chats';
  try {
    const ref = doc(collection(db, 'chats'));
    await setDoc(ref, {
      ownerId,
      title: clampString(title || 'New conversation', 120),
      rolePreset,
      model,
      messageCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChatThreadConfig(
  chatId: string,
  rolePreset: ChatRolePreset,
  model: ChatModel,
): Promise<void> {
  const path = `chats/${chatId}`;
  try {
    await updateDoc(doc(db, 'chats', chatId), {
      rolePreset,
      model,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function appendChatTurn(
  ownerId: string,
  chatId: string,
  userContent: string,
  assistantContent: string,
  model: ChatModel,
  nextTitle?: string,
): Promise<void> {
  const path = `chats/${chatId}/messages`;
  try {
    const batch = writeBatch(db);
    const chatRef = doc(db, 'chats', chatId);
    const userMsgRef = doc(collection(db, 'chats', chatId, 'messages'));
    const assistantMsgRef = doc(collection(db, 'chats', chatId, 'messages'));

    batch.set(userMsgRef, {
      ownerId,
      role: 'user',
      content: clampString(userContent, 16000),
      model,
      createdAt: serverTimestamp(),
    });

    batch.set(assistantMsgRef, {
      ownerId,
      role: 'assistant',
      content: clampString(assistantContent, 16000),
      model,
      createdAt: serverTimestamp(),
    });

    batch.update(chatRef, {
      messageCount: increment(2),
      ...(nextTitle ? { title: clampString(nextTitle, 120) } : {}),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteChatThread(chatId: string): Promise<void> {
  const path = `chats/${chatId}`;
  try {
    await deleteDoc(doc(db, 'chats', chatId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getCompanyDoc(companyId: string): Promise<Company | null> {
  const path = `companies/${companyId}`;
  try {
    const snap = await getDoc(doc(db, 'companies', companyId));
    if (!snap.exists()) return null;
    return mapFirestoreCompany(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
