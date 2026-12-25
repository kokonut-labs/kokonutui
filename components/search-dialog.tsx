"use client";

import { Dialog } from "@base-ui/react/dialog";
import type { SortedResult } from "fumadocs-core/search";
import { oramaStaticClient } from "fumadocs-core/search/client/orama-static";
import type { SharedProps } from "fumadocs-ui/contexts/search";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Hash,
  History,
  LayoutTemplate,
  type LucideIcon,
  Moon,
  Plug,
  Search,
  Sparkles,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { announceCopy } from "@/components/copy-toast";
import GithubIcon from "@/components/icons/github-icon";
import { installCommand } from "@/components/landing/home/data";
import { MONO } from "@/components/landing/home/styles";
import { siteConfig } from "@/config/site";
import type {
  PaletteCategory,
  PaletteData,
  PalettePage,
  PaletteTag,
} from "@/lib/search-palette";
import { trackLink } from "@/lib/track";
import { cn } from "@/lib/utils";

// Static search: downloads the build-time Orama index from /api/search once,
// then every keystroke is resolved in-browser — no server round-trips.
let client = oramaStaticClient();
let failures = 0;

async function searchIndex(query: string) {
  try {
    return await client.search(query);
  } catch (error) {
    // The client keeps a failed download for its address, so the next search
    // asks under a new one.
    failures += 1;
    client = oramaStaticClient({ from: `/api/search?retry=${failures}` });
    throw error;
  }
}

/* Data ------------------------------------------------------------------ */

let palette: Promise<PaletteData> | undefined;

