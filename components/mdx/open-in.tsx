"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { announceCopy } from "@/components/copy-toast";
import {
  ClaudeMark,
  GrokMark,
  OpenAIMark,
} from "@/components/landing/home/logos";
import {
  EASE_COLORS,
  FOCUS_INSET,
  LINE,
  MONO,
} from "@/components/landing/home/styles";
import { V0 } from "@/components/ui/svgs/v0";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

const markdown = new Map<string, Promise<string>>();

/** Fetches a page's Markdown once; a failed fetch is retried next time. */
export function loadMarkdown(url: string) {
  let text = markdown.get(url);
  if (!text) {
    text = fetch(url).then((res) => {
      if (!res.ok) {
        throw new Error(`Markdown fetch failed: ${res.status}`);
      }
      return res.text();
    });
    text.catch(() => markdown.delete(url));
    markdown.set(url, text);
  }
  return text;
}

export function copyMarkdown(url: string) {
  const text = loadMarkdown(url);
  // Safari only allows clipboard writes inside the click, so hand it a
  // pending item rather than waiting for the fetch first.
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
  announceCopy(url.split("/").at(-1), write);
  // A failed copy leaves the page as it was.
  write.catch(() => undefined);
}

interface Destination {
  label: string;
  tip: string;
  mark: ComponentType<SVGProps<SVGSVGElement>>;
  color: string;
  href: string;
}

/** Where a component can be opened, each with the page's Markdown to read. */
function destinations(name: string, markdownUrl: string): Destination[] {
  const registry = `${siteConfig.url}/r/${name}.json`;
  const prompt = `Read ${siteConfig.url}${markdownUrl}, the Kokonut UI docs for ${name}. Then help me add it to my project with npx shadcn@latest add ${registry} and use it.`;
  const ink =
    "text-black/70 group-hover:text-black dark:text-white/75 dark:group-hover:text-white";
  return [
    {
      label: "Claude",
      tip: "Open in Claude",
      mark: ClaudeMark,
      color: "text-[#D57156]",
      href: `https://claude.ai/new?${new URLSearchParams({ q: prompt })}`,
    },
    {
      label: "ChatGPT",
      tip: "Open in ChatGPT",
      mark: OpenAIMark,
      color: ink,
      href: `https://chatgpt.com/?${new URLSearchParams({ prompt, hints: "search" })}`,
    },
    // Grok Build is a desktop app and CLI with no prompt link yet, so its
    // button opens Grok on the web with the same prompt.
    {
      label: "Grok Build",
      tip: "Open in Grok",
      mark: GrokMark,
      color: ink,
      href: `https://grok.com/?${new URLSearchParams({ q: prompt })}`,
    },
    // v0 reads the registry entry itself, so it gets the JSON, not a prompt.
    {
      label: "v0",
      tip: "Open in v0",
      mark: V0,
      color: ink,
      href: `https://v0.dev/chat/api/open?${new URLSearchParams({ url: registry })}`,
    },
  ];
}

/**
 * One cell of the row. Below the bar's breakpoint the row sits on its own
 * line, so cells are ruled on the right like the tabs; beside the tabs they
 * are ruled on the left.
 */
export const RAIL_CELL = cn(
  "group inline-flex h-8 shrink-0 items-center justify-center gap-1.5 border-r @[36rem]:border-r-0 @[36rem]:border-l text-[12px] text-black/55 hover:bg-black/[0.03] hover:text-black dark:text-white/55 dark:hover:bg-white/[0.05] dark:hover:text-white",
  MONO,
  LINE,
  EASE_COLORS,
  FOCUS_INSET
);

function Tip({ children, tip }: { children: ReactNode; tip: string }) {
  return (
    <Tooltip.Root>
      {children}
      <Tooltip.Portal>
        <Tooltip.Positioner className="z-50" side="top" sideOffset={6}>
          <Tooltip.Popup
            className={cn(
              "whitespace-nowrap bg-black px-2 py-1 text-[11.5px] text-white dark:bg-white dark:text-black",
              MONO,
              // Moving along the row swaps tips at once; only the first fades.
              "transition-[opacity,translate] duration-150 ease-out data-starting-style:translate-y-0.5 data-ending-style:opacity-0 data-starting-style:opacity-0 data-instant:transition-none"
            )}
          >
            {tip}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/**
 * The agent row beside the install tabs: open the component in Claude,
 * ChatGPT, Grok or v0 with a prompt that points at the page's Markdown, or
 * go connect the Kokonut UI MCP server.
 */
export function OpenIn({
  name,
  markdownUrl,
}: {
  name: string;
  /** Site path of the page's Markdown, such as /docs/buttons/x.md. */
  markdownUrl: string;
}) {
  return (
    <Tooltip.Provider closeDelay={0} delay={250}>
      {destinations(name, markdownUrl).map(
        ({ label, tip, mark: Mark, color, href }) => (
          <Tip key={label} tip={tip}>
            <Tooltip.Trigger
              aria-label={tip}
              className={cn(RAIL_CELL, "w-9")}
              render={
                // biome-ignore lint/a11y/useAnchorContent: the trigger fills it with the mark.
                <a href={href} rel="noopener" target="_blank" />
              }
            >
              <Mark
                aria-hidden
                className={cn("size-3.5", color, EASE_COLORS)}
              />
            </Tooltip.Trigger>
          </Tip>
        )
      )}
      <Tip tip="Connect the Kokonut UI MCP server">
        <Tooltip.Trigger
          className={cn(RAIL_CELL, "px-3")}
          render={<Link href="/docs/agents#kokonut-ui-mcp-server" />}
        >
          MCP
        </Tooltip.Trigger>
      </Tip>
    </Tooltip.Provider>
  );
}
