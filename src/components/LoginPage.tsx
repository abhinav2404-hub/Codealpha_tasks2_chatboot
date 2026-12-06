import { FirebaseError } from 'firebase/app';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { ChatInsights, type InsightMessage } from './ChatInsights';
import {
  resetFirebasePassword,
  signInWithFirebaseEmail,
  signUpWithFirebaseEmail,
} from '../lib/firebase';

export interface AuthSession {
  token: string;
  user: {
    uid: string;
    email: string | null;
    phone: string | null;
    displayName: string | null;
    provider: 'google' | 'email' | 'phone';
  };
}

interface LoginPageProps {
  onGoogleSignIn: () => Promise<void>;
  onLocalAuthSuccess: (session: AuthSession) => void;
  googleBusy: boolean;
  externalError: string | null;
}

function mapFirebaseAuthError(error: FirebaseError): string {
  switch (error.code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 8 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your details and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    default:
      return 'Could not complete email authentication. Please try again.';
  }
}

export function LoginPage({
  onGoogleSignIn,
  onLocalAuthSuccess,
  googleBusy,
  externalError,
}: LoginPageProps) {
  const reduceMotion = useReducedMotion();
  const [authAction, setAuthAction] = useState<'signin' | 'signup'>('signin');
  const [method, setMethod] = useState<'phone' | 'email'>('phone');

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const sampleInsights = useMemo<InsightMessage[]>(() => {
    const now = new Date();
    const dailyCounts = [2, 4, 3, 5, 2, 6, 4];
    const topics = [
      'project_tasks',
      'github_submission',
      'linkedin_requirements',
      'certificate_support',
    ];

    return dailyCounts.flatMap((count, dayIndex) =>
      Array.from({ length: count }, (_, messageIndex) => ({
        role: messageIndex % 2 === 0 ? 'user' as const : 'assistant' as const,
        topic: messageIndex % 2 === 1 ? topics[(dayIndex + messageIndex) % topics.length] : null,
        createdAt: new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - (dailyCounts.length - 1 - dayIndex),
          10 + messageIndex,
        ).toISOString(),
      })),
    );
  }, []);

  const activeError = formError || externalError;
  const isBusy = submitting || googleBusy || resetting;

  const submitLocalAuth = async (targetMethod: 'phone' | 'email') => {
    const endpoint = authAction === 'signup' ? '/api/auth/signup' : '/api/auth/login';
    const payload =
      targetMethod === 'phone'
        ? {
            mode: 'phone',
            phone: phone.trim(),
            password,
            ...(authAction === 'signup' && displayName.trim()
              ? { displayName: displayName.trim() }
              : {}),
          }
        : {
            mode: 'email',
            email: email.trim(),
            password,
            ...(authAction === 'signup' && displayName.trim()
              ? { displayName: displayName.trim() }
              : {}),
          };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Authentication failed. Please try again.');
    }

    onLocalAuthSuccess({
      token: data.token,
      user: data.user,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;

    setFormError(null);
    setStatusNotice(null);

    if (method === 'phone' && !phone.trim()) {
      setFormError('Please enter your phone number.');
      return;
    }
    if (method === 'email' && !email.trim()) {
      setFormError('Please enter your email address.');
      return;
    }
    if (!password) {
      setFormError('Please enter your password.');
      return;
    }
    if (authAction === 'signup' && password.length < 8) {
      setFormError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (method === 'phone') {
        await submitLocalAuth('phone');
        return;
      }

      try {
        if (authAction === 'signup') {
          await signUpWithFirebaseEmail(email.trim(), password, displayName);
        } else {
          await signInWithFirebaseEmail(email.trim(), password);
        }
      } catch (firebaseErr) {
        if (
          firebaseErr instanceof FirebaseError &&
          (firebaseErr.code === 'auth/operation-not-allowed' ||
            firebaseErr.code === 'auth/configuration-not-found')
        ) {
          await submitLocalAuth('email');
        } else if (firebaseErr instanceof FirebaseError) {
          throw new Error(mapFirebaseAuthError(firebaseErr));
        } else {
          throw firebaseErr;
        }
      }
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to complete request. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    if (isBusy) return;
    setFormError(null);
    setStatusNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFormError('Enter your email address first to receive a password reset link.');
      return;
    }

    setResetting(true);
    try {
      await resetFirebasePassword(trimmedEmail);
      setStatusNotice(`Password reset email sent to ${trimmedEmail}.`);
    } catch (error) {
      if (error instanceof FirebaseError) {
        if (error.code === 'auth/operation-not-allowed') {
          setFormError('Password reset is unavailable for this account.');
        } else {
          setFormError(mapFirebaseAuthError(error));
        }
      } else {
        setFormError('Could not send password reset email.');
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="relative isolate flex flex-1 items-center justify-center overflow-x-hidden overflow-y-auto bg-gradient-to-b from-slate-50 via-white to-indigo-50/40 p-4 sm:p-8">
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 h-64 w-64 rounded-full bg-indigo-200/40 blur-3xl"
        animate={reduceMotion ? undefined : { x: [0, 24, 0], y: [0, 14, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-1/4 h-64 w-64 rounded-full bg-violet-200/35 blur-3xl"
        animate={reduceMotion ? undefined : { x: [0, -18, 0], y: [0, -20, 0] }}
        transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="relative z-10 grid w-full max-w-5xl items-center gap-6 sm:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
        {/* Header */}
        <div className="text-center">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.24, delay: 0.05 }}
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs"
          >
            <Bot className="h-6 w-6" />
          </motion.div>
          <AnimatePresence mode="wait">
            <motion.div
              key={authAction}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              <h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
                {authAction === 'signin' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {authAction === 'signin'
                  ? 'Sign in to access the CodeAlpha AI Internship FAQ Bot'
                  : 'Sign up to start chatting with the CodeAlpha FAQ Bot'}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sign In / Sign Up Switcher */}
        <div
          className="mt-6 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1"
          role="tablist"
          aria-label="Account action"
        >
          {(['signin', 'signup'] as const).map((action) => {
            const active = authAction === action;
            return (
              <motion.button
                key={action}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setAuthAction(action);
                  setFormError(null);
                  setStatusNotice(null);
                }}
                className={`relative rounded-lg py-2 text-xs font-semibold transition-colors ${
                  active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="login-action-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">
                  {action === 'signin' ? 'Sign In' : 'Sign Up'}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Credential Method Switcher: Phone vs Email */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {([
            { id: 'phone', label: 'Phone Number', Icon: Phone },
            { id: 'email', label: 'Email & Password', Icon: Mail },
          ] as const).map(({ id, label, Icon }) => {
            const active = method === id;
            return (
              <motion.button
                key={id}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setMethod(id);
                  setFormError(null);
                  setStatusNotice(null);
                }}
                className={`relative flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="login-method-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-[11px] bg-indigo-50/75"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <AnimatePresence initial={false}>
            {authAction === 'signup' && (
              <motion.div
                key="signup-name"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden"
              >
                <div className="pb-0.5">
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-medium text-slate-700"
                  >
                    Full name <span className="text-slate-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Enter your name"
                      maxLength={80}
                      disabled={isBusy}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            {method === 'phone' ? (
              <motion.div
                key="field-phone"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 6 }}
                transition={{ duration: 0.15 }}
              >
                <label
                  htmlFor="auth-phone"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Phone number
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    disabled={isBusy}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="field-email"
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.15 }}
              >
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={isBusy}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700">
                Password
              </label>
              {method === 'email' && authAction === 'signin' && (
                <button
                  type="button"
                  onClick={() => void handlePasswordReset()}
                  disabled={isBusy}
                  className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                >
                  {resetting ? 'Sending...' : 'Forgot password?'}
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={authAction === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  authAction === 'signup' ? 'Create a password (min 8 chars)' : 'Enter your password'
                }
                disabled={isBusy}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {activeError && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{activeError}</span>
              </motion.div>
            )}
            {statusNotice && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusNotice}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="submit"
            disabled={isBusy}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.985 }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>
              {authAction === 'signin'
                ? method === 'phone'
                  ? 'Sign In with Phone'
                  : 'Sign In with Email'
                : method === 'phone'
                  ? 'Sign Up with Phone'
                  : 'Sign Up with Email'}
            </span>
          </motion.button>
        </form>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            or continue with
          </span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        {/* Google Account */}
        <motion.button
          type="button"
          onClick={() => void onGoogleSignIn()}
          disabled={isBusy}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.985 }}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {googleBusy ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          <span>Sign in with Google</span>
        </motion.button>
        </motion.div>

        <motion.aside
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.12, ease: 'easeOut' }}
          className="mx-auto w-full max-w-md space-y-3 sm:max-w-none"
          aria-label="Sample chat analytics"
        >
          <div className="px-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Chat at a glance
            </div>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">
              Helpful answers, in motion
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Explore the kinds of internship questions the chatbot can help with.
            </p>
          </div>
          <ChatInsights
            messages={sampleInsights}
            title="Sample activity"
            caption="Demo data"
            note="Illustrative only — this is not your chat history."
          />
        </motion.aside>
      </div>
    </div>
  );
}
