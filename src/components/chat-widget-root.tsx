import { useState, useEffect } from "react";
import { ChatWidgetProvider, ChatTrigger } from "@francocdev/ai-chat-widget";
import { cn } from "@/lib/utils";
import { ContactFormTool } from "./contact-form-tool";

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
    const check = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    check();

    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  const theme = isDark ? darkTheme : lightTheme;

  return (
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
        },
      }}
    >
      <ChatTrigger
        className={cn(
          "!fixed !z-50",
          "!right-16 !bottom-[4rem]",
          "lg:!left-[calc(100vw/2+400px-3rem)] lg:!right-auto",
          "[&_button]:!h-10 [&_button]:!w-10",
          "[&_button]:!rounded-md",
          "[&_button]:!inline-flex [&_button]:!items-center [&_button]:!justify-center",
          "[&_button]:!bg-primary [&_button]:!text-primary-foreground",
          "[&_button]:hover:!bg-primary/90",
          "[&_button]:!transition-colors [&_button]:!duration-150",
          "[&_button]:!focus-visible:outline-none",
          "[&_button]:!focus-visible:ring-2 [&_button]:!focus-visible:ring-ring",
          "[&_button]:!focus-visible:ring-offset-2",
          "[&_button]:disabled:!pointer-events-none [&_button]:disabled:!opacity-50",
          "[&_button]:!cursor-pointer",
          "[&_button]:!border-none [&_button]:!shadow-none",
          "[&_button_svg]:!pointer-events-none",
          "[&_button_svg]:!size-4",
          "[&_button_svg]:!shrink-0"
        )}
      />
    </ChatWidgetProvider>
  );
}
