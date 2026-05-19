import { ChatWidgetProvider, ChatTrigger } from "@francocdev/ai-chat-widget";

export function ChatWidgetRoot() {
  return (
    <ChatWidgetProvider
      config={{
        apiEndpoint: "/api/chat",
        title: "Ask about me",
        subtitle: "Powered by Groq + Llama",
        placeholder: "Ask something...",
        emptyStateMessage:
          "Ask me anything about Franco — his work, skills, or experience.",
      }}
    >
      <ChatTrigger />
    </ChatWidgetProvider>
  );
}
