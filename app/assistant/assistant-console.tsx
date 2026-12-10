"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AssistantAction = {
  type: "open_url";
  app: string;
  url: string;
};

type AssistantReply = {
  intent: "check_time" | "open_app" | "help" | "unknown";
  confidence: number;
  response: string;
  action: AssistantAction | null;
  timestamp: string;
};

type RecognitionResult = {
  isFinal: boolean;
  0: { transcript: string };
};

type RecognitionEvent = {
  results: ArrayLike<RecognitionResult>;
};

type RecognitionError = {
  error: string;
};

type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

type RequestStatus = "idle" | "listening" | "thinking";

const QUICK_COMMANDS = ["What time is it?", "Open Calendar"];
const APP_LAUNCH_REQUEST = /^\s*(?:(?:please|can you|could you|would you)\s+)*(?:open|launch|start|go to|navigate to|take me to)\b/i;
const KNOWN_WEB_APP = /\b(?:you\s*tube|gmail|google\s+mail|calendar|maps|spotify|notion|git\s*hub|github|calculator|calc)\b/i;
const SAFE_APP_HOSTS = new Set([
  "www.youtube.com",
  "mail.google.com",
  "calendar.google.com",
  "maps.google.com",
  "open.spotify.com",
  "www.notion.so",
  "github.com",
  "www.google.com",
]);

function reserveAppWindow(command: string): Window | null {
  if (!APP_LAUNCH_REQUEST.test(command) || !KNOWN_WEB_APP.test(command)) return null;
  try {
    return window.open("about:blank", "_blank");
  } catch {
    return null;
  }
}

function launchApp(action: AssistantAction, pendingWindow: Window | null): boolean {
  let target: URL;
  try {
    target = new URL(action.url);
  } catch {
    pendingWindow?.close();
    return false;
  }

  if (target.protocol !== "https:" || !SAFE_APP_HOSTS.has(target.hostname)) {
    pendingWindow?.close();
    return false;
  }

  const destination = pendingWindow && !pendingWindow.closed
    ? pendingWindow
    : window.open("about:blank", "_blank");
  if (!destination) return false;

  try {
    destination.opener = null;
    destination.location.replace(target.href);
    return true;
  } catch {
    destination.close();
    return false;
  }
}

function speak(text: string): boolean {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    return false;
  }

  const synthesis = window.speechSynthesis;
  synthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = navigator.language || "en-US";
  synthesis.speak(utterance);
  return true;
}

function friendlyError(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was denied. Allow microphone access in your browser, then try again.";
    case "no-speech":
      return "I didn't hear anything. Try again or type your command.";
    case "audio-capture":
      return "No microphone was found. Connect a microphone or type your command instead.";
    default:
      return "Voice capture stopped unexpectedly. You can retry or type your command.";
  }
}

type AssistantConsoleProps = {
  userEmail: string;
};

