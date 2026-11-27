import { memo, startTransition, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ChatWidget,
  ChatWidgetProvider,
} from "@francocdev/ai-chat-widget";
import { MessageCircle, X } from "lucide-react";
import { ContactFormTool } from "./contact-form-tool";
import { DownloadResumeTool } from "./download-resume-tool";

const lightTheme = {
  primary: "240 5.9% 10%",
  primaryForeground: "0 0% 98%",
  muted: "240 4.8% 95.9%",
  card: "0 0% 100%",
  border: "240 5.9% 90%",
  foreground: "240 10% 3.9%",
  mutedForeground: "240 3.8% 46.1%",
  background: "0 0% 100%",
  destructive: "0 84.2% 60.2%",
  ring: "240 5.9% 10%",
};

const darkTheme = {
  primary: "0 0% 98%",
  primaryForeground: "240 5.9% 10%",
  muted: "240 3.7% 15.9%",
  card: "240 10% 3.9%",
  border: "240 3.7% 19%",
  foreground: "0 0% 98%",
  mutedForeground: "240 5% 64.9%",
  background: "0 0% 3%",
  destructive: "0 62.8% 30.6%",
  ring: "240 4.9% 83.9%",
};

function ChatWidgetRootComponent() {
  const [isDark, setIsDark] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalTarget(document.body);

    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const dark = document.documentElement.classList.contains("dark");
        // Re-theming the widget is not urgent; don't block the theme click.
        startTransition(() => setIsDark(dark));
      });
    };
    check();

    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  // Lets other UI (e.g. the command palette) open the assistant.
  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener("chat-widget:open", open);
    return () => window.removeEventListener("chat-widget:open", open);
  }, []);

  const theme = isDark ? darkTheme : lightTheme;

  if (!portalTarget) return null;

  return createPortal(
    <ChatWidgetProvider
      config={{
        apiEndpoint: "/api/chat",
        title: "Ask about me",
        subtitle: "Powered by @francocdev/ai-chat-widget",
        placeholder: "Ask something...",
        emptyStateMessage:
          "Ask me anything about Franco — his work, skills, or experience.",
        theme,
        tools: {
          showContactForm: ContactFormTool,
          downloadResume: DownloadResumeTool,
        },
      }}
    >
      <style>{`
        .portfolio-chat-widget {
          position: fixed !important;
          right: 1.5rem !important;
          bottom: 1.5rem !important;
          z-index: 9999 !important;
          display: flex !important;
          width: max-content !important;
          max-width: calc(100vw - 3rem) !important;
          flex-direction: column !important;
          align-items: flex-end !important;
          gap: 0.75rem !important;
          pointer-events: none !important;
        }

        .portfolio-chat-widget > * {
          pointer-events: auto !important;
        }

        .acw-trigger-btn {
          display: flex !important;
          height: 2.5rem !important;
          width: 2.5rem !important;
          align-items: center !important;
          justify-content: center !important;
          border: 0 !important;
          border-radius: 0.5rem !important;
          background-color: var(--acw-primary) !important;
          color: var(--acw-primary-foreground) !important;
          cursor: pointer !important;
        }

        .acw-chat-panel {
          box-sizing: border-box !important;
          width: min(20rem, calc(100vw - 2rem)) !important;
          max-width: calc(100vw - 2rem) !important;
          height: min(28rem, calc(100dvh - 5rem)) !important;
          max-height: calc(100dvh - 5rem) !important;
          overflow: hidden !important;
        }
      `}</style>
      <div className="portfolio-chat-widget">
        {isOpen && <ChatWidget onClose={() => setIsOpen(false)} />}
        <button
          type="button"
          className="acw-trigger-btn"
          style={{
            ["--acw-primary" as string]: isDark
              ? "hsl(0 0% 98%)"
              : "hsl(220 20% 10%)",
            ["--acw-primary-foreground" as string]: isDark
              ? "hsl(220 20% 10%)"
              : "hsl(0 0% 98%)",
          }}
          aria-label={isOpen ? "Close chat" : "Open chat"}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(open => !open)}
        >
          {isOpen ? (
            <X className="acw-h-5 acw-w-5" aria-hidden="true" />
          ) : (
            <MessageCircle className="acw-h-5 acw-w-5" aria-hidden="true" />
          )}
        </button>
      </div>
    </ChatWidgetProvider>,
    portalTarget
  );
}

export const ChatWidgetRoot = memo(ChatWidgetRootComponent);
