"use client";

import { ArrowUpRightIcon } from "lucide-react";
import { type ReactNode, type SVGProps, useState } from "react";
import { CopyIconSwap, useCopy } from "@/components/landing/home/client";
import {
  ClaudeMark,
  CodexMark,
  CursorMark,
  GeminiMark,
  OpenAIMark,
  VSCodeMark,
  WindsurfMark,
} from "@/components/landing/home/logos";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  GRID,
  INK,
  LINE,
  META,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import {
  CopyFile,
  CopyRow,
  Picker,
  Plate,
  TAB_SELECTED,
} from "@/components/mdx/plate";
import {
  KOKONUT_MCP_CLIENTS,
  KOKONUT_MCP_URL,
  type KokonutMcpClient,
} from "@/lib/agents";
import { cn } from "@/lib/utils";

type Client = (typeof KOKONUT_MCP_CLIENTS)[number];

const MARKS: Record<
  KokonutMcpClient,
  { Mark: (props: SVGProps<SVGSVGElement>) => ReactNode; color: string }
> = {
  claude: { Mark: ClaudeMark, color: "text-[#D57156]" },
  "claude-code": { Mark: ClaudeMark, color: "text-[#D57156]" },
  cursor: { Mark: CursorMark, color: "text-black dark:text-white" },
  vscode: { Mark: VSCodeMark, color: "text-[#0078D4] dark:text-[#3EA2FF]" },
  chatgpt: { Mark: OpenAIMark, color: "text-black dark:text-white" },
  codex: { Mark: CodexMark, color: "text-black dark:text-white" },
  windsurf: { Mark: WindsurfMark, color: "text-[#0B100F] dark:text-white" },
  gemini: { Mark: GeminiMark, color: "text-[#3186FF]" },
};

function Mark({ id, className }: { id: KokonutMcpClient; className?: string }) {
  const { Mark: Glyph, color } = MARKS[id];
  return <Glyph className={cn("shrink-0", color, className)} />;
}

const HOVER = "hover:bg-black/[0.02] dark:hover:bg-white/[0.03]";
const ARROW =
  "text-black/40 group-hover:text-black dark:text-white/40 dark:group-hover:text-white";

/** The server URL, for any app not listed. The whole row copies. */
function UrlRow({ label = "Server URL" }: { label?: string }) {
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

/** A link out, the whole row clickable. */
function LinkRow({ href, label }: { href: string; label: string }) {
  const external = href.startsWith("http");
  return (
    <a
      className={cn(
        "group flex items-center justify-between gap-4 px-4 py-3 font-medium text-[14px]",
        CELL,
        INK,
        HOVER,
        EASE_COLORS,
        FOCUS_INSET
      )}
      href={href}
      rel={external ? "noreferrer" : undefined}
      target={external ? "_blank" : undefined}
    >
      {label}
      <ArrowUpRightIcon aria-hidden className={cn("size-3.5", ARROW)} />
    </a>
  );
}

/** The one thing to do in this app: a link, a command or a file. */
function Install({ client }: { client: Client }) {
  const { install } = client;
  if (install.kind === "link") {
    return <LinkRow href={install.href} label={install.label} />;
  }
  if (install.kind === "command") {
    return <CopyRow value={install.command} />;
  }
  return <CopyFile content={install.content} file={install.file} />;
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className={cn("px-4 py-3 text-[13.5px] leading-relaxed", SOFT, CELL)}>
      {children}
    </p>
  );
}

// A. Pick your app, get one action.

/** App tabs with their marks, four a row (two on phones). */
function AppTabs({
  value,
  onChange,
}: {
  value: KokonutMcpClient;
  onChange: (id: KokonutMcpClient) => void;
}) {
  return (
    <fieldset
      className={cn("m-0 grid grid-cols-2 border-0 p-0 sm:grid-cols-4", GRID)}
    >
      <legend className="sr-only">Your app</legend>
      {KOKONUT_MCP_CLIENTS.map((client) => {
        const selected = client.id === value;
        return (
          <button
            aria-pressed={selected}
            className={cn(
              "flex h-11 items-center gap-2.5 px-3.5 text-left text-[13.5px]",
              CELL,
              selected
                ? TAB_SELECTED
                : cn(
                    "text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white",
                    HOVER
                  ),
              EASE_COLORS,
              FOCUS_INSET
            )}
            key={client.id}
            onClick={() => onChange(client.id)}
            type="button"
          >
            <Mark className="size-4" id={client.id} />
            {client.label}
          </button>
        );
      })}
    </fieldset>
  );
}

function TabsProposal() {
  const [id, setId] = useState<KokonutMcpClient>("claude");
  const client =
    KOKONUT_MCP_CLIENTS.find((c) => c.id === id) ?? KOKONUT_MCP_CLIENTS[0];
  return (
    <Plate>
      <AppTabs onChange={setId} value={id} />
      <Install client={client} />
      <Note>{client.note}</Note>
      <UrlRow label="Other apps" />
    </Plate>
  );
}

// B. Every app on one list, one row each.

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

