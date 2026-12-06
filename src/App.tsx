import { onIdTokenChanged, signOut } from 'firebase/auth';
import {
  AlertCircle,
  Bot,
  Loader2,
  LogOut,
  Menu,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type AuthSession, LoginPage } from './components/LoginPage';
import { ChatInsights } from './components/ChatInsights';
import { CODEALPHA_FAQS } from './data/faqs';
import { auth, signInWithGooglePopup } from './lib/firebase';

interface SuggestionItem {
  question: string;
  score: number;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  matchedQuestion?: string | null;
  topic?: string | null;
  inScopeProb?: number | null;
  clarityScore?: number | null;
  confidenceScore?: number | null;
  suggestions?: SuggestionItem[] | null;
  createdAt?: string;
}

const TOPIC_LABELS: Record<string, string> = {
  project_tasks: 'Project & Tasks',
  github_submission: 'GitHub & Submission',
  linkedin_requirements: 'LinkedIn Requirements',
  certificate_support: 'Certificate & Support',
  greeting: 'Greeting',
  other: 'Out of Scope',
};

const QUICK_STARTERS = [
  'How many tasks do I need to complete in the CodeAlpha AI internship?',
  'What is the GitHub repository naming rule for CodeAlpha projects?',
  'Do I need to post a video explanation of each project on LinkedIn?',
  'How and where do I submit my completed internship tasks?',
];

