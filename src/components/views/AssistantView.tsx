import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  Loader2,
  MessageSquarePlus,
  Send,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { getMemberById } from '../../data/seedData';
import type {
  ChatMessage,
  ChatModel,
  ChatRolePreset,
  ChatThread,
  PortalRequest,
} from '../../types/portal';
import { STATUS_META } from '../ui/Badges';

interface AssistantViewProps {
  threads: ChatThread[];
  activeThreadId: string | null;
  messages: ChatMessage[];
  requests: PortalRequest[];
  userDisplayName: string;
  onSelectThread: (threadId: string) => void;
  onCreateThread: (rolePreset: ChatRolePreset, model: ChatModel) => Promise<string | null>;
  onUpdateThreadConfig: (
    threadId: string,
    rolePreset: ChatRolePreset,
    model: ChatModel,
  ) => Promise<void>;
  onSaveTurn: (
    threadId: string,
    userText: string,
    assistantText: string,
    model: ChatModel,
    isFirstTurn: boolean,
  ) => Promise<void>;
  onDeleteThread: (threadId: string) => Promise<void>;
}

const ROLE_OPTIONS: {
  id: ChatRolePreset;
  label: string;
  description: string;
  prompts: string[];
}[] = [
  {
    id: 'strategist',
    label: 'Project Strategist',
    description: 'Scope briefs, deliverables checklists, and effort estimates.',
    prompts: [
      'Help me scope a new Security Trust Center page request with deliverables.',
      'Summarize our active requests and flag any missing information before kickoff.',
      'Break down our Review Needed items into crisp sign-off criteria.',
    ],
  },
  {
    id: 'triage',
    label: 'Triage Assistant',
    description: 'Prioritize queue, catch bottlenecks, and suggest assignees.',
    prompts: [
      'Which urgent requests should the team tackle first this week?',
      'Review current workload across Marcus R., Devon L., and Sora K.',
      'Suggest priority and owner for a new SAML metadata update request.',
    ],
  },
  {
    id: 'comms',
    label: 'Client Comms',
    description: 'Draft executive updates, sign-off notes, and revision replies.',
    prompts: [
      'Draft a concise weekly status update summarizing our active requests.',
      'Write a polite sign-off reminder for items currently awaiting review.',
      'Draft a revision handoff note requesting clearer mobile pricing spacing.',
    ],
  },
];

