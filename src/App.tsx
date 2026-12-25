import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { SignInScreen } from './components/auth/SignInScreen';
import { WorkspaceOnboarding } from './components/auth/WorkspaceOnboarding';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { STATUS_META } from './components/ui/Badges';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { Toast, type ToastMessage } from './components/ui/Toast';
import { AssistantView } from './components/views/AssistantView';
import { ClientsTeamsView } from './components/views/ClientsTeamsView';
import { DashboardView } from './components/views/DashboardView';
import { NewRequestView } from './components/views/NewRequestView';
import { RequestDetailView } from './components/views/RequestDetailView';
import { TriageBoardView } from './components/views/TriageBoardView';
import {
  CLIENT_USER,
  formatActivityTimestamp,
  formatShortDate,
  getMemberById,
} from './data/seedData';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  addActivityCommentInDb,
  appendChatTurn,
  assignRequestInDb,
  checkIsSuperAdmin,
  createChatThread,
  createCompanyWorkspace,
  createPortalRequest,
  deleteChatThread,
  deleteRequestInDb,
  getCompanyDoc,
  joinCompanyByInviteCode,
  loadAllCompanies,
  mapFirestoreActivity,
  mapFirestoreRequest,
  regenerateCompanyInviteCode,
  removeCompanyMember,
  seedSampleRequests,
  updateChatThreadConfig,
  updateCompanyPlan,
  updateRequestFieldInDb,
  updateRequestStatusInDb,
  upsertUserProfile,
} from './services/firestoreService';
import type {
  ActivityEntry,
  AppPage,
  ChatMessage,
  ChatModel,
  ChatRolePreset,
  ChatThread,
  Company,
  CompanyPlan,
  PortalRequest,
  RequestCategory,
  RequestPriority,
  RequestStatus,
  UserProfileRecord,
  ViewMode,
} from './types/portal';

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function tsToMs(ts: unknown): number {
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

function PortalApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(null);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [activeCompany, setActiveCompany] = useState<Company | null>(null);
  const [companyFilter, setCompanyFilter] = useState<string>('all');

  const [requests, setRequests] = useState<PortalRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [viewMode, setViewMode] = useState<ViewMode>('client');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [activeActivity, setActiveActivity] = useState<ActivityEntry[]>([]);

  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Auth listener + RBAC role & workspace bootstrap
  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);

      if (!nextUser) {
        setAuthReady(true);
        setProfileReady(true);
        setIsSuperAdmin(false);
        setUserProfile(null);
        setCompanies([]);
        setActiveCompany(null);
        setCompanyFilter('all');
        setRequests([]);
        setActiveActivity([]);
        setChatThreads([]);
        setChatMessages([]);
        setSelectedDocId(null);
        setActiveChatId(null);
        setActivePage('dashboard');
        setViewMode('client');
        setRequestsLoading(false);
        return;
      }

      setProfileReady(false);
      setAuthReady(true);

      try {
        const [profile, adminFlag] = await Promise.all([
          upsertUserProfile(nextUser),
          checkIsSuperAdmin(nextUser),
        ]);
        if (!active) return;

        setUserProfile(profile);
        setIsSuperAdmin(adminFlag);

        if (adminFlag) {
          setViewMode('agency');
          setActivePage('triage-board');
          const all = await loadAllCompanies();
          if (!active) return;
          setCompanies(all);
          setActiveCompany(all[0] ?? null);
        } else {
          setViewMode('client');
          setActivePage('dashboard');
          setCompanies([]);
          if (profile.companyId) {
            const comp = await getCompanyDoc(profile.companyId);
            if (!active) return;
            setActiveCompany(comp);
          } else {
            setActiveCompany(null);
          }
        }
      } catch (err) {
        console.error('RBAC bootstrap error:', err);
      } finally {
        if (active) setProfileReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const uid = user?.uid ?? null;
  const activeCompanyId = isSuperAdmin ? null : userProfile?.companyId ?? null;
  const effectiveViewMode: ViewMode = isSuperAdmin ? viewMode : 'client';

  // Live Firestore listener: Super Admin sees all companies; client sees only their companyId
  useEffect(() => {
    if (!authReady || !profileReady || !uid) return;
    if (!isSuperAdmin && !activeCompanyId) {
      setRequests([]);
      setRequestsLoading(false);
      return;
    }

    setRequestsLoading(true);
    const path = 'requests';
    const q = isSuperAdmin
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('companyId', '==', activeCompanyId), limit(100));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next = snapshot.docs
          .map((docSnap) => mapFirestoreRequest(docSnap.id, docSnap.data()))
          .sort((a, b) => b.updatedTimestamp - a.updatedTimestamp);
        setRequests(next);
        setRequestsLoading(false);
        setSelectedDocId((prev) => {
          if (prev && next.some((r) => r.docId === prev)) return prev;
          return next[0]?.docId ?? null;
        });
      },
      (error) => {
        setRequestsLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, profileReady, uid, isSuperAdmin, activeCompanyId]);

  // Live Firestore listener: active request's shared activity subcollection
  // No ownerId filter so all coworkers in the same company see the full thread.
  useEffect(() => {
    setActiveActivity([]);
    if (!authReady || !profileReady || !uid || !selectedDocId || activePage !== 'request-detail') {
      return;
    }
    const path = `requests/${selectedDocId}/activity`;
    const q = query(collection(db, 'requests', selectedDocId, 'activity'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({
            entry: mapFirestoreActivity(d.id, d.data()),
            ms: tsToMs(d.data().createdAt),
          }))
          .sort((a, b) => a.ms - b.ms)
          .map((item) => item.entry);
        setActiveActivity(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, profileReady, uid, selectedDocId, activePage]);

  // Live Firestore listener: personal Gemini chat threads (strictly private per user)
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = 'chats';
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(25));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: ChatThread[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId ?? uid),
              title: typeof data.title === 'string' ? data.title : 'New conversation',
              rolePreset: (data.rolePreset as ChatRolePreset) || 'strategist',
              model: (data.model as ChatModel) || 'gemini-helium',
              messageCount: typeof data.messageCount === 'number' ? data.messageCount : 0,
              updatedTimestamp: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.updatedTimestamp - a.updatedTimestamp);
        setChatThreads(next);
        setActiveChatId((prev) => {
          if (prev && next.some((t) => t.id === prev)) return prev;
          return next[0]?.id ?? null;
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Live Firestore listener: messages for active chat thread
  useEffect(() => {
    if (!authReady || !uid || !activeChatId) {
      setChatMessages([]);
      return;
    }
    const path = `chats/${activeChatId}/messages`;
    const q = query(
      collection(db, 'chats', activeChatId, 'messages'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: ChatMessage[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId ?? uid),
              role: data.role === 'assistant' ? ('assistant' as const) : ('user' as const),
              content: typeof data.content === 'string' ? data.content : '',
              model: (data.model as ChatModel) || 'gemini-helium',
              createdTimestamp: tsToMs(data.createdAt),
            };
          })
          .sort((a, b) => a.createdTimestamp - b.createdTimestamp);
        setChatMessages(next);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, uid, activeChatId]);

  const userName = user?.displayName || user?.email?.split('@')[0] || CLIENT_USER.name;
  const userEmail = user?.email || CLIENT_USER.email;
  const userInitials = getInitials(userName);

  const visibleRequests = useMemo(() => {
    if (isSuperAdmin && companyFilter !== 'all') {
      return requests.filter((r) => r.companyId === companyFilter);
    }
    return requests;
  }, [requests, isSuperAdmin, companyFilter]);

  const workspaceLabel = useMemo(() => {
    if (isSuperAdmin) {
      if (companyFilter !== 'all') {
        const found = companies.find((c) => c.id === companyFilter);
        return found ? found.name : 'Selected Company';
      }
      return companies.length > 0 ? `All Clients (${companies.length})` : 'Agency Workspace';
    }
    return activeCompany?.name ?? userProfile?.companyName ?? 'Company Workspace';
  }, [isSuperAdmin, companyFilter, companies, activeCompany?.name, userProfile?.companyName]);

  const nextIdNumber = useMemo(() => {
    const maxNum = requests.reduce((max, r) => {
      const match = r.id.match(/(\d+)$/);
      const num = match ? Number.parseInt(match[1], 10) : 1000;
      return num > max ? num : max;
    }, 1043);
    return maxNum + 1;
  }, [requests]);

  const selectedRequest = useMemo(() => {
    const found = requests.find((r) => r.docId === selectedDocId) ?? requests[0] ?? null;
    if (!found) return null;
    return { ...found, activity: activeActivity };
  }, [requests, selectedDocId, activeActivity]);

  const reviewCount = useMemo(
    () => visibleRequests.filter((r) => r.status === 'review').length,
    [visibleRequests],
  );
  const newCount = useMemo(
    () => visibleRequests.filter((r) => r.status === 'new').length,
    [visibleRequests],
  );

  const getActor = () => {
    if (effectiveViewMode === 'client') {
      return {
        id: uid ?? CLIENT_USER.id,
        name: userName,
        initials: userInitials,
        role: 'Client' as const,
        tone: 'primary' as const,
      };
    }
    return {
      id: uid ?? 'vanguard-admin',
      name: 'Vanguard Admin',
      initials: 'VS',
      role: 'Agency' as const,
      tone: 'review' as const,
    };
  };

  const handleNavigate = (page: AppPage) => {
    if (page === 'triage-board' && !isSuperAdmin) {
      setActivePage('dashboard');
      return;
    }
    if (page === 'triage-board') {
      setViewMode('agency');
    } else if (page === 'dashboard' && !isSuperAdmin) {
      setViewMode('client');
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleViewModeChange = (mode: ViewMode) => {
    if (!isSuperAdmin) return;
    setViewMode(mode);
    if (
      activePage !== 'request-detail' &&
      activePage !== 'new-request' &&
      activePage !== 'assistant' &&
      activePage !== 'clients'
    ) {
      setActivePage(mode === 'agency' ? 'triage-board' : 'dashboard');
    }
  };

  const handleSelectRequest = (docId: string) => {
    setSelectedDocId(docId);
    setActivePage('request-detail');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOnboardingCreateCompany = async (name: string, plan: CompanyPlan) => {
    if (!user) return;
    const company = await createCompanyWorkspace({
      user,
      companyName: name,
      plan,
      bindCreatorProfile: true,
    });
    setActiveCompany(company);
    setUserProfile((prev) =>
      prev
        ? {
            ...prev,
            companyId: company.id,
            companyName: company.name,
            companyRole: 'owner',
          }
        : {
            uid: user.uid,
            displayName: userName,
            email: userEmail,
            companyId: company.id,
            companyName: company.name,
            companyRole: 'owner',
          },
    );
    setActivePage('dashboard');
    showToast(`Created ${company.name}. Invite code: ${company.inviteCode}`);
  };

  const handleOnboardingJoinCompany = async (inviteCode: string) => {
    if (!user) return;
    const joined = await joinCompanyByInviteCode(user, inviteCode);
    const comp = await getCompanyDoc(joined.companyId);
    setActiveCompany(comp);
    setUserProfile((prev) =>
      prev
        ? {
            ...prev,
            companyId: joined.companyId,
            companyName: joined.companyName,
            companyRole: 'member',
          }
        : {
            uid: user.uid,
            displayName: userName,
            email: userEmail,
            companyId: joined.companyId,
            companyName: joined.companyName,
            companyRole: 'member',
          },
    );
    setActivePage('dashboard');
    showToast(`Joined ${joined.companyName}.`);
  };

  const handleAdminCreateCompany = async (name: string, plan: CompanyPlan) => {
    if (!user || !isSuperAdmin) return;
    const company = await createCompanyWorkspace({
      user,
      companyName: name,
      plan,
      bindCreatorProfile: false,
    });
    setCompanies((prev) => [company, ...prev]);
    if (!activeCompany) setActiveCompany(company);
    showToast(`Created ${company.name}. Invite code: ${company.inviteCode}`);
  };

  const handleRegenerateInvite = async (company: Company) => {
    if (!uid) return;
    try {
      const nextCode = await regenerateCompanyInviteCode(company, uid);
      setCompanies((prev) =>
        prev.map((c) => (c.id === company.id ? { ...c, inviteCode: nextCode } : c)),
      );
      setActiveCompany((prev) =>
        prev && prev.id === company.id ? { ...prev, inviteCode: nextCode } : prev,
      );
      showToast(`Rotated invite code to ${nextCode}.`);
    } catch (err) {
      showToast('Failed to rotate invite code.');
      console.error(err);
    }
  };

  const handleUpdateCompanyPlan = async (companyId: string, plan: CompanyPlan) => {
    if (!isSuperAdmin) return;
    try {
      await updateCompanyPlan(companyId, plan);
      setCompanies((prev) => prev.map((c) => (c.id === companyId ? { ...c, plan } : c)));
      showToast(`Updated workspace plan to ${plan}.`);
    } catch (err) {
      showToast('Failed to update plan.');
      console.error(err);
    }
  };

  const handleRemoveMember = async (companyId: string, memberUid: string) => {
    try {
      await removeCompanyMember(companyId, memberUid);
      showToast('Removed team member from workspace.');
    } catch (err) {
      showToast('Failed to remove team member.');
      console.error(err);
    }
  };

  const handleLoadSamples = async () => {
    if (!user || !uid || seeding) return;
    setSeeding(true);
    try {
      let targetCompanyId = isSuperAdmin
        ? (companyFilter !== 'all' ? companyFilter : companies[0]?.id ?? null)
        : activeCompany?.id ?? userProfile?.companyId ?? null;
      let targetCompanyName = isSuperAdmin
        ? companies.find((c) => c.id === targetCompanyId)?.name ?? null
        : activeCompany?.name ?? userProfile?.companyName ?? null;

      if (!targetCompanyId && isSuperAdmin) {
        const defaultCompany = await createCompanyWorkspace({
          user,
          companyName: 'Acme Corp',
          plan: 'Retainer',
          bindCreatorProfile: false,
        });
        setCompanies((prev) => [defaultCompany, ...prev]);
        setActiveCompany(defaultCompany);
        targetCompanyId = defaultCompany.id;
        targetCompanyName = defaultCompany.name;
      }

      if (!targetCompanyId || !targetCompanyName) {
        showToast('Create or join a company workspace first.');
        return;
      }

      const firstId = await seedSampleRequests(uid, targetCompanyId, targetCompanyName);
      if (firstId) setSelectedDocId(firstId);
      showToast(`Loaded 6 sample requests for ${targetCompanyName}.`);
    } catch (err) {
      showToast('Could not load sample requests.');
      console.error(err);
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateRequest = async (newRequest: PortalRequest) => {
    if (!uid) return;

    const targetCompanyId = isSuperAdmin
      ? newRequest.companyId ?? (companyFilter !== 'all' ? companyFilter : companies[0]?.id)
      : activeCompany?.id ?? userProfile?.companyId ?? undefined;
    const targetCompanyName = isSuperAdmin
      ? newRequest.companyName ?? companies.find((c) => c.id === targetCompanyId)?.name
      : activeCompany?.name ?? userProfile?.companyName ?? undefined;

    if (!targetCompanyId || !targetCompanyName) {
      showToast(
        isSuperAdmin
          ? 'Create a client company first in Clients & Teams.'
          : 'Your workspace is not ready yet.',
      );
      if (isSuperAdmin) setActivePage('clients');
      return;
    }

    try {
      const actor = getActor();
      const requestWithActor: PortalRequest = {
        ...newRequest,
        companyId: targetCompanyId,
        companyName: targetCompanyName,
        activity: newRequest.activity.map((entry) => ({
          ...entry,
          authorId: actor.id,
          authorName: actor.name,
          authorInitials: actor.initials,
          authorRole: actor.role,
        })),
      };
      const docId = await createPortalRequest(
        uid,
        targetCompanyId,
        targetCompanyName,
        requestWithActor,
      );
      setSelectedDocId(docId);
      setActivePage('request-detail');
      showToast(`Saved ${newRequest.id} under ${targetCompanyName}.`);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (err) {
      showToast('Failed to submit request.');
      console.error(err);
    }
  };

  const resolveRequestCompanyId = (target: PortalRequest): string => {
    return target.companyId ?? activeCompany?.id ?? userProfile?.companyId ?? '';
  };

  const handleUpdateStatus = async (docId: string, status: RequestStatus) => {
    if (!uid) return;
    const target = requests.find((r) => r.docId === docId);
    if (!target || target.status === status) return;
    const now = new Date();
    const actor = getActor();
    try {
      await updateRequestStatusInDb(
        uid,
        resolveRequestCompanyId(target),
        docId,
        status,
        formatShortDate(now),
        {
          id: `tmp-${Date.now()}`,
          authorId: actor.id,
          authorName: actor.name,
          authorInitials: actor.initials,
          authorRole: actor.role,
          avatarTone: actor.tone,
          timestamp: formatActivityTimestamp(now),
          type: 'status',
          message: `Moved status from ${STATUS_META[target.status].label} to ${STATUS_META[status].label}.`,
        },
      );
      showToast(`${target.id} moved to ${STATUS_META[status].label}.`);
    } catch (err) {
      showToast('Failed to update status.');
      console.error(err);
    }
  };

  const handleUpdatePriority = async (docId: string, priority: RequestPriority) => {
    const target = requests.find((r) => r.docId === docId);
    if (!target) return;
    try {
      await updateRequestFieldInDb(docId, {
        priority,
        updatedLabel: formatShortDate(new Date()),
      });
      showToast(`Updated ${target.id} priority to ${priority}.`);
    } catch (err) {
      showToast('Failed to update priority.');
      console.error(err);
    }
  };

  const handleUpdateCategory = async (docId: string, category: RequestCategory) => {
    try {
      await updateRequestFieldInDb(docId, {
        category,
        updatedLabel: formatShortDate(new Date()),
      });
    } catch (err) {
      showToast('Failed to update category.');
      console.error(err);
    }
  };

  const handleAssign = async (docId: string, assigneeId: string | null) => {
    if (!uid) return;
    const target = requests.find((r) => r.docId === docId);
    if (!target || target.assigneeId === assigneeId) return;
    const now = new Date();
    const actor = getActor();
    const member = getMemberById(assigneeId);
    try {
      await assignRequestInDb(
        uid,
        resolveRequestCompanyId(target),
        docId,
        assigneeId,
        formatShortDate(now),
        {
          id: `tmp-${Date.now()}`,
          authorId: actor.id,
          authorName: actor.name,
          authorInitials: actor.initials,
          authorRole: actor.role,
          avatarTone: actor.tone,
          timestamp: formatActivityTimestamp(now),
          type: 'assignment',
          message: member
            ? `Assigned request to ${member.name}.`
            : 'Returned request to unassigned triage queue.',
        },
      );
      showToast(
        member
          ? `Assigned ${target.id} to ${member.shortName}.`
          : `${target.id} moved to Triaging.`,
      );
    } catch (err) {
      showToast('Failed to update assignee.');
      console.error(err);
    }
  };

  const handleToggleDeliverable = async (docId: string, deliverableId: string) => {
    const target = requests.find((r) => r.docId === docId);
    if (!target) return;
    const updatedDeliverables = target.deliverables.map((d) =>
      d.id === deliverableId ? { ...d, completed: !d.completed } : d,
    );
    try {
      await updateRequestFieldInDb(docId, {
        deliverables: updatedDeliverables,
        updatedLabel: formatShortDate(new Date()),
      });
    } catch (err) {
      showToast('Failed to update deliverable.');
      console.error(err);
    }
  };

  const handleAddComment = async (docId: string, message: string, authorId: string) => {
    if (!uid) return;
    const target = requests.find((r) => r.docId === docId);
    if (!target) return;
    const now = new Date();
    const isClient = effectiveViewMode === 'client';
    const member = isClient ? undefined : getMemberById(authorId);
    try {
      await addActivityCommentInDb(
        uid,
        resolveRequestCompanyId(target),
        docId,
        formatShortDate(now),
        {
          id: `tmp-${Date.now()}`,
          authorId: isClient ? uid : authorId,
          authorName: isClient ? userName : member?.shortName ?? 'Vanguard Team',
          authorInitials: isClient ? userInitials : member?.initials ?? 'VS',
          authorRole: isClient ? 'Client' : 'Agency',
          avatarTone: isClient ? 'primary' : member?.avatarTone ?? 'review',
          timestamp: formatActivityTimestamp(now),
          type: 'comment',
          message,
        },
      );
      showToast('Comment posted.');
    } catch (err) {
      showToast('Failed to post comment.');
      console.error(err);
    }
  };

  const handleApprove = async (docId: string) => {
    if (!uid) return;
    const target = requests.find((r) => r.docId === docId);
    if (!target) return;
    const now = new Date();
    const actor = getActor();
    try {
      await updateRequestStatusInDb(
        uid,
        resolveRequestCompanyId(target),
        docId,
        'done',
        formatShortDate(now),
        {
          id: `tmp-${Date.now()}`,
          authorId: actor.id,
          authorName: actor.name,
          authorInitials: actor.initials,
          authorRole: actor.role,
          avatarTone: 'done',
          timestamp: formatActivityTimestamp(now),
          type: 'approval',
          message: 'Approved deliverable and marked request Completed.',
        },
        target.deliverables.map((d) => ({ ...d, completed: true })),
      );
      showToast(`${target.id} approved and marked Completed.`);
    } catch (err) {
      showToast('Failed to approve deliverable.');
      console.error(err);
    }
  };

  const handleRequestRevisions = async (docId: string, feedback: string) => {
    if (!uid) return;
    const target = requests.find((r) => r.docId === docId);
    if (!target) return;
    const now = new Date();
    const actor = getActor();
    try {
      await updateRequestStatusInDb(
        uid,
        resolveRequestCompanyId(target),
        docId,
        'progress',
        formatShortDate(now),
        {
          id: `tmp-${Date.now()}`,
          authorId: actor.id,
          authorName: actor.name,
          authorInitials: actor.initials,
          authorRole: actor.role,
          avatarTone: actor.tone,
          timestamp: formatActivityTimestamp(now),
          type: 'revision',
          message: `Requested revisions (returned to In Progress): ${feedback}`,
        },
      );
      showToast(`Revision notes sent for ${target.id}.`);
    } catch (err) {
      showToast('Failed to send revisions.');
      console.error(err);
    }
  };

  const handleDeleteRequest = async (docId: string) => {
    const target = requests.find((r) => r.docId === docId);
    try {
      await deleteRequestInDb(docId);
      setActivePage(effectiveViewMode === 'agency' ? 'triage-board' : 'dashboard');
      showToast(`Removed ${target?.id ?? 'request'}.`);
    } catch (err) {
      showToast('Failed to delete request.');
      console.error(err);
    }
  };

  const handleCreateChatThread = async (
    rolePreset: ChatRolePreset,
    model: ChatModel,
  ): Promise<string | null> => {
    if (!uid) return null;
    try {
      const id = await createChatThread(uid, 'New conversation', rolePreset, model);
      setActiveChatId(id);
      return id;
    } catch (err) {
      showToast('Could not create chat thread.');
      console.error(err);
      return null;
    }
  };

  const handleUpdateChatConfig = async (
    threadId: string,
    rolePreset: ChatRolePreset,
    model: ChatModel,
  ) => {
    try {
      await updateChatThreadConfig(threadId, rolePreset, model);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveChatTurn = async (
    threadId: string,
    userText: string,
    assistantText: string,
    model: ChatModel,
    isFirstTurn: boolean,
  ) => {
    if (!uid) return;
    const derivedTitle = isFirstTurn
      ? userText.length > 48
        ? `${userText.slice(0, 48).trim()}...`
        : userText
      : undefined;
    await appendChatTurn(uid, threadId, userText, assistantText, model, derivedTitle);
  };

  const handleDeleteChatThread = async (threadId: string) => {
    try {
      await deleteChatThread(threadId);
      if (activeChatId === threadId) {
        setActiveChatId(null);
      }
      showToast('Conversation deleted.');
    } catch (err) {
      showToast('Could not delete conversation.');
      console.error(err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Signed out.');
    } catch (err) {
      console.error(err);
    }
  };

  if (!authReady || (user && !profileReady)) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="inline-flex items-center gap-2.5 text-[14px] text-on-surface-secondary">
          <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
          <span>Loading IntakeFlow...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <SignInScreen />;
  }

  if (!isSuperAdmin && !userProfile?.companyId) {
    return (
      <WorkspaceOnboarding
        userName={userName}
        userEmail={userEmail}
        onCreateCompany={handleOnboardingCreateCompany}
        onJoinCompany={handleOnboardingJoinCompany}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  const showLoadSamples = requests.length === 0 && (isSuperAdmin || Boolean(activeCompanyId));

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      <Sidebar
        activePage={activePage}
        viewMode={effectiveViewMode}
        isSuperAdmin={isSuperAdmin}
        companyName={activeCompany?.name ?? userProfile?.companyName ?? null}
        companyRole={userProfile?.companyRole ?? null}
        onNavigate={handleNavigate}
        onViewModeChange={handleViewModeChange}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        reviewCount={reviewCount}
        newCount={newCount}
        userName={userName}
        userEmail={userEmail}
        userInitials={userInitials}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activePage={activePage}
          viewMode={effectiveViewMode}
          isSuperAdmin={isSuperAdmin}
          selectedRequestId={selectedRequest?.id}
          workspaceLabel={workspaceLabel}
          userName={userName}
          userEmail={userEmail}
          userInitials={userInitials}
          showLoadSamples={showLoadSamples}
          onNewRequest={() => {
            setActivePage('new-request');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onViewModeChange={handleViewModeChange}
          onLoadSamples={() => void handleLoadSamples()}
          onSignOut={() => void handleSignOut()}
        />

        {activePage === 'dashboard' && (
          <DashboardView
            requests={visibleRequests}
            viewMode={effectiveViewMode}
            isSuperAdmin={isSuperAdmin}
            companies={companies}
            companyFilter={companyFilter}
            onCompanyFilterChange={setCompanyFilter}
            loading={requestsLoading}
            seeding={seeding}
            onSelectRequest={handleSelectRequest}
            onNewRequest={() => setActivePage('new-request')}
            onLoadSamples={showLoadSamples ? () => void handleLoadSamples() : undefined}
          />
        )}

        {activePage === 'new-request' && (
          <NewRequestView
            nextIdNumber={nextIdNumber}
            workspaceLabel={workspaceLabel}
            isSuperAdmin={isSuperAdmin}
            companies={companies}
            defaultCompanyId={companyFilter !== 'all' ? companyFilter : companies[0]?.id ?? null}
            onCancel={() =>
              setActivePage(effectiveViewMode === 'agency' ? 'triage-board' : 'dashboard')
            }
            onCreate={(req) => void handleCreateRequest(req)}
          />
        )}

        {activePage === 'request-detail' && selectedRequest && (
          <RequestDetailView
            request={selectedRequest}
            allRequests={visibleRequests}
            viewMode={effectiveViewMode}
            userDisplayName={userName}
            onBack={() =>
              setActivePage(effectiveViewMode === 'agency' ? 'triage-board' : 'dashboard')
            }
            onSelectRequest={handleSelectRequest}
            onUpdateStatus={(docId, st) => void handleUpdateStatus(docId, st)}
            onUpdatePriority={(docId, p) => void handleUpdatePriority(docId, p)}
            onUpdateCategory={(docId, c) => void handleUpdateCategory(docId, c)}
            onAssign={(docId, aid) => void handleAssign(docId, aid)}
            onToggleDeliverable={(docId, did) => void handleToggleDeliverable(docId, did)}
            onAddComment={(docId, msg, aid) => void handleAddComment(docId, msg, aid)}
            onApprove={(docId) => void handleApprove(docId)}
            onRequestRevisions={(docId, fb) => void handleRequestRevisions(docId, fb)}
            onDelete={(docId) => void handleDeleteRequest(docId)}
          />
        )}

        {activePage === 'request-detail' && !selectedRequest && (
          <DashboardView
            requests={visibleRequests}
            viewMode={effectiveViewMode}
            isSuperAdmin={isSuperAdmin}
            companies={companies}
            companyFilter={companyFilter}
            onCompanyFilterChange={setCompanyFilter}
            loading={requestsLoading}
            seeding={seeding}
            onSelectRequest={handleSelectRequest}
            onNewRequest={() => setActivePage('new-request')}
            onLoadSamples={showLoadSamples ? () => void handleLoadSamples() : undefined}
          />
        )}

        {activePage === 'triage-board' && isSuperAdmin && (
          <TriageBoardView
            requests={visibleRequests}
            companies={companies}
            companyFilter={companyFilter}
            onCompanyFilterChange={setCompanyFilter}
            onSelectRequest={handleSelectRequest}
            onMoveStatus={(docId, st) => void handleUpdateStatus(docId, st)}
            onAssign={(docId, aid) => void handleAssign(docId, aid)}
            onNewRequest={() => setActivePage('new-request')}
          />
        )}

        {activePage === 'clients' && (
          <ClientsTeamsView
            isSuperAdmin={isSuperAdmin}
            currentUid={uid ?? ''}
            companies={companies}
            activeCompany={activeCompany}
            currentUserCompanyRole={userProfile?.companyRole ?? null}
            requests={requests}
            onCreateCompany={handleAdminCreateCompany}
            onRegenerateInvite={handleRegenerateInvite}
            onUpdatePlan={handleUpdateCompanyPlan}
            onRemoveMember={handleRemoveMember}
            onViewCompanyRequests={(cid) => {
              setCompanyFilter(cid);
              setActivePage(isSuperAdmin ? 'triage-board' : 'dashboard');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        )}

        {activePage === 'assistant' && (
          <AssistantView
            threads={chatThreads}
            activeThreadId={activeChatId}
            messages={chatMessages}
            requests={visibleRequests}
            userDisplayName={userName}
            onSelectThread={setActiveChatId}
            onCreateThread={handleCreateChatThread}
            onUpdateThreadConfig={handleUpdateChatConfig}
            onSaveTurn={handleSaveChatTurn}
            onDeleteThread={handleDeleteChatThread}
          />
        )}
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
