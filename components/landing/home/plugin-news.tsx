"use client";

import type { ComponentType, SVGProps } from "react";
import { CHATGPT_PLUGIN_URL, CLAUDE_DIRECTORY_URL } from "@/lib/agents";
import { cn } from "@/lib/utils";
import { ClaudeMark, OpenAIMark } from "./logos";
import { EASE_COLORS, enter, FOCUS, INK, LEAF, SOFT } from "./styles";

export type PluginId = "chatgpt" | "claude";

interface Plugin {
  id: PluginId;
  name: string;
  /** Where it's listed, in that app's own words. */
  place: string;
  href: string;
  Mark: ComponentType<SVGProps<SVGSVGElement>>;
  tone: string;
}

const CHATGPT: Plugin = {
  id: "chatgpt",
  name: "ChatGPT",
  place: "ChatGPT plugins",
  href: CHATGPT_PLUGIN_URL,
  Mark: OpenAIMark,
  tone: "text-neutral-900 dark:text-white",
};

const CLAUDE: Plugin = {
  id: "claude",
  name: "Claude",
  place: "Claude Directory",
  href: CLAUDE_DIRECTORY_URL,
  Mark: ClaudeMark,
  tone: "text-[#D97757]",
};

/**
 * One sentence in the hero, between the agent marks and the buttons: Kokonut
 * UI is listed in ChatGPT's plugins and the Claude Directory. Pointing at a
 * name lights the same mark in the row above, so the line and the row read
 * as one thing.
 */
export function PluginNews({
  onLight,
}: {
  onLight: (id: PluginId | null) => void;
}) {
  return (
    <p
      className={cn(
        "home-enter mt-7 text-balance text-[14px] leading-[1.6] tracking-[-0.005em]",
        SOFT
      )}
      style={enter(2)}
    >
      <span className={cn("mr-2 font-medium", LEAF)}>New</span>
      Kokonut UI is now a plugin in{" "}
      <PluginLink onLight={onLight} plugin={CHATGPT} /> and{" "}
      <PluginLink onLight={onLight} plugin={CLAUDE} />
    </p>
  );
}

function PluginLink({
  plugin,
  onLight,
}: {
  plugin: Plugin;
  onLight: (id: PluginId | null) => void;
}) {
  const { Mark } = plugin;
  return (
    <a
      aria-label={`Kokonut UI in ${plugin.place}`}
      className={cn(
        "-mx-0.5 inline-flex items-baseline gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.08]",
        INK,
        EASE_COLORS,
        FOCUS
      )}
      href={plugin.href}
      onBlur={() => onLight(null)}
      onFocus={() => onLight(plugin.id)}
      onPointerEnter={() => onLight(plugin.id)}
      onPointerLeave={() => onLight(null)}
      rel="noopener"
      target="_blank"
    >
      <Mark className={cn("size-[13px] translate-y-[1.5px]", plugin.tone)} />
      {plugin.name}
    </a>
  );
}
