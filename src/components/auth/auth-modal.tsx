"use client";

import React, { useState, useEffect, useRef, useId } from "react";
import {
  X,
  EnvelopeSimple as Mail,
  Eye,
  EyeSlash as EyeOff,
  CheckCircle as CheckCircle2,
  WarningCircle as AlertCircle,
  ArrowsClockwise as RefreshCw,
  ArrowSquareOut as ExternalLink,
  Copy,
  Check,
} from "phosphor-react";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";
import firebaseConfig from "../../../firebase-applet-config.json";

type AuthMode = "signin" | "register" | "reset";

const FIREBASE_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
const FIREBASE_SETTINGS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

const FOCUS_RING_CLASS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus-ring)]";

const INPUT_CLASS = cn(
  "w-full min-h-[44px] px-3.5 py-2 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] focus:border-[var(--sys-primary)] text-sm text-[var(--sys-on-surface)] placeholder:text-[var(--sys-on-surface-tertiary)] transition-colors outline-none",
  FOCUS_RING_CLASS
);

interface ParsedAuthError {
  message: string;
  isProviderDisabled?: boolean;
  isUnauthorizedDomain?: boolean;
}

function parseFirebaseAuthError(error: unknown): ParsedAuthError {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
  const message = error instanceof Error ? error.message : String(error);

  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return {
        message: "Sign-in was cancelled. Try again when ready.",
      };
    case "auth/popup-blocked":
      return {
        message: "Popups are blocked. Allow popups for this site and try again.",
      };
    case "auth/unauthorized-domain":
      return {
        message:
          "This domain is not yet on your Firebase Authorised Domains allowlist.",
        isUnauthorizedDomain: true,
      };
    case "auth/operation-not-allowed":
      return {
        message:
          "This sign-in method is not enabled in Firebase Authentication.",
        isProviderDisabled: true,
      };
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return {
        message: "Incorrect email address or password.",
      };
    case "auth/email-already-in-use":
      return {
        message: "An account already exists with this email. Sign in instead.",
      };
    case "auth/weak-password":
      return {
        message: "Password must be at least 6 characters.",
      };
    case "auth/invalid-email":
      return {
        message: "Enter a valid email address.",
      };
    case "auth/too-many-requests":
      return {
        message: "Too many attempts. Wait a moment before trying again.",
      };
    default:
      return {
        message: message || "Authentication failed. Try again.",
      };
  }
}

const GoogleMark: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    className="w-[18px] h-[18px] shrink-0"
    aria-hidden="true"
  >
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const AppleMark: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className="w-[18px] h-[18px] shrink-0"
    aria-hidden="true"
  >
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

export const AuthModal: React.FC = () => {
  const { authModalOpen } = useAuth();
  if (!authModalOpen) return null;
  return <AuthModalDialog />;
};

