declare module "@fontsource/*";

interface Window {
  umami?: {
    track: (eventName: string, eventData?: Record<string, string | number | boolean>) => void;
  };
  __toast?: (
    message: string,
    type?: "success" | "error" | "info",
    duration?: number
  ) => void;
  __profileDownloadInit?: boolean;
  __copyEmailInit?: boolean;
  __umamiTrackingInit?: boolean;
}