/** The page list behind the empty state and the instant first results. */
function loadPalette() {
  palette ??= fetch("/api/search/palette")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Palette data: ${response.status}`);
      }
      return response.json() as Promise<PaletteData>;
    })
    .catch((error) => {
      // Not kept, so the next call tries again.
      palette = undefined;
      throw error;
    });
  return palette;
}

// This module only loads in the browser, when a search looks likely (see
// search-dialog-lazy.tsx), so the list is on its way before the first open.
loadPalette().catch(() => {
  // Retried when the dialog opens.
});
// An empty search downloads and loads the full index, so the first keystroke
// searches it right away instead of waiting on the download.
searchIndex("").catch(() => {
  // Retried on the first keystroke.
});

function usePalette() {
  const [data, setData] = useState<PaletteData>();
  useEffect(() => {
    let live = true;
    loadPalette()
      .then((next) => live && setData(next))
      .catch(() => {
        // Search still works from the Orama index alone.
      });
    return () => {
      live = false;
    };
  }, []);
  return data;
}

const RECENT_KEY = "kokonutui:search-recent";
const RECENT_MAX = 5;
const RECENT_SHOWN = 3;

function readRecent(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((v) => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

function rememberPage(url: string) {
  try {
    const next = [url, ...readRecent().filter((v) => v !== url)];
    localStorage.setItem(RECENT_KEY, JSON.stringify(next.slice(0, RECENT_MAX)));
  } catch {
    // Private mode: nothing to remember.
  }
}

/* Rows ------------------------------------------------------------------ */

interface Row {
  id: string;
  kind: "page" | "match" | "category" | "command";
  title: ReactNode;
  /** Muted text after the title: a description or a matched line. */
  detail?: ReactNode;
  code?: string;
  /** A Pro component listed among the free ones. */
  pro?: boolean;
  icon?: LucideIcon | typeof GithubIcon;
  /** Right side: the category, a tag or a count. */
  meta?: ReactNode;
  url?: string;
  page?: PalettePage;
  category?: PaletteCategory;
  run?: () => void;
  /** The verb in the footer for Enter. */
  verb: string;
}

interface Section {
  id: string;
  label: string;
  rows: Row[];
}

const GUIDE_ICONS: Record<string, LucideIcon> = {
  "/docs": BookOpen,
  "/docs/agents": Plug,
  "/docs/changelog": History,
  "/docs/templates": LayoutTemplate,
  "/docs/pro": Sparkles,
};

const TAG_STYLE: Record<PaletteTag, string> = {
  New: "text-[#15852A] dark:text-[#3BB44B]",
  Updated: "text-black/45 dark:text-white/45",
  Pro: "text-[#FF2D55]",
};

function Tag({ tag }: { tag: PaletteTag }) {
  return (
    <span className={cn(MONO, "text-[10.5px] uppercase", TAG_STYLE[tag])}>
      {tag}
    </span>
  );
}

function pageRow(page: PalettePage, showCategory: boolean, id = page.url): Row {
  return {
    id,
    kind: "page",
    title: page.title,
    detail: page.description,
    code: page.code,
    icon: page.code ? undefined : (GUIDE_ICONS[page.url] ?? BookOpen),
    // A Pro peek has no catalog code; its tag stands in the code column.
    pro: Boolean(page.category && page.tag === "Pro"),
    meta: (
      <span className="flex items-center gap-2.5">
        {page.tag && !(page.category && page.tag === "Pro") && (
          <Tag tag={page.tag} />
        )}
        {showCategory && page.category && <span>{page.category}</span>}
      </span>
    ),
    url: page.url,
    page,
    verb: "Open",
  };
}

function categoryRow(category: PaletteCategory): Row {
  return {
    id: `category:${category.url}`,
    kind: "category",
    title: category.title,
    code: category.prefix,
    meta: (
      <span className="flex items-center gap-2.5">
        {category.fresh > 0 && (
          <span
            className={cn(
              MONO,
              "text-[#15852A] text-[10.5px] dark:text-[#3BB44B]"
            )}
          >
            {category.fresh} NEW
          </span>
        )}
        <span className="tabular-nums">{category.pages.length}</span>
        <ChevronRight aria-hidden className="-mr-1 size-3.5" />
      </span>
    ),
    url: category.url,
    category,
    verb: "Show parts",
  };
}

const WORD_START = /[\s\-/]/;

/** Rank a title or description against the query; 0 is no match. */
function score(text: string | undefined, query: string) {
  if (!text) {
    return 0;
  }
  const value = text.toLowerCase();
  const at = value.indexOf(query);
  if (at === 0) {
    return 3;
  }
  if (at > 0) {
    return WORD_START.test(value[at - 1]) ? 2 : 1;
  }
  return 0;
}

/** Title-and-description matches, instant, while the full index loads. */
function localPages(data: PaletteData, query: string, urls: string[]) {
  return urls
    .map((url) => data.pages[url])
    .filter(Boolean)
    .map((page) => ({
      page,
      rank:
        score(page.title, query) * 2 +
        Math.min(score(page.description, query), 1),
    }))
    .filter((entry) => entry.rank > 0)
    .sort((a, b) => b.rank - a.rank)
    .map((entry) => entry.page);
}

const MARKDOWN = /[*_`]|\[([^\]]*)\]\([^)]*\)/g;

function plain(text: string) {
  return text.replace(MARKDOWN, (_, label?: string) => label ?? "").trim();
}

const ESCAPE = /[.*+?^${}()|[\]\\]/g;
const SPACES = /\s+/;

/** The query's words drawn in ink inside a muted line. */
function highlight(text: string, query: string): ReactNode {
  const words = query
    .split(SPACES)
    .filter((word) => word.length > 1)
    .map((word) => word.replace(ESCAPE, "\\$&"));
  if (words.length === 0) {
    return text;
  }
  const pattern = new RegExp(`(${words.join("|")})`, "gi");
  return text.split(pattern).map((piece, i) =>
    i % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one fixed string
      <mark className="bg-transparent text-black dark:text-white" key={i}>
        {piece}
      </mark>
    ) : (
      piece
    )
  );
}

const MATCHES_PER_PAGE = 3;

interface Group {
  page: PalettePage;
  matches: Row[];
}