export default function AssistantConsole({ userEmail }: AssistantConsoleProps) {
  const router = useRouter();
  const [status, setStatus] = useState<RequestStatus>("idle");
  const [signingOut, setSigningOut] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechOutputSupported, setSpeechOutputSupported] = useState(false);
  const [input, setInput] = useState("");
  const [lastCommand, setLastCommand] = useState("");
  const [reply, setReply] = useState<AssistantReply | null>(null);
  const [error, setError] = useState("");
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    const speechWindow = window as SpeechRecognitionWindow;
    setSpeechSupported(Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition));
    setSpeechOutputSupported(
      "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined",
    );

    return () => {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const sendCommand = useCallback(async (rawText: string, pendingWindow: Window | null = null) => {
    const text = rawText.trim();
    if (!text) {
      pendingWindow?.close();
      setError("Enter a command first.");
      return;
    }

    setLastCommand(text);
    setInput(text);
    setReply(null);
    setError("");
    setStatus("thinking");

    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          timeZone,
          locale: navigator.language || "en-US",
        }),
      });

      const payload = (await response.json()) as Partial<AssistantReply> & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "The assistant could not process that command.");
      }
      if (typeof payload.response !== "string" || typeof payload.timestamp !== "string") {
        throw new Error("The assistant returned an incomplete response. Please try again.");
      }

      let completedReply = payload as AssistantReply;
      if (completedReply.action) {
        const launched = launchApp(completedReply.action, pendingWindow);
        if (!launched) {
          completedReply = {
            ...completedReply,
            response:
              `Your browser blocked the new tab. Use the Launch ${completedReply.action.app} button below.`,
          };
        }
      } else {
        pendingWindow?.close();
      }

      setReply(completedReply);
      setStatus("idle");
      speak(completedReply.response);
    } catch (requestError) {
      pendingWindow?.close();
      setStatus("idle");
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The assistant could not be reached. Please try again.",
      );
    }
  }, []);

  function toggleListening(): void {
    if (status === "listening") {
      recognitionRef.current?.stop();
      return;
    }
    if (status === "thinking") return;

    const speechWindow = window as SpeechRecognitionWindow;
    const SpeechRecognitionApi = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionApi) {
      setError("Speech recognition isn't supported in this browser. Type a command below instead.");
      return;
    }

    setError("");
    setReply(null);
    const recognition = new SpeechRecognitionApi();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setStatus("listening");
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript.trim())
        .filter(Boolean)
        .join(" ");
      if (transcript) void sendCommand(transcript, reserveAppWindow(transcript));
    };
    recognition.onerror = (event) => {
      setStatus("idle");
      setError(friendlyError(event.error));
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setStatus((current) => (current === "listening" ? "idle" : current));
    };
    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setStatus("idle");
      setError("The microphone could not start. Check browser permissions and try again.");
    }
  }

  function submitText(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void sendCommand(input, reserveAppWindow(input));
  }

  async function signOut(): Promise<void> {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const { error: signOutError } = await createSupabaseBrowserClient().auth.signOut();
      if (signOutError) throw signOutError;
      router.replace("/");
      router.refresh();
    } catch {
      setError("Sign out could not be completed. Please try again.");
      setSigningOut(false);
    }
  }

  const statusLabel =
    status === "listening" ? "Listening" : status === "thinking" ? "Processing" : "Ready";

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Jarvis home">
          <span className="brand-mark" aria-hidden="true">
            J
          </span>
          <span className="brand-copy">
            <strong>J.A.R.V.I.S.</strong>
            <small>PERSONAL VOICE SYSTEM</small>
          </span>
        </a>
        <div className="console-account">
          <div className="connection-state">
            <span className="connection-dot" />
            <span>WEB INTERFACE</span>
            <span className="connection-divider">/</span>
            <span className="connection-ready">READY</span>
          </div>
          <span className="console-user-email" title={userEmail}>{userEmail}</span>
          <button className="console-signout" type="button" onClick={() => void signOut()} disabled={signingOut}>
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="eyebrow">
          <span className="eyebrow-mark" />
          VOICE COMMAND INTERFACE
        </div>
        <h1>
          At your service<span>.</span>
        </h1>
        <p>Speak naturally. I&apos;ll take it from there.</p>
      </section>

      <div className="workspace">
        <section className="command-panel" aria-labelledby="command-title">
          <div className="panel-heading">
            <div>
              <span className="section-index">01 / INPUT</span>
              <h2 id="command-title">Command center</h2>
            </div>
            <div className={`status-pill status-${status}`} aria-live="polite">
              <span className="status-dot" />
              {statusLabel}
            </div>
          </div>

          <div className={`mic-stage ${status === "listening" ? "is-listening" : ""}`}>
            <span className="orbit orbit-one" aria-hidden="true" />
            <span className="orbit orbit-two" aria-hidden="true" />
            <button
              className="mic-button"
              type="button"
              onClick={toggleListening}
              disabled={status === "thinking"}
              aria-label={status === "listening" ? "Stop listening" : "Start voice command"}
              aria-pressed={status === "listening"}
            >
              {status === "thinking" ? (
                <span className="thinking-spinner" aria-hidden="true" />
              ) : status === "listening" ? (
                <span className="stop-icon" aria-hidden="true" />
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true" className="mic-icon">
                  <path d="M12 14.5a3.5 3.5 0 0 0 3.5-3.5V5a3.5 3.5 0 0 0-7 0v6a3.5 3.5 0 0 0 3.5 3.5Z" />
                  <path d="M19 10.5a7 7 0 0 1-14 0M12 17.5V22m-4 0h8" />
                </svg>
              )}
            </button>
          </div>

          <p className="mic-hint">
            {status === "listening"
              ? "I'm listening — speak your command"
              : status === "thinking"
                ? "Working on that now…"
                : speechSupported
                  ? "Tap the microphone and speak"
                  : "Voice capture unavailable here — type a command below"}
          </p>

          <form className="text-command-form" onSubmit={submitText}>
            <label className="sr-only" htmlFor="command-input">
              Type a command
            </label>
            <input
              id="command-input"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Or type a command…"
              maxLength={500}
              disabled={status === "thinking"}
              autoComplete="off"
            />
            <button type="submit" disabled={status === "thinking" || !input.trim()}>
              Send <span aria-hidden="true">↗</span>
            </button>
          </form>

          <div className="quick-commands" aria-label="Example commands">
            <span className="quick-label">TRY</span>
            {QUICK_COMMANDS.map((command) => (
              <button
                key={command}
                type="button"
                className="quick-command"
                disabled={status === "thinking"}
                onClick={() => void sendCommand(command, reserveAppWindow(command))}
              >
                {command}
              </button>
            ))}
          </div>

          {error && (
            <p className="error-message" role="alert">
              <span aria-hidden="true">!</span> {error}
            </p>
          )}
        </section>

        <aside className="side-column">
          <section className="response-panel" aria-labelledby="response-title" aria-live="polite">
            <div className="panel-heading compact-heading">
              <div>
                <span className="section-index">02 / RESPONSE</span>
                <h2 id="response-title">Assistant reply</h2>
              </div>
              <span className="reply-symbol" aria-hidden="true">
                ◉
              </span>
            </div>

            {lastCommand ? (
              <div className="conversation">
                <div className="conversation-block user-block">
                  <span className="speaker-label">YOU ASKED</span>
                  <p>{lastCommand}</p>
                </div>
                {status === "thinking" ? (
                  <div className="reply-loading">
                    <span className="loading-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>Interpreting your command</span>
                  </div>
                ) : reply ? (
                  <div className="conversation-block assistant-block">
                    <span className="speaker-label">JARVIS</span>
                    <p>{reply.response}</p>
                    {speechOutputSupported && (
                      <button
                        className="speak-again"
                        type="button"
                        onClick={() => speak(reply.response)}
                        aria-label="Hear the assistant response again"
                      >
                        <svg viewBox="0 0 20 20" aria-hidden="true">
                          <path d="M3 8v4h3l4 3V5L6 8H3Z" />
                          <path d="M13 7a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" />
                        </svg>
                        Hear again
                      </button>
                    )}
                    {reply.action && (
                      <a
                        className="launch-link"
                        href={reply.action.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Launch {reply.action.app} <span aria-hidden="true">↗</span>
                      </a>
                    )}
                    <time dateTime={reply.timestamp} className="reply-time">
                      {formatReplyTime(reply.timestamp)}
                    </time>
                  </div>
                ) : error ? (
                  <div className="conversation-block assistant-block error-block">
                    <span className="speaker-label">JARVIS</span>
                    <p>{error}</p>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="empty-reply">
                <span className="empty-orbit" aria-hidden="true">
                  <span />
                </span>
                <p>Your conversation will appear here.</p>
                <small>Ask for the time or open a web app to begin.</small>
              </div>
            )}
          </section>

          <section className="capabilities-panel" aria-labelledby="capabilities-title">
            <div className="panel-heading compact-heading">
              <div>
                <span className="section-index">03 / CAPABILITIES</span>
                <h2 id="capabilities-title">Ready when you are</h2>
              </div>
            </div>
            <ul className="capability-list">
              <li>
                <span className="capability-icon time-icon" aria-hidden="true">◷</span>
                <span><strong>Check the time</strong><small>Uses your local time zone</small></span>
                <span className="capability-arrow" aria-hidden="true">↗</span>
              </li>
              <li>
                <span className="capability-icon app-icon" aria-hidden="true">▦</span>
                <span><strong>Open a web app</strong><small>Only approved destinations</small></span>
                <span className="capability-arrow" aria-hidden="true">↗</span>
              </li>
            </ul>
            <p className="capability-note">
              Approved web apps open in a new tab. Browser security does not allow websites to launch native desktop apps.
            </p>
          </section>
        </aside>
      </div>

      <footer className="footer">
        <span>J.A.R.V.I.S. <span className="footer-muted">/ PERSONAL ASSISTANT</span></span>
        <span>VOICE CAPTURE REQUIRES MICROPHONE PERMISSION</span>
      </footer>
    </main>
  );
}

function formatReplyTime(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "Just now";
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
}
