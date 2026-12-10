"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthLandingProps = {
  configured: boolean;
  callbackError: boolean;
};

type AuthMode = "signin" | "signup";

export default function AuthLanding({ configured, callbackError }: AuthLandingProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    callbackError ? "That confirmation link could not be verified. Please try again." : "",
  );
  const [notice, setNotice] = useState("");

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (signUpError) throw signUpError;
        if (data.session) {
          router.replace("/assistant");
          router.refresh();
          return;
        }

        setPassword("");
        setNotice("Account created. Check your inbox to confirm your email, then sign in.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) throw signInError;
        router.replace("/assistant");
        router.refresh();
      }
    } catch (authError) {
      setError(
        authError instanceof Error
          ? authError.message
          : "Authentication is temporarily unavailable. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    if (busy || nextMode === mode) return;
    setMode(nextMode);
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setError("");
    setNotice("");
  }

  return (
    <main className="auth-shell">
      <header className="auth-topbar">
        <a className="auth-brand" href="/" aria-label="J.A.R.V.I.S. home">
          <span className="auth-brand-mark" aria-hidden="true">J</span>
          <span className="auth-brand-copy">
            <strong>J.A.R.V.I.S.</strong>
            <small>PERSONAL INTELLIGENCE</small>
          </span>
        </a>
        <div className="auth-security-label">
          <span className="auth-security-dot" />
          <span>PRIVATE BY DESIGN</span>
        </div>
      </header>

      <div className="auth-layout">
        <section className="auth-story" aria-labelledby="landing-title">
          <p className="auth-eyebrow"><span /> YOUR DAY, IN SYNC</p>
          <h1 id="landing-title">
            A little more<br />
            <span>in command.</span>
          </h1>
          <p className="auth-intro">
            Meet the voice-first assistant that turns a thought into the next right action.
          </p>

          <div className="auth-preview" aria-label="Jarvis voice assistant preview">
            <div className="preview-topline">
              <span className="preview-signal"><i /><i /><i /></span>
              <span>LIVE INTERACTION</span>
              <span className="preview-time">00:04</span>
            </div>
            <div className="preview-message preview-user">
              <span>YOU</span>
              <p>What time is it?</p>
            </div>
            <div className="preview-message preview-assistant">
              <span>JARVIS</span>
              <p>It&apos;s 9:41. What&apos;s next?</p>
            </div>
            <div className="preview-wave" aria-hidden="true">
              {Array.from({ length: 39 }, (_, index) => (
                <i key={index} style={{ "--wave-index": index } as React.CSSProperties} />
              ))}
            </div>
          </div>

          <div className="auth-promises">
            <div>
              <span className="promise-icon" aria-hidden="true">◈</span>
              <span><strong>Made for focus</strong><small>One clear command at a time</small></span>
            </div>
            <div>
              <span className="promise-icon promise-icon-lock" aria-hidden="true">⌑</span>
              <span><strong>Your session stays yours</strong><small>Secure sign-in, private history</small></span>
            </div>
          </div>
        </section>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-card-orb" aria-hidden="true" />
          <div className="auth-card-heading">
            <span className="auth-card-kicker">SECURE ACCESS / 01</span>
            <h2 id="auth-title">{mode === "signin" ? "Welcome back." : "Start your session."}</h2>
            <p>
              {mode === "signin"
                ? "Sign in to continue with J.A.R.V.I.S."
                : "Create an account to set up your personal assistant."}
            </p>
          </div>

          <div className="auth-mode-switch" role="group" aria-label="Authentication mode">
            <button
              type="button"
              className={mode === "signin" ? "active" : ""}
              disabled={busy}
              aria-pressed={mode === "signin"}
              onClick={() => changeMode("signin")}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === "signup" ? "active" : ""}
              disabled={busy}
              aria-pressed={mode === "signup"}
              onClick={() => changeMode("signup")}
            >
              Create account
            </button>
          </div>

          <form key={mode} className="auth-form" onSubmit={submitCredentials}>
            <label htmlFor="auth-email">Email address</label>
            <div className="auth-input-wrap">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <rect x="2.5" y="4" width="15" height="12" rx="2" />
                <path d="m3.5 5 6.5 5 6.5-5" />
              </svg>
              <input
                id="auth-email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                disabled={busy || !configured}
              />
            </div>

            <div className="auth-password-heading">
              <label htmlFor="auth-password">Password</label>
              {mode === "signup" && <span>8+ characters</span>}
            </div>
            <div className="auth-input-wrap">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <rect x="3.5" y="8.5" width="13" height="9" rx="2" />
                <path d="M6.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5m-3.5 4v2" />
              </svg>
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={mode === "signup" ? 8 : 1}
                required
                disabled={busy || !configured}
              />
              <button
                type="button"
                className="password-visibility"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={!configured}
              >
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>

            {!configured && (
              <p className="auth-config-note" role="status">
                Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and a publishable key to enable secure sign-in.
              </p>
            )}
            {error && <p className="auth-feedback auth-feedback-error" role="alert">{error}</p>}
            {notice && <p className="auth-feedback auth-feedback-success" role="status">{notice}</p>}

            <button className="auth-submit" type="submit" disabled={!configured || busy}>
              <span>{busy ? "Working…" : mode === "signin" ? "Sign in securely" : "Create account"}</span>
              {!busy && <span className="auth-submit-arrow" aria-hidden="true">↗</span>}
            </button>
          </form>

          <div className="auth-card-foot">
            <span className="auth-lock" aria-hidden="true">⌑</span>
            <span>Protected by Supabase Auth</span>
          </div>
        </section>
      </div>

      <footer className="auth-footer">
        <span>J.A.R.V.I.S. <i>PERSONAL ASSISTANT</i></span>
        <span>VOICE. CLARITY. CONTROL.</span>
      </footer>
    </main>
  );
}