/** A page the palette list doesn't know, like a guide kept out of the sidebar. */
function pageFromRecord(url: string, record: SortedResult): PalettePage {
  const title =
    record.type === "page"
      ? record.content
      : record.breadcrumbs?.filter(Boolean).at(-1);
  return { url, title: title ?? url };
}

const LIST_ITEM = ", ";

/** The frontmatter keywords, indexed as one comma-separated line. */
function isKeywordList(text: string) {
  return text.split(LIST_ITEM).length >= 4 && !text.includes(". ");
}

/** A heading or line of a guide that matched, or null when it adds nothing. */
function matchRow(
  record: SortedResult,
  group: Group,
  query: string
): Row | null {
  // Component pages only index their description, keywords and demo markup.
  if (record.type === "page" || group.page.category) {
    return null;
  }
  const text = plain(record.content);
  if (
    !text ||
    text.startsWith("<") ||
    isKeywordList(text) ||
    text === group.page.description ||
    group.matches.length >= MATCHES_PER_PAGE
  ) {
    return null;
  }
  const heading = record.type === "heading";
  return {
    id: record.id,
    kind: "match",
    title: heading ? highlight(text, query) : undefined,
    detail: heading ? undefined : highlight(text, query),
    icon: heading ? Hash : undefined,
    url: record.url,
    page: group.page,
    verb: "Open",
  };
}

/**
 * Orama's records, folded into one row per page. Component pages show only
 * their row (their text is the description, keywords and demo markup);
 * guides also show the headings and lines that matched, indented under it.
 */
function remoteSections(
  records: SortedResult[],
  data: PaletteData | undefined,
  query: string,
  scope: PaletteCategory | null
): Section[] {
  const within = scope ? new Set(scope.pages) : null;
  const groups = new Map<string, Group>();

  for (const record of records) {
    const url = record.url.split("#")[0];
    if (within && !within.has(url)) {
      continue;
    }
    let group = groups.get(url);
    if (!group) {
      group = {
        page: data?.pages[url] ?? pageFromRecord(url, record),
        matches: [],
      };
      groups.set(url, group);
    }
    const match = matchRow(record, group, query);
    if (match) {
      group.matches.push(match);
    }
  }

  const components: Row[] = [];
  const docs: Row[] = [];
  for (const { page, matches } of groups.values()) {
    if (page.category) {
      components.push(pageRow(page, !scope));
    } else {
      docs.push(pageRow(page, false), ...matches);
    }
  }
  return [
    {
      id: "components",
      label: scope ? scope.title : "Components",
      rows: components,
    },
    { id: "docs", label: "Docs", rows: docs },
  ];
}

/* Dialog ---------------------------------------------------------------- */

const APPLE = /Mac|iPhone|iPad/;

/**
 * What the index finds for `search`, keeping the last results until the next
 * ones land. Fumadocs' own hook also loads a Markdown parser on the first
 * letter, to format results this dialog draws itself.
 */
function useIndexSearch(search: string) {
  const [records, setRecords] = useState<SortedResult[]>();
  useEffect(() => {
    if (!search) {
      setRecords(undefined);
      return;
    }
    let current = true;
    // The letter is drawn first; fast typing skips the searches in between.
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchIndex(search);
        if (current) {
          setRecords(results);
        }
      } catch {
        // Offline: the titles from the page list still match.
      }
    }, 20);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [search]);
  return records;
}

