"use client";

import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import type { ReactNode, SVGProps } from "react";
import { CopyIconSwap, useCopy } from "@/components/landing/home/client";
import {
  AntigravityMark,
  ClaudeMark,
  CodexMark,
  GeminiMark,
  GrokMark,
  MistralMark,
  OpenAIMark,
  VSCodeMark,
  WindsurfMark,
} from "@/components/landing/home/logos";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  INK,
  META,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { Plate } from "@/components/mdx/plate";
import {
  KOKONUT_MCP_CLIENTS,
  KOKONUT_MCP_URL,
  type KokonutMcpClient,
} from "@/lib/agents";
import { cn } from "@/lib/utils";

type Client = (typeof KOKONUT_MCP_CLIENTS)[number];

export const MARKS: Record<
  KokonutMcpClient,
  { Mark: (props: SVGProps<SVGSVGElement>) => ReactNode; color: string }
> = {
  claude: { Mark: ClaudeMark, color: "text-[#D57156]" },
  "claude-code": { Mark: ClaudeMark, color: "text-[#D57156]" },
  cursor: { Mark: GrokMark, color: "text-black dark:text-white" },
  vscode: { Mark: VSCodeMark, color: "text-[#0078D4] dark:text-[#3EA2FF]" },
  chatgpt: { Mark: OpenAIMark, color: "text-black dark:text-white" },
  codex: { Mark: CodexMark, color: "text-black dark:text-white" },
  windsurf: { Mark: WindsurfMark, color: "text-[#0B100F] dark:text-white" },
  antigravity: { Mark: AntigravityMark, color: "text-black dark:text-white" },
  gemini: { Mark: GeminiMark, color: "text-[#3186FF]" },
  mistral: { Mark: MistralMark, color: "text-[#FA500F]" },
};

function Mark({ id, className }: { id: KokonutMcpClient; className?: string }) {
  const { Mark: Glyph, color } = MARKS[id];
  return <Glyph className={cn("shrink-0", color, className)} />;
}

const HOVER = "hover:bg-black/[0.02] dark:hover:bg-white/[0.03]";

/** The server URL, for any app not listed. The whole row copies. */
function UrlRow({ label }: { label: string }) {
  const { copied, copy } = useCopy();
  return (
    <button
      aria-label={copied ? "Copied" : `Copy the server URL ${KOKONUT_MCP_URL}`}
      className={cn(
        "group flex w-full items-center justify-between gap-4 px-4 py-3 text-left",
        CELL,
        HOVER,
        EASE_COLORS,
        FOCUS_INSET
      )}
      onClick={() => copy(KOKONUT_MCP_URL)}
      type="button"
    >
      <span className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
        <span className={META}>{label}</span>
        <span className={cn(MONO, "wrap-anywhere text-[13px]", INK)}>
          {KOKONUT_MCP_URL}
        </span>
      </span>
      <span
        className={cn(
          MONO,
          "flex shrink-0 items-center gap-1.5 text-[11.5px] text-black/55 group-hover:text-black dark:text-white/50 dark:group-hover:text-white",
          EASE_COLORS
        )}
      >
        <CopyIconSwap copied={copied} />
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}

/** What the row says it will do, on the right. */
const ROW_ACTION = {
  link: "Add",
  command: "Copy command",
  file: "Copy config",
} as const;

function ListRow({ client }: { client: Client }) {
  const { copied, copy } = useCopy();
  const { install } = client;
  const row = cn(
    "group grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left sm:grid-cols-[9.5rem_1fr_auto]",
    CELL,
    HOVER,
    EASE_COLORS,
    FOCUS_INSET
  );
  const name = (
    <span className={cn("flex items-center gap-2.5 text-[14px]", INK)}>
      <Mark className="size-4" id={client.id} />
      {client.label}
    </span>
  );
  const detail = (
    <span
      className={cn(
        "wrap-anywhere col-span-2 row-start-2 min-w-0 text-[12.5px] sm:col-span-1 sm:row-start-auto sm:truncate",
        install.kind === "link" ? cn("text-[13.5px]", SOFT) : cn(MONO, SOFT)
      )}
    >
      {install.kind === "link" && client.note}
      {install.kind === "command" && install.command}
      {install.kind === "file" && install.file}
    </span>
  );
  const action = (
    <span
      className={cn(
        MONO,
        "col-start-2 row-start-1 flex items-center gap-1.5 justify-self-end text-[11.5px] text-black/55 group-hover:text-black sm:col-start-3 dark:text-white/50 dark:group-hover:text-white",
        EASE_COLORS
      )}
    >
      {install.kind === "link" ? (
        <>
          {ROW_ACTION.link}
          <ArrowUpRightIcon aria-hidden className="size-3.5" />
        </>
      ) : (
        <>
          <CopyIconSwap copied={copied} />
          {copied ? "Copied" : ROW_ACTION[install.kind]}
        </>
      )}
    </span>
  );

  if (install.kind === "link") {
    const external = install.href.startsWith("http");
    return (
      <a
        aria-label={`${install.label}: ${client.note}`}
        className={row}
        href={install.href}
        rel={external ? "noreferrer" : undefined}
        target={external ? "_blank" : undefined}
      >
        {name}
        {detail}
        {action}
      </a>
    );
  }
  const value = install.kind === "command" ? install.command : install.content;
  return (
    <button
      aria-label={
        copied
          ? "Copied"
          : `Copy the ${client.label} ${ROW_ACTION[install.kind].toLowerCase().replace("copy ", "")}`
      }
      className={row}
      onClick={() => copy(value)}
      type="button"
    >
      {name}
      {detail}
      {action}
    </button>
  );
}

/**
 * Kokonut UI's MCP server, one row per app: a link where the app installs
 * from one, else the command or the config file to copy. The last row is the
 * bare URL, for any app not listed.
 */
export function KokonutMcp() {
  return (
    <Plate>
      {KOKONUT_MCP_CLIENTS.map((client) => (
        <ListRow client={client} key={client.id} />
      ))}
      <UrlRow label="Any other app" />
    </Plate>
  );
}

/** The apps shown on the link to the Agents page, one of each brand. */
const LINK_MARKS: KokonutMcpClient[] = [
  "claude",
  "chatgpt",
  "cursor",
  "vscode",
  "windsurf",
  "gemini",
];

/** A row on the Installation page that sends agent users to the Agents page. */
export function AgentsLink() {
  return (
    <Plate>
      <a
        className={cn(
          "group flex items-center justify-between gap-4 px-4 py-3.5",
          CELL,
          HOVER,
          EASE_COLORS,
          FOCUS_INSET
        )}
        href="/docs/agents"
      >
        <span className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
          <span aria-hidden className="flex items-center gap-2">
            {LINK_MARKS.map((id) => (
              <Mark className="size-4" id={id} key={id} />
            ))}
          </span>
          <span className="text-[14px] leading-snug">
            <span className={cn("font-medium", INK)}>
              Install with your agent
            </span>
            <span className={SOFT}>
              {" "}
              in Claude, ChatGPT, Grok Build and more
            </span>
          </span>
        </span>
        <ArrowRightIcon
          aria-hidden
          className="size-4 shrink-0 text-black/40 group-hover:text-black dark:text-white/40 dark:group-hover:text-white"
        />
      </a>
    </Plate>
  );
}