function ListProposal() {
  return (
    <Plate>
      {KOKONUT_MCP_CLIENTS.map((client) => (
        <ListRow client={client} key={client.id} />
      ))}
      <UrlRow label="Any other app" />
    </Plate>
  );
}

// C. Grouped by effort: a click, a command, or the URL.

const ONE_CLICK = KOKONUT_MCP_CLIENTS.filter(
  (c) => c.install.kind === "link" && c.id !== "chatgpt"
);
const ONE_COMMAND = KOKONUT_MCP_CLIENTS.filter(
  (c) => c.install.kind === "command"
);

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={cn("grid grid-cols-1", GRID)}>
      <p className={cn(META, "px-4 pt-3.5 pb-2", CELL)}>{title}</p>
      {children}
    </div>
  );
}

function EffortProposal() {
  const [command, setCommand] = useState<KokonutMcpClient>("claude-code");
  const picked = ONE_COMMAND.find((c) => c.id === command) ?? ONE_COMMAND[0];
  const chatgpt = KOKONUT_MCP_CLIENTS.find((c) => c.id === "chatgpt");
  const windsurf = KOKONUT_MCP_CLIENTS.find((c) => c.id === "windsurf");
  return (
    <Plate>
      <Group title="One click">
        <div className={cn("grid grid-cols-1 sm:grid-cols-3", GRID)}>
          {ONE_CLICK.map((client) =>
            client.install.kind === "link" ? (
              <a
                className={cn(
                  "group flex items-center justify-between gap-3 px-4 py-4",
                  CELL,
                  HOVER,
                  EASE_COLORS,
                  FOCUS_INSET
                )}
                href={client.install.href}
                key={client.id}
                rel={
                  client.install.href.startsWith("http")
                    ? "noreferrer"
                    : undefined
                }
                target={
                  client.install.href.startsWith("http") ? "_blank" : undefined
                }
              >
                <span
                  className={cn(
                    "flex items-center gap-2.5 font-medium text-[14px]",
                    INK
                  )}
                >
                  <Mark className="size-5" id={client.id} />
                  {client.label}
                </span>
                <ArrowUpRightIcon
                  aria-hidden
                  className={cn("size-3.5", ARROW)}
                />
              </a>
            ) : null
          )}
        </div>
      </Group>
      <Group title="One command">
        <Picker
          label="Your agent"
          onChange={setCommand}
          options={ONE_COMMAND.map((c) => ({
            id: c.id,
            label: (
              <>
                <Mark className="size-3.5" id={c.id} />
                <span className="font-sans text-[13px]">{c.label}</span>
              </>
            ),
          }))}
          value={picked.id}
        />
        {picked.install.kind === "command" ? (
          <CopyRow value={picked.install.command} />
        ) : null}
      </Group>
      <Group title="Paste the URL">
        <UrlRow />
        {chatgpt ? (
          <a
            className={cn(
              "group flex items-start justify-between gap-4 px-4 py-3",
              CELL,
              HOVER,
              EASE_COLORS,
              FOCUS_INSET
            )}
            href={
              chatgpt.install.kind === "link" ? chatgpt.install.href : undefined
            }
            rel="noreferrer"
            target="_blank"
          >
            <span className="flex items-start gap-2.5">
              <Mark className="mt-0.5 size-4" id="chatgpt" />
              <span className="flex flex-col gap-0.5">
                <span className={cn("text-[14px]", INK)}>ChatGPT</span>
                <span className={cn("text-[13.5px] leading-relaxed", SOFT)}>
                  {chatgpt.note}
                </span>
              </span>
            </span>
            <ArrowUpRightIcon
              aria-hidden
              className={cn("mt-1 size-3.5 shrink-0", ARROW)}
            />
          </a>
        ) : null}
        {windsurf?.install.kind === "file" ? (
          <CopyFile
            content={windsurf.install.content}
            file={
              <>
                <Mark className="size-3.5" id="windsurf" />
                <span className="font-sans text-[13px] text-black dark:text-white">
                  Windsurf
                </span>
                {windsurf.install.file}
              </>
            }
          />
        ) : null}
      </Group>
    </Plate>
  );
}

// Prototype only: the three layouts behind one switch, to compare on the
// page. The one picked stays and the switch goes.

const PROPOSALS = [
  { id: "a", label: "A · Tabs", View: TabsProposal },
  { id: "b", label: "B · List", View: ListProposal },
  { id: "c", label: "C · By effort", View: EffortProposal },
] as const;

type ProposalId = (typeof PROPOSALS)[number]["id"];

export function KokonutMcp() {
  const [proposal, setProposal] = useState<ProposalId>("a");
  const { View } = PROPOSALS.find((p) => p.id === proposal) ?? PROPOSALS[0];
  return (
    <>
      <div
        className={cn(
          "not-prose mt-6 -mb-3 flex w-fit items-stretch border border-dashed",
          LINE
        )}
      >
        <span className={cn(META, "flex items-center px-3")}>Proposal</span>
        <Picker
          label="Proposal"
          onChange={setProposal}
          options={PROPOSALS}
          value={proposal}
        />
      </div>
      <View />
    </>
  );
}
