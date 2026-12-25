import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Layers, MessageSquare, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';

export function SignInScreen() {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      if (!message.includes('popup-closed-by-user')) {
        setError(message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[440px] bg-surface-card border border-outline rounded-md shadow-sm p-8 flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-primary flex items-center justify-center text-on-primary shrink-0">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-headline text-[20px] leading-tight font-semibold tracking-[-0.25px] text-on-surface">
              IntakeFlow
            </h1>
            <p className="text-[13px] text-on-surface-muted">
              Vanguard Studio · Client Portal Workspace
            </p>
          </div>
        </div>

        <div className="pt-5 border-t border-outline flex flex-col gap-2">
          <h2 className="font-headline text-[18px] leading-6 font-semibold text-on-surface">
            Sign in to your portal
          </h2>
          <p className="text-[14px] leading-relaxed text-on-surface-secondary">
            Access your saved requests, triage board, deliverable sign-offs, and multi-turn AI assistant synced across devices.
          </p>
        </div>

        <ul className="flex flex-col gap-2.5 text-[13px] text-on-surface-secondary">
          <li className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>Private workspace data synced with Cloud Firestore</span>
          </li>
          <li className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-status-done-text shrink-0" aria-hidden="true" />
            <span>Track intake requests, approvals, and activity timelines</span>
          </li>
          <li className="flex items-center gap-2.5">
            <MessageSquare className="w-4 h-4 text-status-review-text shrink-0" aria-hidden="true" />
            <span>Context-aware Gemini assistant for briefs &amp; triage</span>
          </li>
        </ul>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-2.5 rounded bg-status-urgent-bg border border-status-urgent-text/15 text-[13px] text-status-urgent-text"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="leading-snug">{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={signingIn}
          className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded border border-outline-strong bg-surface-card text-[14px] font-medium text-on-surface hover:bg-surface-subtle transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        <p className="text-[12px] text-center text-on-surface-muted">
          Authenticated securely with Firebase Google Sign-In.
        </p>
      </div>
    </div>
  );
}