export default function StaticSearchDialog({
  open,
  onOpenChange,
}: SharedProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const data = usePalette();
  const [search, setSearch] = useState("");
  const records = useIndexSearch(search);
  const [scope, setScope] = useState<PaletteCategory | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [mod] = useState(() =>
    APPLE.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl"
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const steered = useRef(false);

  useEffect(() => {
    if (open) {
      setRecent(readRecent());
    }
  }, [open]);

  const close = () => {
    onOpenChange(false);
    setSearch("");
    setScope(null);
  };

  const enterScope = (category: PaletteCategory | null) => {
    setScope(category);
    setSearch("");
    inputRef.current?.focus();
  };

  const go = (url: string) => {
    const page = url.split("#")[0];
    // Recent lists components and guides, not categories.
    if (data?.pages[page]) {
      rememberPage(page);
    }
    router.push(url);
    close();
  };

  const copy = (text: string) => {
    announceCopy(text, navigator.clipboard.writeText(text));
    close();
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: copy and close only call setters
  const commands = useMemo<Row[]>(() => {
    const dark = resolvedTheme === "dark";
    const mcp = `${siteConfig.url}/mcp`;
    return [
      {
        id: "command:theme",
        kind: "command",
        title: dark ? "Switch to light theme" : "Switch to dark theme",
        icon: dark ? Sun : Moon,
        run: () => setTheme(dark ? "light" : "dark"),
        verb: "Switch",
      },
      {
        id: "command:mcp",
        kind: "command",
        title: "Copy MCP server URL",
        detail: mcp,
        icon: Terminal,
        run: () => copy(mcp),
        verb: "Copy",
      },
      {
        id: "command:github",
        kind: "command",
        title: "Star on GitHub",
        detail: "kokonut-labs/kokonutui",
        icon: GithubIcon,
        meta: <ArrowUpRight aria-hidden className="size-3.5" />,
        run: () => {
          trackLink(siteConfig.links.github);
          window.open(siteConfig.links.github, "_blank", "noopener");
          close();
        },
        verb: "Open",
      },
    ];
  }, [resolvedTheme, setTheme]);

  const term = search.trim().toLowerCase();

  const sections = useMemo<Section[]>(() => {
    if (!term) {
      if (scope) {
        return [
          {
            id: "scope",
            label: scope.title,
            rows: scope.pages
              .map((url) => data?.pages[url])
              .filter((page): page is PalettePage => Boolean(page))
              .map((page) => pageRow(page, false)),
          },
        ];
      }
      if (!data) {
        return [{ id: "commands", label: "Commands", rows: commands }];
      }
      return [
        {
          id: "recent",
          label: "Recent",
          rows: recent
            .map((url) => data.pages[url])
            .filter(Boolean)
            .slice(0, RECENT_SHOWN)
            .map((page) => pageRow(page, true, `recent:${page.url}`)),
        },
        {
          id: "categories",
          label: "Components",
          rows: data.categories.map(categoryRow),
        },
        {
          id: "guides",
          label: "Docs",
          rows: data.guides.map((url) => pageRow(data.pages[url], false)),
        },
        { id: "commands", label: "Commands", rows: commands },
      ];
    }

    // The index answers once it's in; until then, titles answer instantly.
    const found = records
      ? remoteSections(records, data, term, scope)
      : [
          {
            id: "components",
            label: scope ? scope.title : "Components",
            rows: data
              ? localPages(
                  data,
                  term,
                  scope?.pages ?? Object.keys(data.pages)
                ).map((page) => pageRow(page, !scope))
              : [],
          },
        ];
    if (scope) {
      return found;
    }
    const extra = [
      ...(data?.categories ?? [])
        .filter((category) => score(category.title, term) > 0)
        .map(categoryRow),
      ...commands.filter(
        (row) =>
          score(String(row.title), term) +
            score(
              typeof row.detail === "string" ? row.detail : undefined,
              term
            ) >
          0
      ),
    ];
    return [...found, { id: "commands", label: "Commands", rows: extra }];
  }, [term, scope, data, recent, records, commands]);

  const visible = sections.filter((section) => section.rows.length > 0);
  const rows = visible.flatMap((section) => section.rows);
  const current = rows[Math.min(active, rows.length - 1)];
  const signature = rows.map((row) => row.id).join("|");

  // A new list starts at its first row, like Raycast and Linear.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset when the rows change
  useEffect(() => {
    setActive(0);
    listRef.current?.scrollTo({ top: 0 });
  }, [signature]);

  useEffect(() => {
    if (!(steered.current && current)) {
      return;
    }
    steered.current = false;
    document
      .getElementById(optionId(current.id))
      ?.scrollIntoView({ block: "nearest" });
  }, [current]);

  const install = current?.page?.name
    ? installCommand(current.page.name)
    : null;

  const primary = (row: Row | undefined = current) => {
    if (!row) {
      return;
    }
    if (row.kind === "category" && row.category) {
      enterScope(row.category);
    } else if (row.run) {
      row.run();
    } else if (row.url) {
      go(row.url);
    }
  };

  const secondary = () => {
    if (install) {
      copy(install);
    } else if (current?.kind === "category" && current.url) {
      go(current.url);
    }
  };

  let secondaryLabel: string | null = null;
  if (install) {
    secondaryLabel = "Copy install";
  } else if (current?.kind === "category") {
    secondaryLabel = "Open page";
  }

  const steer = (index: number) => {
    steered.current = true;
    setActive(index);
  };

  const drill = (allowed: boolean) => {
    if (!allowed || current?.kind !== "category") {
      return false;
    }
    primary();
    return true;
  };

  const move = (step: number) => {
    steer(
      (Math.min(active, rows.length - 1) + step + rows.length) % rows.length
    );
    return true;
  };

  const jump = (index: number) => {
    if (search) {
      return false;
    }
    steer(index);
    return true;
  };

  // Each handler says whether it used the key.
  const keys = new Map<
    string,
    (event: KeyboardEvent<HTMLInputElement>) => boolean
  >([
    ["ArrowDown", () => move(1)],
    ["ArrowUp", () => move(-1)],
    ["Home", () => jump(0)],
    ["End", () => jump(rows.length - 1)],
    [
      "Enter",
      (event) => {
        if (event.metaKey || event.ctrlKey) {
          secondary();
        } else {
          primary();
        }
        return true;
      },
    ],
    // Tab, or Right at the end of the text, opens a category in place.
    ["Tab", () => drill(true)],
    [
      "ArrowRight",
      (event) => drill(event.currentTarget.selectionStart === search.length),
    ],
    [
      "Backspace",
      () => {
        if (!scope || search) {
          return false;
        }
        enterScope(null);
        return true;
      },
    ],
  ]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const handle = keys.get(event.key);
    if (
      !handle ||
      event.nativeEvent.isComposing ||
      (rows.length === 0 && event.key !== "Backspace")
    ) {
      return;
    }
    if (handle(event)) {
      event.preventDefault();
    }
  };

  return (
    <Dialog.Root
      onOpenChange={(next, details) => {
        // Escape inside a category steps back out before it closes.
        if (!next && scope && details.reason === "escape-key") {
          details.cancel();
          enterScope(null);
          return;
        }
        close();
      }}
      open={open}
    >
      <Dialog.Portal>
        {/* No open or close animation: Cmd K is pressed many times a day. */}
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/20 dark:bg-black/60" />
        <Dialog.Popup
          className={cn(
            "fixed top-3 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[min(680px,calc(100vw-1.5rem))] -translate-x-1/2 flex-col overflow-hidden rounded-xl bg-white text-black outline-none sm:top-[14vh]",
            "shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_6px_rgb(0_0_0/0.04),0_24px_64px_-16px_rgb(0_0_0/0.3)]",
            "dark:bg-neutral-900 dark:text-white dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_24px_64px_-12px_rgb(0_0_0/0.8)]"
          )}
          initialFocus={inputRef}
        >
          <Dialog.Title className="sr-only">Search Kokonut UI</Dialog.Title>

          <div className="flex h-[54px] shrink-0 items-center gap-2.5 border-black/[0.08] border-b px-4 dark:border-white/[0.08]">
            {scope ? (
              <button
                aria-label={`Leave ${scope.title}`}
                className="group/scope flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-black/[0.05] pr-1.5 pl-2 font-medium text-[13px] outline-none hover:bg-black/[0.08] focus-visible:ring-2 focus-visible:ring-black/20 dark:bg-white/[0.08] dark:focus-visible:ring-white/30 dark:hover:bg-white/[0.12]"
                onClick={() => enterScope(null)}
                type="button"
              >
                <span
                  className={cn(
                    MONO,
                    "text-[#15852A] text-[10.5px] dark:text-[#3BB44B]"
                  )}
                >
                  {scope.prefix}
                </span>
                {scope.title}
                <X
                  aria-hidden
                  className="size-3.5 text-black/40 group-hover/scope:text-black/70 dark:text-white/40 dark:group-hover/scope:text-white/70"
                />
              </button>
            ) : (
              <Search
                aria-hidden
                className="size-[18px] shrink-0 text-black/40 dark:text-white/40"
              />
            )}
            <input
              aria-activedescendant={current ? optionId(current.id) : undefined}
              aria-autocomplete="list"
              aria-controls="kk-search-list"
              aria-expanded
              aria-label="Search"
              autoComplete="off"
              autoCorrect="off"
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-black/40 sm:text-[15px] dark:placeholder:text-white/40"
              enterKeyHint="go"
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={
                scope
                  ? `Search ${scope.pages.length} ${scope.title} parts`
                  : "Search components and docs"
              }
              ref={inputRef}
              role="combobox"
              spellCheck={false}
              value={search}
            />
            <button
              className="hidden h-6 items-center rounded-md px-1.5 text-[12px] text-black/45 outline-none hover:bg-black/[0.05] hover:text-black/70 focus-visible:ring-2 focus-visible:ring-black/20 sm:flex dark:text-white/45 dark:focus-visible:ring-white/30 dark:hover:bg-white/[0.08] dark:hover:text-white/70"
              onClick={close}
              type="button"
            >
              <Key>Esc</Key>
            </button>
            <button
              className="-mr-1.5 h-8 rounded-md px-2 text-[14px] text-black/55 outline-none sm:hidden dark:text-white/55"
              onClick={close}
              type="button"
            >
              Cancel
            </button>
          </div>

          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 sm:h-[min(440px,58dvh)] sm:flex-none"
            id="kk-search-list"
            ref={listRef}
            role="listbox"
          >
            {visible.length === 0 && (
              <p className="flex h-full min-h-32 flex-col items-center justify-center gap-1 px-3 pb-6 text-center text-[13px] text-black/45 dark:text-white/45">
                <span>
                  No results for{" "}
                  <span className="text-black dark:text-white">
                    “{search.trim()}”
                  </span>
                  {scope && <> in {scope.title}</>}
                </span>
                <span className="text-[12px] text-black/35 dark:text-white/35">
                  Try a component name, a category or what it does
                </span>
              </p>
            )}
            {visible.map((section) => (
              // biome-ignore lint/a11y/useSemanticElements: an option group inside a listbox, not a form fieldset
              <div
                aria-labelledby={`kk-search-${section.id}`}
                className="not-first:mt-2"
                key={section.id}
                role="group"
              >
                <div
                  className="px-3 pt-1.5 pb-1 font-medium text-[12px] text-black/45 dark:text-white/45"
                  id={`kk-search-${section.id}`}
                >
                  {section.label}
                </div>
                {section.rows.map((row) => {
                  const index = rows.indexOf(row);
                  return (
                    <Option
                      active={row === current}
                      key={row.id}
                      onPick={() => primary(row)}
                      onPoint={() => setActive(index)}
                      row={row}
                    />
                  );
                })}
              </div>
            ))}
          </div>

          <div className="hidden h-11 shrink-0 items-center justify-between gap-4 border-black/[0.08] border-t pr-2 pl-4 text-[12px] text-black/45 sm:flex dark:border-white/[0.08] dark:text-white/45">
            <span className={cn(MONO, "min-w-0 truncate text-[11px]")}>
              {current?.url ?? ""}
            </span>
            {current && (
              <span className="flex shrink-0 items-center">
                {secondaryLabel && (
                  <>
                    <FooterAction keys={[mod, "↵"]} onClick={secondary}>
                      {secondaryLabel}
                    </FooterAction>
                    <span className="mx-1 h-4 w-px bg-black/[0.1] dark:bg-white/[0.12]" />
                  </>
                )}
                <FooterAction
                  className="text-black dark:text-white"
                  keys={["↵"]}
                  onClick={() => primary()}
                >
                  {current.verb}
                </FooterAction>
              </span>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const optionId = (id: string) => `kk-search-option-${id}`;

function Option({
  row,
  active,
  onPoint,
  onPick,
}: {
  row: Row;
  active: boolean;
  onPoint: () => void;
  onPick: () => void;
}) {
  const nested = row.kind === "match";
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the input owns the keyboard (aria-activedescendant)
    <div
      aria-selected={active}
      className={cn(
        "flex cursor-default select-none items-center gap-3 rounded-lg px-3",
        nested ? "h-9" : "h-12 sm:h-11",
        active && "bg-black/[0.05] dark:bg-white/[0.07]"
      )}
      id={optionId(row.id)}
      onClick={onPick}
      // Move, not enter: a list scrolled by the keyboard keeps its row.
      onPointerMove={active ? undefined : onPoint}
      role="option"
      tabIndex={-1}
    >
      <span
        aria-hidden
        className={cn(
          "flex w-10 shrink-0 items-center",
          nested && "justify-end pr-0.5"
        )}
      >
        <Lead active={active} row={row} />
      </span>
      <span className="flex min-w-0 flex-1 items-baseline gap-2.5">
        {row.title && (
          <span
            className={cn(
              "shrink-0 truncate",
              nested
                ? "max-w-full text-[13.5px] text-black/75 dark:text-white/75"
                : "max-w-[70%] text-[14px]"
            )}
          >
            {row.title}
          </span>
        )}
        {row.detail && (
          <span
            className={cn(
              "min-w-0 truncate text-black/45 dark:text-white/45",
              nested ? "text-[13px]" : "hidden text-[13px] sm:block"
            )}
          >
            {row.detail}
          </span>
        )}
      </span>
      {row.meta && (
        <span className="shrink-0 text-[12px] text-black/40 dark:text-white/40">
          {row.meta}
        </span>
      )}
    </div>
  );
}

/** The left column: a catalog code, an icon, or the corner of a nested match. */
function Lead({ row, active }: { row: Row; active: boolean }) {
  if (row.pro) {
    return <Tag tag="Pro" />;
  }
  if (row.code) {
    return (
      <span
        className={cn(
          MONO,
          "text-[11px]",
          active
            ? "text-[#15852A] dark:text-[#3BB44B]"
            : "text-black/45 dark:text-white/45"
        )}
      >
        {row.code}
      </span>
    );
  }
  const Icon = row.icon;
  if (Icon) {
    return (
      <Icon
        className={cn(
          row.kind === "match" ? "size-3.5" : "size-4",
          active
            ? "text-black/80 dark:text-white/80"
            : "text-black/45 dark:text-white/45"
        )}
      />
    );
  }
  return row.kind === "match" ? (
    <span className="h-3.5 w-2 rounded-bl-[3px] border-black/20 border-b border-l dark:border-white/25" />
  ) : null;
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] bg-black/[0.06] px-1 font-sans text-[11px] text-black/55 dark:bg-white/[0.1] dark:text-white/60">
      {children}
    </kbd>
  );
}

function FooterAction({
  children,
  keys,
  onClick,
  className,
}: {
  children: ReactNode;
  keys: string[];
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      className={cn(
        "flex h-7 items-center gap-2 rounded-md px-2 outline-none hover:bg-black/[0.05] focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/30 dark:hover:bg-white/[0.07]",
        className
      )}
      onClick={onClick}
      tabIndex={-1}
      type="button"
    >
      {children}
      <span className="flex gap-0.5">
        {keys.map((key) => (
          <Key key={key}>{key}</Key>
        ))}
      </span>
    </button>
  );
}
