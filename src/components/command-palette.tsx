import { navigate } from "astro:transitions/client";
import {
  ArrowRight,
  Bot,
  Copy,
  CornerDownLeft,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  FolderCode,
  Hash,
  Loader2,
  Mail,
  Search,
  SunMoon,
  Award,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import {
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  isSemanticQuery,
  SEARCH_KIND_LABEL,
  SEARCH_KIND_PRIORITY,
  scoreSearchItem,
  searchLocally,
  type SearchItem,
  type SearchKind,
  type SemanticMatch,
} from "@/lib/search/core";

interface Props {
  email: string;
  resumePdf: string;
  socials: { github: string; linkedin: string };
}

interface PaletteEntry {
  key: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  external?: boolean;
  run: () => void;
}

type SemanticState =
  | { status: "idle" }
  | { status: "loading"; query: string }
  | { status: "done"; query: string; matches: SemanticMatch[] }
  | { status: "error"; query: string; message: string };

const KIND_ICON: Record<SearchKind, LucideIcon> = {
  section: Hash,
  page: ArrowRight,
  article: FileText,
  project: FolderCode,
  lab: FlaskConical,
  certification: Award,
};

const SEMANTIC_DEBOUNCE_MS = 450;
const MAX_PER_GROUP = 6;

function track(
  event: string,
  data?: Record<string, string | number | boolean>
) {
  window.umami?.track(event, data);
}

function isExternal(href: string) {
  return /^https?:\/\//.test(href);
}

export function CommandPalette({ email, resumePdf, socials }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchItem[] | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [semantic, setSemantic] = useState<SemanticState>({ status: "idle" });
  // The results list renders in a deferred pass so opening the dialog paints
  // immediately (keeps INP low); the list follows a frame later.
  const listReady = useDeferredValue(open);

  const returnFocusRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  // Non-modal `show()` + our own overlay, Esc and focus trap: `showModal()`
  // makes the whole document inert, which forces a document-wide style recalc
  // on every open/close and showed up as a slow interaction (INP).
  const show = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialog.show();
    inputRef.current?.focus();
    setOpen(true);
    track("command_palette_open");
  }, []);

  // Global shortcuts and triggers (navbar button, any [data-command-palette-trigger]).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialogRef.current?.open) close();
        else show();
      }
    };
    const onClick = (event: MouseEvent) => {
      if (
        (event.target as Element | null)?.closest(
          "[data-command-palette-trigger]"
        )
      ) {
        event.preventDefault();
        show();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
    };
  }, [close, show]);

  // Prefetch the static index when the browser is idle, or right away on open.
  useEffect(() => {
    if (index) return;
    let cancelled = false;
    const load = () =>
      fetch("/search-index.json")
        .then(response => (response.ok ? response.json() : []))
        .then((items: SearchItem[]) => {
          if (!cancelled) startTransition(() => setIndex(items));
        })
        .catch(() => {
          if (!cancelled) setIndex([]);
        });
    if (open) {
      load();
    } else {
      const idle =
        window.requestIdleCallback ??
        ((cb: () => void) => window.setTimeout(cb, 2000));
      const handle = idle(() => load());
      return () => {
        cancelled = true;
        (window.cancelIdleCallback ?? window.clearTimeout)(handle);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [open, index]);

  // Semantic pass for natural-language queries, debounced and abortable.
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || !isSemanticQuery(trimmed)) {
      setSemantic({ status: "idle" });
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSemantic({ status: "loading", query: trimmed });
      track("command_palette_semantic");
      try {
        const response = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: trimmed }),
          signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok || !body.ok) {
          setSemantic({
            status: "error",
            query: trimmed,
            message:
              response.status === 429
                ? "Smart search is busy. Showing quick results."
                : "Smart search is unavailable. Showing quick results.",
          });
          return;
        }
        setSemantic({
          status: "done",
          query: trimmed,
          matches: body.result.matches,
        });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        setSemantic({
          status: "error",
          query: trimmed,
          message: "Smart search is unavailable. Showing quick results.",
        });
      }
    }, SEMANTIC_DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const goTo = useCallback(
    (href: string) => {
      close();
      if (isExternal(href)) {
        window.open(href, "_blank", "noopener,noreferrer");
        return;
      }
      const url = new URL(href, window.location.href);
      if (url.pathname === window.location.pathname && url.hash) {
        document
          .getElementById(url.hash.slice(1))
          ?.scrollIntoView({ behavior: "smooth" });
        history.replaceState(history.state, "", url.hash);
        return;
      }
      navigate(href);
    },
    [close]
  );

  const actions = useMemo<PaletteEntry[]>(
    () => [
      {
        key: "action_contact",
        group: "Actions",
        title: "Get in touch",
        subtitle: "Open the contact form",
        icon: Mail,
        run: () => goTo("/contact"),
      },
      {
        key: "action_copy_email",
        group: "Actions",
        title: "Copy email",
        subtitle: email,
        icon: Copy,
        run: () => {
          close();
          navigator.clipboard
            .writeText(email)
            .then(() =>
              window.__toast?.("Email copied to clipboard", "success")
            )
            .catch(() => {
              window.location.href = `mailto:${email}`;
            });
        },
      },
      {
        key: "action_resume",
        group: "Actions",
        title: "Download resume",
        subtitle: "PDF",
        icon: Download,
        run: () => {
          close();
          const link = document.createElement("a");
          link.href = resumePdf;
          link.download = "";
          link.click();
        },
      },
      {
        key: "action_theme",
        group: "Actions",
        title: "Toggle theme",
        subtitle: "Switch between light and dark",
        icon: SunMoon,
        run: () => {
          close();
          document.querySelector<HTMLElement>("[data-theme-toggle]")?.click();
        },
      },
      {
        key: "action_assistant",
        group: "Actions",
        title: "Ask the AI assistant",
        subtitle: "Questions about Franco's work and experience",
        icon: Bot,
        run: () => {
          close();
          window.dispatchEvent(new CustomEvent("chat-widget:open"));
        },
      },
      {
        key: "action_linkedin",
        group: "Actions",
        title: "LinkedIn",
        icon: ExternalLink,
        external: true,
        run: () => goTo(socials.linkedin),
      },
      {
        key: "action_github",
        group: "Actions",
        title: "GitHub",
        icon: ExternalLink,
        external: true,
        run: () => goTo(socials.github),
      },
    ],
    [close, email, goTo, resumePdf, socials.github, socials.linkedin]
  );

  const entries = useMemo<PaletteEntry[]>(() => {
    const toEntry = (item: SearchItem, group: string): PaletteEntry => ({
      key: `${group}:${item.id}`,
      group,
      title: item.title,
      subtitle: item.description,
      icon: KIND_ICON[item.kind],
      external: isExternal(item.href),
      run: () => {
        track("command_palette_select", { kind: item.kind, id: item.id });
        goTo(item.href);
      },
    });

    if (!listReady) return [];
    const items = index ?? [];
    const byId = new Map(items.map(item => [item.id, item]));
    const result: PaletteEntry[] = [];

    // Smart (semantic) matches lead when they exist for the current query.
    const smartIds = new Set<string>();
    if (semantic.status === "done" && semantic.query === query.trim()) {
      for (const match of semantic.matches) {
        const item = byId.get(match.id);
        if (!item) continue;
        smartIds.add(item.id);
        result.push({ ...toEntry(item, "Best matches"), icon: Sparkles });
      }
    }

    const local = searchLocally(items, query).filter(
      item => !smartIds.has(item.id)
    );
    const matchedActions = query.trim()
      ? actions.filter(
          action =>
            scoreSearchItem(
              {
                id: action.key,
                kind: "page",
                title: action.title,
                description: action.subtitle ?? "",
                href: "",
                keywords: [],
              },
              query
            ) > 0
        )
      : actions;

    // Group order: sections, pages, actions, then content (sections first, always).
    const kinds = (Object.keys(SEARCH_KIND_PRIORITY) as SearchKind[]).sort(
      (a, b) => SEARCH_KIND_PRIORITY[a] - SEARCH_KIND_PRIORITY[b]
    );
    for (const kind of kinds) {
      const group = SEARCH_KIND_LABEL[kind];
      local
        .filter(item => item.kind === kind)
        .slice(0, MAX_PER_GROUP)
        .forEach(item => result.push(toEntry(item, group)));
      if (kind === "page") {
        matchedActions.forEach(action =>
          result.push({
            ...action,
            run: () => {
              track("command_palette_select", {
                kind: "action",
                id: action.key,
              });
              action.run();
            },
          })
        );
      }
    }
    return result;
  }, [actions, goTo, index, listReady, query, semantic]);

  // Reset selection when results change; keep the active option in view.
  useEffect(() => setActiveIndex(0), [query, semantic]);
  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const onDialogClose = () => {
    setOpen(false);
    returnFocusRef.current?.focus({ preventScroll: true });
    returnFocusRef.current = null;
    // Non-urgent: the dialog is already hidden by the browser.
    startTransition(() => {
      setQuery("");
      setSemantic({ status: "idle" });
    });
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex(current =>
        entries.length ? (current + 1) % entries.length : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(current =>
        entries.length ? (current - 1 + entries.length) % entries.length : 0
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      entries[activeIndex]?.run();
    }
  };

  const optionId = (i: number) => `${listboxId}-option-${i}`;
  let lastGroup = "";

  const onDialogKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    // Keep keyboard focus inside the palette while it is open.
    const focusables = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          onClick={close}
          className="fixed inset-0 z-[60] bg-background/80"
        />
      )}
      <dialog
        ref={dialogRef}
        aria-label="Search and quick actions"
        aria-modal="true"
        onClose={onDialogClose}
        onKeyDown={onDialogKeyDown}
        className="command-palette fixed inset-x-0 top-0 z-[61] m-0 mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-lg border border-border bg-popover p-0 text-popover-foreground shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-dashed border-border px-3">
          <Search
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={
              entries.length ? optionId(activeIndex) : undefined
            }
            aria-autocomplete="list"
            placeholder="Search or ask, e.g. “did you build integrations?”"
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {semantic.status === "loading" && (
            <Loader2
              className="size-4 shrink-0 animate-spin text-muted-foreground"
              aria-label="Searching"
            />
          )}
        </div>

        <div
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label="Results"
          className="max-h-[min(24rem,60vh)] min-h-16 overflow-y-auto p-1.5"
        >
          {index === null && listReady && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Loading…
            </p>
          )}
          {index !== null && listReady && entries.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              No results.{" "}
              <button
                type="button"
                className="cursor-pointer underline underline-offset-4"
                onClick={() =>
                  actions.find(a => a.key === "action_assistant")?.run()
                }
              >
                Ask the AI assistant
              </button>
            </p>
          )}
          {entries.map((entry, i) => {
            const showGroup = entry.group !== lastGroup;
            lastGroup = entry.group;
            const Icon = entry.icon;
            return (
              <div key={entry.key}>
                {showGroup && (
                  <p
                    className="px-2.5 pt-2.5 pb-1 font-mono text-[11px] tracking-wide text-muted-foreground uppercase"
                    aria-hidden="true"
                  >
                    {entry.group}
                  </p>
                )}
                <div
                  id={optionId(i)}
                  role="option"
                  data-index={i}
                  aria-selected={i === activeIndex}
                  onMouseMove={() => setActiveIndex(i)}
                  onClick={() => entry.run()}
                  className="flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
                >
                  <Icon
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {entry.title}
                    </span>
                    {entry.subtitle && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {entry.subtitle}
                      </span>
                    )}
                  </span>
                  {entry.external ? (
                    <ExternalLink
                      className="size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  ) : (
                    i === activeIndex && (
                      <CornerDownLeft
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-dashed border-border px-3 py-2 font-mono text-[11px] text-muted-foreground">
          <span aria-live="polite">
            {semantic.status === "error"
              ? semantic.message
              : semantic.status === "loading"
                ? "Searching with Jev…"
                : semantic.status === "done" && semantic.matches.length > 0
                  ? "Best matches by Jev"
                  : "↑↓ to move · ↵ to open · esc to close"}
          </span>
          <span className="hidden sm:inline">⌘K / Ctrl K</span>
        </div>
      </dialog>
    </>
  );
}

export default CommandPalette;