function formatMessageTime(createdAt?: string): string | null {
  if (!createdAt) return null;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [fastMode, setFastMode] = useState(true);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const groupedSamples = useMemo(() => {
    const projectFaqs = CODEALPHA_FAQS.filter((f) => f.category === 'Project').slice(0, 7);
    const linkedinFaqs = CODEALPHA_FAQS.filter((f) => f.category === 'LinkedIn').slice(0, 7);
    return { projectFaqs, linkedinFaqs };
  }, []);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (nextUser) => {
      if (nextUser) {
        try {
          const token = await nextUser.getIdToken();
          const providerId = nextUser.providerData[0]?.providerId;
          const provider: 'google' | 'email' | 'phone' =
            providerId === 'password'
              ? 'email'
              : providerId === 'phone'
                ? 'phone'
                : 'google';
          setSession({
            token,
            user: {
              uid: nextUser.uid,
              email: nextUser.email,
              phone: nextUser.phoneNumber,
              displayName: nextUser.displayName,
              provider,
            },
          });
        } catch {
          setSession(null);
        }
      } else {
        setSession((prev) => (prev && !prev.token.startsWith('local.') ? null : prev));
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const sessionUid = session?.user.uid ?? null;
  const sessionToken = session?.token ?? null;

  useEffect(() => {
    if (!sessionUid || !sessionToken) {
      setMessages([]);
      return;
    }

    let cancelled = false;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setErrorMessage(null);
      try {
        const res = await fetch('/api/history', {
          headers: {
            Authorization: `Bearer ${sessionToken}`,
          },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load chat history.');
        }
        if (!cancelled) {
          setMessages(Array.isArray(data.messages) ? data.messages : []);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load saved chat history.',
          );
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    };

    void loadHistory();
    return () => {
      cancelled = true;
    };
  }, [sessionUid, sessionToken]);

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const getFreshToken = async (): Promise<string> => {
    if (!session) {
      throw new Error('Please sign in first.');
    }
    if (!session.token.startsWith('local.') && auth.currentUser) {
      const fresh = await auth.currentUser.getIdToken();
      setSession((prev) => (prev ? { ...prev, token: fresh } : prev));
      return fresh;
    }
    return session.token;
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setErrorMessage(null);
    try {
      await signInWithGooglePopup();
    } catch (error) {
      const message =
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Google sign-in was cancelled.'
          : 'Could not complete Google sign-in. Please try again.';
      setErrorMessage(message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLocalAuthSuccess = (nextSession: AuthSession) => {
    setErrorMessage(null);
    setSession(nextSession);
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setErrorMessage(null);
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
      setSession(null);
      setMessages([]);
      setInputValue('');
      setSelectedOption(null);
    } catch {
      setErrorMessage('Could not sign out cleanly. Please refresh and try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const sendQuestion = async (rawText: string, optionSource = false) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending || !session) return;

    if (optionSource) {
      setSelectedOption(trimmed);
    } else {
      setSelectedOption(null);
    }

    setSending(true);
    setErrorMessage(null);
    setMobileSidebarOpen(false);

    const optimisticUserMsg: ChatMessage = {
      id: -Date.now(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setInputValue('');

    try {
      const token = await getFreshToken();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: trimmed,
          fastMode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get an answer.');
      }

      setMessages((prev) => {
        const withoutOptimistic = prev.filter((m) => m.id !== optimisticUserMsg.id);
        return [...withoutOptimistic, data.userMessage, data.assistantMessage];
      });
    } catch (error) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setInputValue(trimmed);
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to send message. Please try again.',
      );
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleClearChat = async () => {
    if (!session || clearing || messages.length === 0) return;
    setClearing(true);
    setErrorMessage(null);
    try {
      const token = await getFreshToken();
      const res = await fetch('/api/history', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to clear chat.');
      }
      setMessages([]);
      setSelectedOption(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to clear chat history.',
      );
    } finally {
      setClearing(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(inputValue);
  };

  const activeUserLabel = session
    ? session.user.displayName || session.user.email || session.user.phone || 'Signed in'
    : '';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Sample Questions
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">Click any topic to ask live</p>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
          aria-label="Close topics menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <ChatInsights messages={messages} />

        <div>
          <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            Projects & Tasks
          </div>
          <div className="space-y-1">
            {groupedSamples.projectFaqs.map((faq) => {
              const isSelected = selectedOption === faq.question;
              return (
                <motion.button
                  key={faq.question}
                  type="button"
                  disabled={!session || sending}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => void sendQuestion(faq.question, true)}
                  className={`w-full rounded-lg px-2.5 py-2 text-left text-xs leading-snug transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isSelected
                      ? 'bg-indigo-50 font-medium text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {faq.question}
                </motion.button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            LinkedIn Requirements
          </div>
          <div className="space-y-1">
            {groupedSamples.linkedinFaqs.map((faq) => {
              const isSelected = selectedOption === faq.question;
              return (
                <motion.button
                  key={faq.question}
                  type="button"
                  disabled={!session || sending}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => void sendQuestion(faq.question, true)}
                  className={`w-full rounded-lg px-2.5 py-2 text-left text-xs leading-snug transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isSelected
                      ? 'bg-indigo-50 font-medium text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {faq.question}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 p-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => void handleClearChat()}
          disabled={!session || clearing || messages.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {clearing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          Clear chat
        </motion.button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          {session && (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open sample questions"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Bot className="h-4 w-4" />
          </div>
          <h1 className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
            CodeAlpha FAQ Bot
          </h1>
        </div>

        {session && (
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div
              className="hidden items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 sm:flex"
              role="group"
              aria-label="Response mode"
            >
              {([
                { label: 'Fast', value: true },
                { label: 'Standard', value: false },
              ] as const).map((option) => {
                const active = fastMode === option.value;
                return (
                  <motion.button
                    key={option.label}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setFastMode(option.value)}
                    className={`relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="response-mode-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-md bg-white shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{option.label}</span>
                  </motion.button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden max-w-[180px] truncate text-xs font-medium text-slate-600 md:inline">
                {activeUserLabel}
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => void handleSignOut()}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </motion.button>
            </div>
          </div>
        )}
      </header>

      {/* Body */}
      {!authReady ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex items-center gap-2.5 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
            <span>Loading session...</span>
          </div>
        </div>
      ) : !session ? (
        <LoginPage
          onGoogleSignIn={handleGoogleSignIn}
          onLocalAuthSuccess={handleLocalAuthSuccess}
          googleBusy={authBusy}
          externalError={errorMessage}
        />
      ) : (
        <div className="relative flex flex-1 overflow-hidden">
          {/* Desktop Sidebar */}
          <aside className="hidden w-[272px] shrink-0 border-r border-slate-200 lg:block">
            {sidebarContent}
          </aside>

          {/* Mobile Drawer */}
          <AnimatePresence>
            {mobileSidebarOpen && (
              <div className="fixed inset-0 z-40 flex lg:hidden">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-slate-900/30"
                  onClick={() => setMobileSidebarOpen(false)}
                />
                <motion.div
                  initial={{ x: -280 }}
                  animate={{ x: 0 }}
                  exit={{ x: -280 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                  className="relative z-50 w-72 max-w-[85vw] border-r border-slate-200 shadow-lg"
                >
                  {sidebarContent}
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Chat Area */}
          <main className="flex flex-1 flex-col overflow-hidden bg-slate-50">
            <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
              <div className="mx-auto max-w-3xl space-y-5">
                {historyLoading ? (
                  <div className="flex items-center justify-center py-12 text-sm text-slate-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
                    Loading conversation...
                  </div>
                ) : messages.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24 }}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                  >
                    <div className="flex items-center gap-2 text-indigo-600">
                      <Sparkles className="h-4 w-4" />
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        Live FAQ Assistant
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-slate-900">
                      Ask anything about CodeAlpha AI internship tasks or LinkedIn posts
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600">
                      Type a question below or start with one of these common questions:
                    </p>
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {QUICK_STARTERS.map((starter) => (
                        <motion.button
                          key={starter}
                          type="button"
                          disabled={sending}
                          whileHover={{ y: -1, scale: 1.005 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          onClick={() => void sendQuestion(starter, true)}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-slate-900 disabled:opacity-50"
                        >
                          {starter}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <AnimatePresence initial={false}>
                    {messages.map((msg) => {
                      const timestamp = formatMessageTime(msg.createdAt);

                      if (msg.role === 'user') {
                        return (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18 }}
                            className="flex justify-end"
                          >
                            <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-xs">
                              <p className="whitespace-pre-line">{msg.content}</p>
                              {timestamp && (
                                <div className="mt-1 text-right font-mono text-[10px] tabular-nums text-indigo-100/80">
                                  {timestamp}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        );
                      }

                      const topicLabel = msg.topic ? TOPIC_LABELS[msg.topic] || msg.topic : null;
                      const matchPct =
                        typeof msg.confidenceScore === 'number'
                          ? `${Math.round(msg.confidenceScore * 100)}%`
                          : null;
                      const clarityLabel =
                        typeof msg.clarityScore === 'number'
                          ? `${msg.clarityScore.toFixed(1)}/2`
                          : null;

                      const metaParts = [
                        topicLabel,
                        matchPct ? `Match ${matchPct}` : null,
                        clarityLabel ? `Clarity ${clarityLabel}` : null,
                      ].filter(Boolean);

                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          className="flex justify-start"
                        >
                          <div className="max-w-[88%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 shadow-xs">
                            <p className="whitespace-pre-line leading-relaxed">{msg.content}</p>

                            {(msg.matchedQuestion || metaParts.length > 0) ? (
                              <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                                {msg.matchedQuestion && (
                                  <div className="text-slate-600">
                                    <span className="font-medium text-slate-700">Matched FAQ:</span>{' '}
                                    {msg.matchedQuestion}
                                  </div>
                                )}
                                {(metaParts.length > 0 || timestamp) && (
                                  <div className="flex items-center justify-between gap-4 font-mono text-[11px] tabular-nums text-slate-400">
                                    <span>{metaParts.join(' · ')}</span>
                                    {timestamp && (
                                      <span className="shrink-0 text-[10px] text-slate-400">
                                        {timestamp}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              timestamp && (
                                <div className="mt-2 text-right font-mono text-[10px] tabular-nums text-slate-400">
                                  {timestamp}
                                </div>
                              )
                            )}

                            {msg.suggestions && msg.suggestions.length > 0 && (
                              <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                                  Suggested questions
                                </div>
                                <div className="flex flex-col gap-1.5">
                                  {msg.suggestions.map((suggestion) => (
                                    <motion.button
                                      key={suggestion.question}
                                      type="button"
                                      disabled={sending}
                                      whileHover={{ x: 2 }}
                                      whileTap={{ scale: 0.985 }}
                                      transition={{ duration: 0.14 }}
                                      onClick={() => void sendQuestion(suggestion.question, true)}
                                      className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-slate-900 disabled:opacity-50"
                                    >
                                      {suggestion.question}
                                    </motion.button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}

                {sending && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                  >
                    <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 shadow-xs">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                      <span>Finding answer...</span>
                    </div>
                  </motion.div>
                )}

                <div ref={bottomAnchorRef} />
              </div>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="border-t border-red-200 bg-red-50 px-4 py-2.5 sm:px-6">
                <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 text-xs text-red-700">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    className="rounded p-1 hover:bg-red-100"
                    aria-label="Dismiss error"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Composer */}
            <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3.5 sm:px-6">
              <form
                onSubmit={handleFormSubmit}
                className="mx-auto flex max-w-3xl items-center gap-2.5"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask about CodeAlpha tasks, GitHub naming, submission, or LinkedIn..."
                  maxLength={1000}
                  disabled={sending}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
                />
                <motion.button
                  type="submit"
                  disabled={sending || !inputValue.trim()}
                  whileHover={!sending && inputValue.trim() ? { scale: 1.03, y: -1 } : undefined}
                  whileTap={!sending && inputValue.trim() ? { scale: 0.94 } : undefined}
                  transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <motion.span
                      className="inline-flex"
                      animate={inputValue.trim() ? { x: [0, 2, 0] } : { x: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <Send className="h-4 w-4" />
                    </motion.span>
                  )}
                  <span className="hidden sm:inline">Send</span>
                </motion.button>
              </form>
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
