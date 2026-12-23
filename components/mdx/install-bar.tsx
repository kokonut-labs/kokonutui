"use client";

import { ArrowUpRightIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { announceCopy } from "@/components/copy-toast";
import { CopyIconSwap, useCopy } from "@/components/landing/home/client";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  GRID,
  INK,
  LEAF,
  LINE,
  META,
  MONO,
} from "@/components/landing/home/styles";
import { useInstallVia, usePackageManager } from "@/components/mdx/docs-prefs";
import {
  copyMarkdown,
  loadMarkdown,
  OpenIn,
  RAIL_CELL,
} from "@/components/mdx/open-in";
import { copyComponent } from "@/lib/action";
import { componentPrompt, PACKAGE_MANAGERS, runWith } from "@/lib/agents";
import { cn } from "@/lib/utils";

const COPIED_MS = 1600;

const TAB =
  "inline-flex h-8 items-center gap-1.5 px-3 text-[12px] text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white";

function installs(dependencies: string[]) {
  return dependencies.length
    ? `Installs ${dependencies.join(", ")}`
    : "No extra packages";
}

const FOOT_ACTION = cn(
  META,
  "inline-flex items-center gap-1 hover:text-black dark:hover:text-white",
  EASE_COLORS,
  FOCUS_INSET
);

/**
 * The install bar above every demo: a prompt for your agent first, or a
 * package manager, then click the line anywhere to copy it. The agents it can
 * open in, the MCP server and the raw source sit beside the picker; the
 * packages it brings and the page as Markdown close it.
 */
export function InstallBar({
  name,
  prePath,
  dependencies,
  showSource = true,
  source,
  docsUrl,
}: {
  name: string;
  prePath: string;
  /** npm packages the component brings, from the registry entry. */
  dependencies?: string[];
  showSource?: boolean;
  /** The component's source, read with the page so Copy code is instant. */
  source?: string;
  /** The component's docs page, for a demo shown somewhere else. */
  docsUrl?: string;
}) {
  const [manager, setManager] = usePackageManager();
  const [via, setVia] = useInstallVia();
  const { copied, copy } = useCopy();
  const pathname = usePathname();
  const markdownUrl = `${docsUrl ?? pathname}.md`;
  const agent = via === "agent";
  const command = agent
    ? componentPrompt(name)
    : runWith(manager, `shadcn@latest add ${prePath}/${name}`);
  const tab = (selected: boolean) =>
    cn(
      TAB,
      MONO,
      "border-r",
      LINE,
      selected && "bg-[#f4f4f4] text-black dark:bg-[#161616] dark:text-white",
      EASE_COLORS,
      FOCUS_INSET
    );

  return (
    // Kept out of search snippets: Google was showing the agent prompt as the
    // page summary instead of the description above it.
    <div
      className={cn("@container grid grid-cols-1 border-b", GRID, LINE)}
      data-nosnippet
    >
      <div
        className={cn(
          "flex @[36rem]:flex-row flex-col @[36rem]:items-stretch @[36rem]:justify-between",
          CELL
        )}
      >
        <fieldset className="m-0 flex min-w-0 border-0 p-0">
          <legend className="sr-only">Install with</legend>
          <button
            aria-pressed={agent}
            className={tab(agent)}
            onClick={() => setVia("agent")}
            type="button"
          >
            Agent
          </button>
          {PACKAGE_MANAGERS.map((m) => {
            const selected = !agent && m.id === manager;
            return (
              <button
                aria-pressed={selected}
                className={tab(selected)}
                key={m.id}
                onClick={() => {
                  setVia("cli");
                  setManager(m.id);
                }}
                type="button"
              >
                {m.id}
              </button>
            );
          })}
        </fieldset>
        <div
          className={cn(
            "flex items-stretch border-t @[36rem]:border-t-0",
            LINE
          )}
        >
          <OpenIn markdownUrl={markdownUrl} name={name} />
          {showSource ? <CopySource name={name} source={source} /> : null}
        </div>
      </div>
      <button
        aria-label={
          copied
            ? "Copied"
            : `Copy the install ${agent ? "prompt" : "command"}: ${command}`
        }
        className={cn(
          "group flex w-full min-w-0 items-start gap-2.5 px-3 py-3 text-left text-[13px] leading-[1.6] hover:bg-black/[0.02] dark:hover:bg-white/[0.03]",
          MONO,
          INK,
          CELL,
          EASE_COLORS,
          FOCUS_INSET
        )}
        onClick={() => copy(command)}
        type="button"
      >
        <span aria-hidden className={LEAF}>
          {agent ? "\u203A" : "$"}
        </span>
        <span className="wrap-anywhere min-w-0 flex-1">{command}</span>
        <CopyIconSwap
          className="mt-[3px] text-black/40 group-hover:text-black dark:text-white/40 dark:group-hover:text-white"
          copied={copied}
        />
      </button>
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2",
          CELL
        )}
      >
        <span className={cn(META, "min-w-0")}>
          {dependencies ? installs(dependencies) : null}
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <button
            className={FOOT_ACTION}
            onClick={() => copyMarkdown(markdownUrl)}
            onFocus={() => loadMarkdown(markdownUrl)}
            onPointerEnter={() => loadMarkdown(markdownUrl)}
            type="button"
          >
            Copy Markdown
          </button>
          <a
            className={FOOT_ACTION}
            href={markdownUrl}
            rel="noopener"
            target="_blank"
          >
            View Markdown
            <ArrowUpRightIcon aria-hidden className="size-3" />
          </a>
        </span>
      </div>
    </div>
  );
}

