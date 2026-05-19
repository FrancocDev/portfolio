import { useState, lazy, Suspense, useCallback, useEffect } from "react";
import { MessageCircle, X } from "lucide-react";

const ChatWidgetLazy = lazy(() => import("./chat-widget"));

const UI_STORAGE_KEY = "chat-widget-ui-state";

function getInitialUIState() {
  if (typeof window === "undefined") return { isOpen: false, loaded: false };
  try {
    const stored = localStorage.getItem(UI_STORAGE_KEY);
    return stored ? JSON.parse(stored) : { isOpen: false, loaded: false };
  } catch {
    return { isOpen: false, loaded: false };
  }
}

export function ChatWidgetWrapper() {
  const [uiState, setUiState] = useState(getInitialUIState);
  const { isOpen, loaded } = uiState;

  useEffect(() => {
    localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(uiState));
  }, [uiState]);

  const handleToggle = useCallback(() => {
    setUiState(prev => {
      if (!prev.loaded) {
        return { loaded: true, isOpen: true };
      }
      return { ...prev, isOpen: !prev.isOpen };
    });
  }, []);

  return (
    <div className="fixed right-6 bottom-6 z-50 flex flex-col items-end gap-3">
      {loaded && isOpen && (
        <Suspense fallback={null}>
          <ChatWidgetLazy isOpen={isOpen} onToggle={handleToggle} />
        </Suspense>
      )}

      <button
        onClick={handleToggle}
        className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg shadow-black/20 transition-transform hover:scale-105 active:scale-95"
        aria-label="Toggle chat"
      >
        {isOpen && loaded ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageCircle className="h-5 w-5" />
        )}
      </button>
    </div>
  );
}