const MODEL_OPTIONS: { id: ChatModel; label: string; hint: string }[] = [
  { id: 'gemini-helium', label: 'Gemini Helium', hint: 'General & strategy' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', hint: 'Fast responses' },
];

function renderFormattedLine(line: string, key: string) {
  // Lightweight inline bold & code rendering without raw HTML injection
  const segments = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <span key={key}>
      {segments.map((seg, i) => {
        if (seg.startsWith('**') && seg.endsWith('**')) {
          return (
            <strong key={i} className="font-semibold text-on-surface">
              {seg.slice(2, -2)}
            </strong>
          );
        }
        if (seg.startsWith('`') && seg.endsWith('`')) {
          return (
            <code
              key={i}
              className="font-mono text-[12px] bg-surface-subtle border border-outline px-1 py-0.5 rounded text-on-surface"
            >
              {seg.slice(1, -1)}
            </code>
          );
        }
        return <span key={i}>{seg}</span>;
      })}
    </span>
  );
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="flex flex-col gap-1.5 text-[13.5px] leading-relaxed text-on-surface">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trimEnd();
        if (!line.trim()) {
          return <div key={idx} className="h-1" aria-hidden="true" />;
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-headline text-[13.5px] font-semibold text-on-surface mt-1.5">
              {renderFormattedLine(line.slice(4), `h3-${idx}`)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-headline text-[14.5px] font-semibold text-on-surface mt-1.5">
              {renderFormattedLine(line.slice(3), `h2-${idx}`)}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 w-1 h-1 rounded-full bg-on-surface-muted shrink-0" aria-hidden="true" />
              <div className="flex-1">{renderFormattedLine(line.slice(2), `li-${idx}`)}</div>
            </div>
          );
        }
        const numbered = line.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-on-surface-muted font-medium tabular-nums shrink-0">
                {numbered[1]}.
              </span>
              <div className="flex-1">{renderFormattedLine(numbered[2], `ol-${idx}`)}</div>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedLine(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

export function AssistantView({
  threads,
  activeThreadId,
  messages,
  requests,
  userDisplayName,
  onSelectThread,
  onCreateThread,
  onUpdateThreadConfig,
  onSaveTurn,
  onDeleteThread,
}: AssistantViewProps) {
  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? null,
    [threads, activeThreadId],
  );

  const [rolePreset, setRolePreset] = useState<ChatRolePreset>(
    activeThread?.rolePreset ?? 'strategist',
  );
  const [model, setModel] = useState<ChatModel>(activeThread?.model ?? 'gemini-helium');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingUserText, setPendingUserText] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeThread) {
      setRolePreset(activeThread.rolePreset);
      setModel(activeThread.model);
    }
  }, [activeThread?.id, activeThread?.rolePreset, activeThread?.model]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, pendingUserText, sending]);

  const workspaceContext = useMemo(() => {
    if (requests.length === 0) return 'No requests currently in workspace.';
    return requests
      .slice(0, 20)
      .map((r) => {
        const assignee = getMemberById(r.assigneeId)?.shortName ?? 'Unassigned';
        return `- ${r.id} | "${r.title}" | ${r.category} | Priority: ${r.priority} | Status: ${STATUS_META[r.status].label} | Assignee: ${assignee} | Due: ${r.dueDate}`;
      })
      .join('\n');
  }, [requests]);

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.id === rolePreset) ?? ROLE_OPTIONS[0];

  const handleRoleChange = (nextRole: ChatRolePreset) => {
    setRolePreset(nextRole);
    if (activeThread) {
      void onUpdateThreadConfig(activeThread.id, nextRole, model);
    }
  };

  const handleModelChange = (nextModel: ChatModel) => {
    setModel(nextModel);
    if (activeThread) {
      void onUpdateThreadConfig(activeThread.id, rolePreset, nextModel);
    }
  };

  const handleNewChat = async () => {
    setError(null);
    const id = await onCreateThread(rolePreset, model);
    if (id) onSelectThread(id);
  };

  const handleSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim();
    if (!text || sending) return;

    setError(null);
    setInput('');
    setPendingUserText(text);
    setSending(true);

    try {
      let targetThreadId = activeThreadId;
      let isFirstTurn = messages.length === 0;

      if (!targetThreadId) {
        const createdId = await onCreateThread(rolePreset, model);
        if (!createdId) {
          throw new Error('Could not create a conversation thread.');
        }
        targetThreadId = createdId;
        isFirstTurn = true;
      }

      const historyPayload = [
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user' as const, content: text },
      ];

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          rolePreset,
          messages: historyPayload,
          workspaceContext,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || `Request failed (${response.status}).`);
      }

      await onSaveTurn(targetThreadId, text, data.reply, model, isFirstTurn);
      setPendingUserText(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Gemini assistant.';
      setError(msg);
      setInput(text);
      setPendingUserText(null);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSend();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto flex flex-col gap-4 h-[calc(100vh-4rem)] min-h-[580px]">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">
        {/* Thread History Sidebar */}
        <aside className="lg:col-span-3 bg-surface-card border border-outline rounded-md shadow-sm flex flex-col min-h-[160px] lg:min-h-0 max-h-[220px] lg:max-h-none overflow-hidden">
          <div className="p-3 border-b border-outline flex items-center justify-between gap-2">
            <h2 className="font-headline text-[13px] font-semibold text-on-surface">
              Conversations
            </h2>
            <button
              type="button"
              onClick={() => void handleNewChat()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-primary-tint text-primary text-[12px] font-medium hover:bg-primary/15 transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
            {threads.length === 0 ? (
              <div className="px-3 py-6 text-center text-[12px] text-on-surface-muted leading-relaxed">
                Start a conversation to save your multi-turn history to Firestore.
              </div>
            ) : (
              threads.map((thread) => {
                const isSelected = thread.id === activeThreadId;
                const roleLabel =
                  ROLE_OPTIONS.find((r) => r.id === thread.rolePreset)?.label ?? 'Strategist';
                return (
                  <div
                    key={thread.id}
                    className={`group flex items-center justify-between gap-2 px-3 py-2 rounded transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary-tint text-primary'
                        : 'hover:bg-surface-subtle text-on-surface'
                    }`}
                    onClick={() => onSelectThread(thread.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectThread(thread.id);
                      }
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium truncate">{thread.title}</p>
                      <p className="text-[11px] text-on-surface-muted truncate tabular-nums">
                        {roleLabel} · {thread.messageCount} msgs
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void onDeleteThread(thread.id);
                      }}
                      aria-label={`Delete ${thread.title}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded text-on-surface-muted hover:text-status-urgent-text transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Chat Panel */}
        <section className="lg:col-span-9 bg-surface-card border border-outline rounded-md shadow-sm flex flex-col min-h-0 overflow-hidden">
          {/* Assistant Header Controls */}
          <header className="px-4 sm:px-5 py-3 border-b border-outline flex flex-wrap items-center justify-between gap-3 bg-surface/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded bg-primary-tint text-primary flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-headline text-[14px] font-semibold text-on-surface truncate">
                  {activeRoleMeta.label}
                </h2>
                <p className="text-[12px] text-on-surface-muted truncate">
                  {activeRoleMeta.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={rolePreset}
                onChange={(e) => handleRoleChange(e.target.value as ChatRolePreset)}
                aria-label="Assistant role"
                className="py-1.5 pl-2.5 pr-7 bg-surface-card border border-outline rounded text-[12px] font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>

              <select
                value={model}
                onChange={(e) => handleModelChange(e.target.value as ChatModel)}
                aria-label="Gemini model"
                className="py-1.5 pl-2.5 pr-7 bg-surface-card border border-outline rounded text-[12px] font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.hint})
                  </option>
                ))}
              </select>
            </div>
          </header>

          {/* Scrollable Thread */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
            {messages.length === 0 && !pendingUserText ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8 gap-5">
                <div className="w-11 h-11 rounded-full bg-primary-tint text-primary flex items-center justify-center">
                  <Bot className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-headline text-[16px] font-semibold text-on-surface">
                    Ask IntakeFlow Assistant
                  </h3>
                  <p className="text-[13px] text-on-surface-secondary mt-1.5 leading-relaxed">
                    Connected to your live workspace ({requests.length}{' '}
                    {requests.length === 1 ? 'request' : 'requests'}). Pick a role above to scope briefs, triage urgent items, or draft stakeholder updates.
                  </p>
                </div>

                <div className="w-full flex flex-col gap-2">
                  {activeRoleMeta.prompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSend(prompt)}
                      className="w-full text-left px-3.5 py-2.5 rounded border border-outline bg-surface hover:border-primary/40 hover:bg-primary-tint/40 text-[13px] text-on-surface-secondary hover:text-on-surface transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <div className="w-7 h-7 rounded-full bg-primary-tint text-primary flex items-center justify-center shrink-0 mt-0.5">
                          <Bot className="w-4 h-4" aria-hidden="true" />
                        </div>
                      )}

                      <div
                        className={`max-w-[82%] rounded-md px-4 py-3 ${
                          isUser
                            ? 'bg-primary text-on-primary text-[13.5px] leading-relaxed'
                            : 'bg-surface border border-outline'
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                          <div className="flex flex-col gap-2">
                            <FormattedMessage content={msg.content} />
                            <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline/70 text-[11px] text-on-surface-muted">
                              <span className="font-mono">{msg.model}</span>
                              <button
                                type="button"
                                onClick={() => void handleCopy(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 hover:text-on-surface transition-colors cursor-pointer"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-status-done-text" aria-hidden="true" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" aria-hidden="true" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {isUser && (
                        <div
                          title={userDisplayName}
                          className="w-7 h-7 rounded-full bg-surface-subtle border border-outline text-on-surface-secondary flex items-center justify-center shrink-0 mt-0.5"
                        >
                          <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {pendingUserText && (
                  <div className="flex items-start gap-3 justify-end">
                    <div className="max-w-[82%] rounded-md px-4 py-3 bg-primary text-on-primary text-[13.5px] leading-relaxed opacity-90">
                      <p className="whitespace-pre-wrap">{pendingUserText}</p>
                    </div>
                    <div className="w-7 h-7 rounded-full bg-surface-subtle border border-outline text-on-surface-secondary flex items-center justify-center shrink-0 mt-0.5">
                      <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </div>
                )}

                {sending && (
                  <div className="flex items-start gap-3 justify-start">
                    <div className="w-7 h-7 rounded-full bg-primary-tint text-primary flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="rounded-md px-4 py-3 bg-surface border border-outline inline-flex items-center gap-2 text-[13px] text-on-surface-secondary">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
                      <span>Thinking with {model === 'gemini-helium' ? 'Gemini Helium' : 'Flash-Lite'}...</span>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="mx-4 sm:mx-6 mb-3 px-3.5 py-2.5 rounded bg-status-urgent-bg border border-status-urgent-text/15 text-[13px] text-status-urgent-text flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 sm:p-4 border-t border-outline bg-surface-card flex items-end gap-2.5"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              placeholder="Ask about your requests, draft a brief, or request triage suggestions..."
              aria-label="Message Gemini assistant"
              className="flex-1 px-3.5 py-2 bg-surface border border-outline rounded text-[13.5px] text-on-surface placeholder:text-on-surface-placeholder focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded bg-primary text-on-primary text-[13px] font-medium hover:bg-primary-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 h-[42px]"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