const AuthModalDialog: React.FC = () => {
  const {
    user,
    canExport,
    myAccessRequest,
    portfolioSettings,
    authModalReason,
    closeAuthModal,
    signInWithGoogle,
    signInWithApple,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    refreshUserStatus,
    sendResetPassword,
    submitAccessRequest,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [organisation, setOrganisation] = useState(myAccessRequest?.organisation ?? "");
  const [requestReason, setRequestReason] = useState(myAccessRequest?.reason ?? "");
  const [busyProvider, setBusyProvider] = useState<
    "google" | "apple" | "email" | "verify" | "request" | null
  >(null);
  const [authError, setAuthError] = useState<ParsedAuthError | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const currentHostname = typeof window !== "undefined" ? window.location.hostname : "";

  const modalRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const emailId = useId();
  const passwordId = useId();
  const nameId = useId();
  const orgId = useId();
  const reasonId = useId();

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const dialog = modalRef.current;

    const getFocusable = () => {
      if (!dialog) return [] as HTMLElement[];
      return Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    };

    const focusTimer = window.requestAnimationFrame(() => {
      const focusable = getFocusable();
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        dialog?.focus();
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeAuthModal();
        return;
      }

      if (e.key === "Tab" && dialog) {
        const focusable = getFocusable();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [closeAuthModal]);

  const busy = busyProvider !== null;
  const needsVerification = Boolean(user && !user.emailVerified);
  const isSignedInVerified = Boolean(user && user.emailVerified);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setAuthError(null);
    setInfoMsg(null);
  };

  const handleAccessRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyProvider("request");
    setAuthError(null);
    setInfoMsg(null);
    try {
      await submitAccessRequest(organisation, requestReason);
      setInfoMsg("Access request sent.");
    } catch (err) {
      setAuthError({
        message: err instanceof Error ? err.message : "Could not submit your request.",
      });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleGoogle = async () => {
    setBusyProvider("google");
    setAuthError(null);
    setInfoMsg(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(parseFirebaseAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleApple = async () => {
    setBusyProvider("apple");
    setAuthError(null);
    setInfoMsg(null);
    try {
      await signInWithApple();
    } catch (err) {
      setAuthError(parseFirebaseAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyProvider("email");
    setAuthError(null);
    setInfoMsg(null);

    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
      } else if (mode === "register") {
        if (!displayName.trim()) {
          setAuthError({ message: "Enter your full name." });
          setBusyProvider(null);
          return;
        }
        await registerWithEmail(displayName, email, password);
        setInfoMsg("Verification link sent to your inbox.");
      } else {
        await sendResetPassword(email);
        setInfoMsg("If an account exists for that email, a reset link is on the way.");
      }
    } catch (err) {
      setAuthError(parseFirebaseAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  const modalTitle = needsVerification
    ? "Verify your email"
    : isSignedInVerified
      ? canExport
        ? "Export access active"
        : "Request export access"
      : mode === "register"
        ? "Create account"
        : mode === "reset"
          ? "Reset password"
          : "Sign in";

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={closeAuthModal}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{
          backdropFilter: "blur(40px) saturate(190%)",
          WebkitBackdropFilter: "blur(40px) saturate(190%)",
        }}
        className="liquid-glass-regular w-full max-w-[400px] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-[var(--sys-outline)] outline-none"
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-3 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2
              id={titleId}
              className="text-lg sm:text-xl font-bold tracking-tight text-[var(--sys-on-surface)]"
            >
              {modalTitle}
            </h2>
            {authModalReason && !isSignedInVerified && !needsVerification && (
              <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                {authModalReason}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign-in dialogue"
            className={cn(
              "min-w-[40px] min-h-[40px] -mt-1 -mr-1 rounded-xl flex items-center justify-center text-[var(--sys-on-surface-secondary)] hover:bg-[var(--sys-surface-high)] hover:text-[var(--sys-on-surface)] cursor-pointer transition-colors shrink-0",
              FOCUS_RING_CLASS
            )}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1 space-y-4 max-h-[85vh] overflow-y-auto">
          {needsVerification ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] flex items-start gap-2.5 text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                <Mail className="w-4 h-4 text-[var(--sys-primary)] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Click the verification link sent to{" "}
                  <strong className="font-medium text-[var(--sys-on-surface)]">{user?.email}</strong>,
                  then refresh below.
                </span>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[var(--bg-feedback-error-subtle)] border border-[var(--border-feedback-error)] text-xs text-[var(--text-feedback-error)] flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{authError.message}</span>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusyProvider("verify");
                    try {
                      await refreshUserStatus();
                    } catch (err) {
                      setAuthError(parseFirebaseAuthError(err));
                    } finally {
                      setBusyProvider(null);
                    }
                  }}
                  className={cn(
                    "w-full min-h-[44px] px-4 py-2.5 rounded-[var(--sys-radius-md)] bg-[var(--sys-primary)] text-[var(--sys-on-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-50",
                    FOCUS_RING_CLASS
                  )}
                >
                  <RefreshCw
                    className={cn("w-4 h-4", busyProvider === "verify" && "animate-spin")}
                    aria-hidden="true"
                  />
                  <span>I&apos;ve verified my email</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusyProvider("verify");
                    try {
                      await resendVerificationEmail();
                    } catch (err) {
                      setAuthError(parseFirebaseAuthError(err));
                    } finally {
                      setBusyProvider(null);
                    }
                  }}
                  className={cn(
                    "w-full min-h-[44px] px-4 py-2.5 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-lowest)] hover:bg-[var(--sys-surface-high)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)] text-sm font-medium cursor-pointer transition-colors disabled:opacity-50",
                    FOCUS_RING_CLASS
                  )}
                >
                  Resend email
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    closeAuthModal();
                  }}
                  className={cn(
                    "min-h-[40px] text-xs text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-on-surface)] py-1.5 cursor-pointer rounded-lg",
                    FOCUS_RING_CLASS
                  )}
                >
                  Use another account
                </button>
              </div>
            </div>
          ) : isSignedInVerified ? (
            <div className="space-y-4">
              <div className="space-y-1.5 pb-3 border-b border-[var(--sys-outline-variant)]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--sys-on-surface)] min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                    <span className="truncate">{user?.email}</span>
                  </span>
                  <span className="text-[11px] font-medium text-[var(--sys-on-surface-secondary)] shrink-0">
                    {canExport ? "Full access" : "Member"}
                  </span>
                </div>
                <p className="text-xs text-[var(--sys-on-surface-secondary)] leading-relaxed">
                  {canExport
                    ? "All design tokens, source snippets, and Lottie exports are unlocked."
                    : "Lottie (.json) exports and starter CSS are unlocked. Request full bundle access below."}
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[var(--bg-feedback-error-subtle)] border border-[var(--border-feedback-error)] text-xs text-[var(--text-feedback-error)] flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{authError.message}</span>
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-[var(--bg-feedback-success-subtle)] border border-emerald-500/30 text-xs text-[var(--text-feedback-success)] flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{infoMsg}</span>
                </div>
              )}

              {!canExport && myAccessRequest && (
                <div className="p-3 rounded-xl bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline-variant)] text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--sys-on-surface)]">
                      {myAccessRequest.organisation}
                    </span>
                    <span className="text-[11px] font-medium capitalize text-[var(--sys-primary)]">
                      {myAccessRequest.status}
                    </span>
                  </div>
                  <p className="text-[var(--sys-on-surface-secondary)]">{myAccessRequest.reason}</p>
                </div>
              )}

              {!canExport && portfolioSettings.allowAccessRequests && (
                <form onSubmit={handleAccessRequestSubmit} className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={orgId}
                      className="block text-xs font-medium text-[var(--sys-on-surface-secondary)]"
                    >
                      Organisation
                    </label>
                    <input
                      id={orgId}
                      type="text"
                      required
                      maxLength={100}
                      value={organisation}
                      onChange={(e) => setOrganisation(e.target.value)}
                      placeholder="Studio or team name"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={reasonId}
                      className="block text-xs font-medium text-[var(--sys-on-surface-secondary)]"
                    >
                      Intended use
                    </label>
                    <textarea
                      id={reasonId}
                      required
                      minLength={5}
                      maxLength={400}
                      rows={3}
                      value={requestReason}
                      onChange={(e) => setRequestReason(e.target.value)}
                      placeholder="Brief project context…"
                      className={cn(
                        "w-full px-3.5 py-2.5 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] focus:border-[var(--sys-primary)] text-sm text-[var(--sys-on-surface)] placeholder:text-[var(--sys-on-surface-tertiary)] outline-none resize-none",
                        FOCUS_RING_CLASS
                      )}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className={cn(
                      "w-full min-h-[44px] px-4 py-2.5 rounded-[var(--sys-radius-md)] bg-[var(--sys-primary)] hover:opacity-95 text-[var(--sys-on-primary)] text-sm font-semibold inline-flex items-center justify-center transition-opacity cursor-pointer disabled:opacity-50",
                      FOCUS_RING_CLASS
                    )}
                  >
                    {busyProvider === "request"
                      ? "Submitting…"
                      : myAccessRequest
                        ? "Update request"
                        : "Request access"}
                  </button>
                </form>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[var(--sys-outline-variant)]">
                <button
                  type="button"
                  onClick={closeAuthModal}
                  className={cn(
                    "min-h-[40px] px-2 -ml-2 text-xs font-medium text-[var(--sys-on-surface-secondary)] hover:text-[var(--sys-on-surface)] cursor-pointer rounded-lg",
                    FOCUS_RING_CLASS
                  )}
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    closeAuthModal();
                  }}
                  className={cn(
                    "min-h-[40px] px-2 -mr-2 text-xs text-[var(--sys-on-surface-tertiary)] hover:text-[var(--sys-on-surface)] cursor-pointer rounded-lg",
                    FOCUS_RING_CLASS
                  )}
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Social Providers */}
              {mode !== "reset" && (
                <>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGoogle}
                      className={cn(
                        "w-full min-h-[44px] px-4 py-2.5 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-lowest)] hover:bg-[var(--sys-surface-high)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)] text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap",
                        FOCUS_RING_CLASS
                      )}
                    >
                      <GoogleMark />
                      <span>
                        {busyProvider === "google" ? "Signing in…" : "Continue with Google"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleApple}
                      className={cn(
                        "w-full min-h-[44px] px-4 py-2.5 rounded-[var(--sys-radius-md)] bg-[var(--sys-surface-lowest)] hover:bg-[var(--sys-surface-high)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)] text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap",
                        FOCUS_RING_CLASS
                      )}
                    >
                      <AppleMark />
                      <span>
                        {busyProvider === "apple" ? "Signing in…" : "Sign in with Apple"}
                      </span>
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="relative flex items-center py-0.5">
                    <div className="flex-1 border-t border-[var(--sys-outline-variant)]" />
                    <span className="px-3 text-xs text-[var(--sys-on-surface-tertiary)]">or</span>
                    <div className="flex-1 border-t border-[var(--sys-outline-variant)]" />
                  </div>
                </>
              )}

              {/* Alerts */}
              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[var(--bg-feedback-error-subtle)] border border-[var(--border-feedback-error)] text-xs text-[var(--text-feedback-error)] space-y-2.5 leading-relaxed"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{authError.message}</span>
                  </div>
                  {authError.isUnauthorizedDomain && (
                    <div className="space-y-2 pt-0.5">
                      {currentHostname && (
                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--sys-surface-lowest)] border border-[var(--sys-outline)] text-[var(--sys-on-surface)]">
                          <code className="font-mono text-[11px] truncate">{currentHostname}</code>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(currentHostname);
                                setCopiedDomain(true);
                                setTimeout(() => setCopiedDomain(false), 1800);
                              } catch {
                                // ignore clipboard restrictions
                              }
                            }}
                            className={cn(
                              "shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--sys-surface-high)] hover:bg-[var(--sys-surface-highest)] text-[11px] font-semibold cursor-pointer",
                              FOCUS_RING_CLASS
                            )}
                          >
                            {copiedDomain ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" aria-hidden="true" />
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
                      )}
                      <a
                        href={FIREBASE_SETTINGS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          "min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--sys-primary)] text-[var(--sys-on-primary)] text-[11px] font-semibold inline-flex items-center gap-1.5 hover:opacity-95",
                          FOCUS_RING_CLASS
                        )}
                      >
                        <span>Authorised domains</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                  {authError.isProviderDisabled && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={handleGoogle}
                        className={cn(
                          "min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--sys-primary)] text-[var(--sys-on-primary)] text-[11px] font-semibold cursor-pointer",
                          FOCUS_RING_CLASS
                        )}
                      >
                        Continue with Google
                      </button>
                      <a
                        href={FIREBASE_PROVIDERS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          "min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--sys-surface-lowest)] text-[var(--sys-on-surface)] border border-[var(--sys-outline)] text-[11px] font-medium inline-flex items-center gap-1 hover:bg-[var(--sys-surface-high)]",
                          FOCUS_RING_CLASS
                        )}
                      >
                        <span>Firebase Console</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-[var(--bg-feedback-success-subtle)] border border-emerald-500/30 text-xs text-[var(--text-feedback-success)] flex items-start gap-2 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{infoMsg}</span>
                </div>
              )}

              {/* Email Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {mode === "register" && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor={nameId}
                      className="block text-xs font-medium text-[var(--sys-on-surface-secondary)]"
                    >
                      Name
                    </label>
                    <input
                      id={nameId}
                      type="text"
                      required
                      maxLength={100}
                      autoComplete="name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Morgan"
                      className={INPUT_CLASS}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor={emailId}
                    className="block text-xs font-medium text-[var(--sys-on-surface-secondary)]"
                  >
                    Email
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    required
                    maxLength={160}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={INPUT_CLASS}
                  />
                </div>

                {mode !== "reset" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={passwordId}
                        className="block text-xs font-medium text-[var(--sys-on-surface-secondary)]"
                      >
                        Password
                      </label>
                      {mode === "signin" && (
                        <button
                          type="button"
                          onClick={() => switchMode("reset")}
                          className={cn(
                            "text-xs font-medium text-[var(--sys-primary)] hover:underline cursor-pointer rounded px-1 -mr-1 py-0.5",
                            FOCUS_RING_CLASS
                          )}
                        >
                          Forgot?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id={passwordId}
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={6}
                        autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className={cn(INPUT_CLASS, "pr-11")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className={cn(
                          "absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--sys-on-surface-tertiary)] hover:text-[var(--sys-on-surface)] cursor-pointer",
                          FOCUS_RING_CLASS
                        )}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className={cn(
                    "w-full min-h-[44px] px-4 py-2.5 rounded-[var(--sys-radius-md)] bg-[var(--sys-primary)] hover:opacity-95 text-[var(--sys-on-primary)] text-sm font-semibold inline-flex items-center justify-center transition-opacity cursor-pointer disabled:opacity-50",
                    FOCUS_RING_CLASS
                  )}
                >
                  {busyProvider === "email"
                    ? mode === "register"
                      ? "Creating account…"
                      : mode === "reset"
                        ? "Sending…"
                        : "Signing in…"
                    : mode === "register"
                      ? "Create account"
                      : mode === "reset"
                        ? "Send reset link"
                        : "Sign in"}
                </button>
              </form>

              {/* Footer Mode Switch */}
              <div className="text-center text-xs text-[var(--sys-on-surface-secondary)]">
                {mode === "signin" ? (
                  <span>
                    Don&apos;t have an account?{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className={cn(
                        "font-semibold text-[var(--sys-primary)] hover:underline cursor-pointer rounded px-1 py-0.5",
                        FOCUS_RING_CLASS
                      )}
                    >
                      Sign up
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className={cn(
                      "font-medium text-[var(--sys-primary)] hover:underline cursor-pointer rounded px-2 py-1",
                      FOCUS_RING_CLASS
                    )}
                  >
                    Back to sign in
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
