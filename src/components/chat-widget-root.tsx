import { useState, useEffect } from "react";
import { ChatWidgetProvider, ChatTrigger } from "@francocdev/ai-chat-widget";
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

export function ChatWidgetRoot() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setIsDark(document.documentElement.classList.contains("dark"));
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

  const theme = isDark ? darkTheme : lightTheme;

  // Override the widget's trigger CSS variables so the button matches the current theme
  const triggerStyle = {
    ["--acw-primary" as string]: isDark ? "hsl(0 0% 98%)" : "hsl(220 20% 10%)",
    ["--acw-primary-foreground" as string]: isDark ? "hsl(220 20% 10%)" : "hsl(0 0% 98%)",
  };

  return (
    <>
      <style>{`
        .acw-trigger-btn {
          height: 2.5rem !important;
          width: 2.5rem !important;
        }
      `}</style>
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
        <ChatTrigger style={triggerStyle} />
      </ChatWidgetProvider>
    </>
  );
}
