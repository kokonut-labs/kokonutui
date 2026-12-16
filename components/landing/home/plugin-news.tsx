"use client";

import type { ComponentType, SVGProps } from "react";
import { CHATGPT_PLUGIN_URL, CLAUDE_DIRECTORY_URL } from "@/lib/agents";
import { cn } from "@/lib/utils";
import { ClaudeMark, OpenAIMark } from "./logos";
import { EASE_COLORS, enter, FOCUS, INK, LEAF, SOFT } from "./styles";

interface Plugin {
  name: string;
  /** Where it's listed, in that app's own words. */
  place: string;
  href: string;
  Mark: ComponentType<SVGProps<SVGSVGElement>>;
  tone: string;
}

const CHATGPT: Plugin = {
  name: "ChatGPT",
  place: "ChatGPT plugins",
  href: CHATGPT_PLUGIN_URL,
  Mark: OpenAIMark,
  tone: "text-neutral-900 dark:text-white",
};

const CLAUDE: Plugin = {
  name: "Claude",
  place: "Claude Directory",
  href: CLAUDE_DIRECTORY_URL,
  Mark: ClaudeMark,
  tone: "text-[#D97757]",
};

/**
 * One sentence in the hero, between the pitch and the buttons: Kokonut UI is
 * listed in ChatGPT's plugins and the Claude Directory.
 */
export function PluginNews() {
  return (
    <p
      className={cn(
        "home-enter mt-7 text-balance text-[14px] leading-[1.6] tracking-[-0.005em]",
        SOFT
      )}
      style={enter(2)}
    >
      <span className={cn("mr-2 font-medium", LEAF)}>New</span>
      Kokonut UI is now a plugin in <PluginLink plugin={CHATGPT} /> and{" "}
      <PluginLink plugin={CLAUDE} />
    </p>
  );
}

function PluginLink({ plugin }: { plugin: Plugin }) {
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
      rel="noopener"
      target="_blank"
    >
      <Mark className={cn("size-[13px] translate-y-[1.5px]", plugin.tone)} />
      {plugin.name}
    </a>
  );
}
