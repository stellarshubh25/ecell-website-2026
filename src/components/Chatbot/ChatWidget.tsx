"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, MessageCircle, X } from "lucide-react";
import { usePathname } from "next/navigation";

const privatePaths = [
  "/admin",
  "/dashboard",
  "/login",
  "/signup",
  "/forgot-password",
  "/change-password",
  "/google-callback",
  "/auth",
];

export default function ChatWidget() {
  const pathname = usePathname();
  const isPrivate = privatePaths.some(
    (path) => pathname === path || pathname?.startsWith(path + "/"),
  );
  const url = getChatUrl(process.env.NEXT_PUBLIC_CHATBOT_URL);

  if (!url || isPrivate) return null;
  return <FloatingChat url={url} />;
}

function getChatUrl(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (
      url.username ||
      url.password ||
      (url.protocol !== "https:" && !(url.protocol === "http:" && isLocal))
    ) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

function FloatingChat({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  function closeChat() {
    setOpen(false);
    launcher.current?.focus();
  }

  function openChat() {
    setStarted(true);
    setOpen(true);
  }

  useEffect(() => {
    if (open) closeButton.current?.focus();
  }, [open]);

  // Trust messages only from this iframe at the configured chatbot origin.
  useEffect(() => {
    const origin = new URL(url).origin;
    function receive(event: MessageEvent) {
      if (
        event.origin !== origin ||
        event.source !== frame.current?.contentWindow
      ) {
        return;
      }
      if (event.data === "ecell:chat-ready") setReady(true);
      if (event.data === "ecell:chat-close") closeChat();
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [url]);

  useEffect(() => {
    if (!started || ready) return;
    const timer = window.setTimeout(() => setSlow(true), 12_000);
    return () => window.clearTimeout(timer);
  }, [started, ready]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeChat();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="ecell-chat-widget" data-ecell-chat-widget>
      {/* Mount on the first open; keep it mounted when minimized. */}
      {started && (
        <section
          id="ecell-chat-panel"
          className="ecell-chat-panel"
          role="region"
          aria-label="E-Cell Startup Chat"
          hidden={!open}
        >
          <header className="ecell-chat-header">
            <div className="ecell-chat-heading">
              <span className="ecell-chat-avatar" aria-hidden="true">
                <MessageCircle size={20} />
              </span>
              <div>
                <strong>Startup Chat</strong>
                <span>E-Cell NIT Silchar</span>
              </div>
            </div>
            <div className="ecell-chat-actions">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open chatbot in a new tab"
                title="Open in a new tab"
              >
                <ExternalLink size={18} aria-hidden="true" />
              </a>
              <button
                ref={closeButton}
                type="button"
                onClick={closeChat}
                aria-label="Minimize chatbot"
                title="Minimize"
              >
                <X size={22} aria-hidden="true" />
              </button>
            </div>
          </header>
          {!ready && (
            <div className="ecell-chat-status" role="status">
              {slow
                ? "Chat is taking a while to start. You can also open it in a new tab."
                : "Connecting to Startup Chat…"}
            </div>
          )}
          <iframe
            ref={frame}
            className="ecell-chat-frame"
            src={url}
            title="E-Cell Startup Chat assistant"
            sandbox="allow-scripts allow-same-origin allow-forms"
            referrerPolicy="strict-origin"
          />
        </section>
      )}
      <button
        ref={launcher}
        type="button"
        className="ecell-chat-launcher"
        onClick={open ? closeChat : openChat}
        aria-label={open ? "Minimize E-Cell chat" : "Open E-Cell Startup Chat"}
        aria-expanded={open}
        aria-controls={started ? "ecell-chat-panel" : undefined}
        title={open ? "Minimize chat" : "Ask E-Cell"}
      >
        {open ? (
          <X size={26} aria-hidden="true" />
        ) : (
          <MessageCircle size={26} aria-hidden="true" />
        )}
        <span>{open ? "Close" : "Ask E-Cell"}</span>
      </button>
    </div>
  );
}