const sources = new Map<string, Promise<string>>();

/**
 * Reads a component's source on the server once per page view, for a page
 * that did not bring it along. Hovering or focusing Copy code starts it.
 */
function loadSource(name: string) {
  let source = sources.get(name);
  if (!source) {
    const formData = new FormData();
    formData.append("folder", name);
    source = copyComponent(
      { error: "", content: "", success: false },
      formData
    ).then((result) => {
      if (!result.success) {
        throw new Error(result.error);
      }
      return result.content;
    });
    // A failed read is tried again on the next click.
    source.catch(() => sources.delete(name));
    sources.set(name, source);
  }
  return source;
}

/**
 * Copies the component's source file. Docs pages pass it in, so the click
 * writes it straight away; otherwise it is read on the server.
 */
function CopySource({ name, source }: { name: string; source?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    },
    []
  );

  const settle = useCallback((next: "copied" | "failed") => {
    setState(next);
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
    }
    timer.current = window.setTimeout(() => setState("idle"), COPIED_MS);
  }, []);

  const copySource = () => {
    if (source !== undefined) {
      navigator.clipboard.writeText(source).then(
        () => {
          settle("copied");
          announceCopy(`${name}.tsx`);
        },
        () => settle("failed")
      );
      return;
    }

    const text = loadSource(name);
    // Safari only allows clipboard writes inside the click, so hand it a
    // pending item rather than waiting for the server first.
    const write =
      typeof ClipboardItem === "undefined"
        ? text.then((value) => navigator.clipboard.writeText(value))
        : navigator.clipboard.write([
            new ClipboardItem({
              "text/plain": text.then(
                (value) => new Blob([value], { type: "text/plain" })
              ),
            }),
          ]);

    // The toast says Copying if the server is slow to answer.
    announceCopy(`${name}.tsx`, write);
    write.then(
      () => settle("copied"),
      () => settle("failed")
    );
  };

  const warm = source === undefined ? () => loadSource(name) : undefined;

  let label = "Copy code";
  if (state === "copied") {
    label = "Copied";
  } else if (state === "failed") {
    label = "Copy failed";
  }

  return (
    <button
      className={cn(RAIL_CELL, "px-3")}
      onClick={copySource}
      onFocus={warm}
      onPointerDown={warm}
      onPointerEnter={warm}
      type="button"
    >
      <CopyIconSwap className="size-3" copied={state === "copied"} />
      <span aria-live="polite">{label}</span>
    </button>
  );
}
