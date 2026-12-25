"use client";

import { ArrowUpRightIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { announceCopy } from "@/components/copy-toast";
import { CopyIconSwap } from "@/components/landing/home/client";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  GRID,
  LINE,
  META,
} from "@/components/landing/home/styles";
import { useInstallVia, usePackageManager } from "@/components/mdx/docs-prefs";
import {
  copyMarkdown,
  loadMarkdown,
  OpenIn,
  RAIL_CELL,
} from "@/components/mdx/open-in";
import { CopyRow, TAB, TAB_SELECTED } from "@/components/mdx/plate";
import { componentPrompt, PACKAGE_MANAGERS, runWith } from "@/lib/agents";
import { cn } from "@/lib/utils";

const COPIED_MS = 1600;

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
  dependencies,
  source,
  docsUrl,
}: {
  name: string;
  /** npm packages the component brings, from the registry entry. */
  dependencies?: string[];
  /** The component's source, read with the page so Copy code is instant. */
  source?: string;
  /** The component's docs page, for a demo shown somewhere else. */
  docsUrl?: string;
}) {
  const [manager, setManager] = usePackageManager();
  const [via, setVia] = useInstallVia();
  const pathname = usePathname();
  const markdownUrl = `${docsUrl ?? pathname}.md`;
  const agent = via === "agent";
  const command = agent
    ? componentPrompt(name)
    : runWith(manager, `shadcn@latest add @kokonutui/${name}`);
  const tab = (selected: boolean) =>
    cn(TAB, "border-r", LINE, selected && TAB_SELECTED);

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
          {source ? <CopySource name={name} source={source} /> : null}
        </div>
      </div>
      <CopyRow
        label={`the install ${agent ? "prompt" : "command"}: ${command}`}
        prefix={agent ? "\u203A" : "$"}
        value={command}
      />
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

/** Copies the component's source file, which came with the page. */
function CopySource({ name, source }: { name: string; source: string }) {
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
    navigator.clipboard.writeText(source).then(
      () => {
        settle("copied");
        announceCopy(`${name}.tsx`);
      },
      () => settle("failed")
    );
  };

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
      type="button"
    >
      <CopyIconSwap className="size-3" copied={state === "copied"} />
      <span aria-live="polite">{label}</span>
    </button>
  );
}
