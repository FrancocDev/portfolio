import type { ToolComponentProps } from "@francocdev/ai-chat-widget";
import { Download, CheckCircle } from "lucide-react";

export function DownloadResumeTool({ addToolResult }: ToolComponentProps) {
  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = "/franco-carrara-resume.pdf";
    link.download = "Franco Carrara - Resume.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.umami?.track("resume_download_chat");
    addToolResult({ downloaded: true, message: "The resume was downloaded successfully." });
  };

  return (
    <div className="flex flex-col gap-2 py-2">
      <p className="text-sm text-muted-foreground">
        Download Franco&apos;s resume:
      </p>
      <button
        onClick={handleDownload}
        className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <Download className="h-3 w-3" />
        Download Resume (PDF)
      </button>
    </div>
  );
}
