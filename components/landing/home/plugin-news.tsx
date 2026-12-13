"use client";

import { ArrowUpRightIcon } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/utils";
import { ClaudeMark, OpenAIMark } from "./logos";
import {
  CELL,
  EASE_COLORS,
  enter,
  FOCUS,
  GRID,
  INK,
  LEAF,
  LINE,
  SOFT,
} from "./styles";

/**
 * Kokonut UI is listed in ChatGPT's plugins and the Claude Directory. Three
 * ways to say so on the homepage, each as small as it can be: a line in the
 * hero, the dock's first words, or a short section under the shelf.
 */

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

const PLUGINS: Plugin[] = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    place: "ChatGPT plugins",
    href: "https://chatgpt.com/plugins/plugin_asdk_app_6b1576763e508191a4a5c6b1f6af6879",
    Mark: OpenAIMark,
    tone: "text-neutral-900 dark:text-white",
  },
  {
    id: "claude",
    name: "Claude",
    place: "Claude Directory",
    href: "https://claude.ai/plugins/id/plugin_01LCnXTMXb4iAFR2ik4T6mVm",
    Mark: ClaudeMark,
    tone: "text-[#D97757]",
  },
];

const OUT = { rel: "noopener", target: "_blank" } as const;

/* A · Line ------------------------------------------------------------- */

/**
 * One sentence between the agent marks and the buttons. Pointing at a name
 * lights the same mark in the row above, so the line and the row read as
 * one thing.
 */
export function NewsLine({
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
      <PluginLink onLight={onLight} plugin={PLUGINS[0]} /> and{" "}
      <PluginLink onLight={onLight} plugin={PLUGINS[1]} />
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
      {...OUT}
    >
      <Mark className={cn("size-[13px] translate-y-[1.5px]", plugin.tone)} />
      {plugin.name}
    </a>
  );
}

/* B · Dock ------------------------------------------------------------- */

/**
 * What the dock says before you've pointed at a part: the news, and a way
 * into each app. It is shown as the hero lands, and morphs into the part's
 * name the first time you point at one.
 */
export function NewsDockBody() {
  return (
    <>
      <span className="flex items-baseline gap-2.5 whitespace-nowrap pr-2">
        <span className={cn("font-medium text-[14px]", LEAF)}>New</span>
        <span
          className={cn(
            "hidden font-medium text-[14px] tracking-[-0.01em] sm:inline",
            INK
          )}
        >
          Kokonut UI plugin
        </span>
      </span>
      {PLUGINS.map((plugin) => (
        <a
          aria-label={`Kokonut UI in ${plugin.place}`}
          className={cn(
            "group flex h-9 shrink-0 items-center gap-2 rounded-full bg-black/[0.04] pr-3 pl-3 text-[13px] text-black/75 hover:bg-black/[0.07] hover:text-black dark:bg-white/[0.06] dark:text-white/75 dark:hover:bg-white/[0.1] dark:hover:text-white",
            EASE_COLORS,
            FOCUS
          )}
          href={plugin.href}
          key={plugin.id}
          {...OUT}
        >
          <plugin.Mark className={cn("size-3.5", plugin.tone)} />
          {plugin.name}
          <Arrow className="size-3.5 text-black/40 dark:text-white/40" />
        </a>
      ))}
    </>
  );
}

/* C · Section ---------------------------------------------------------- */

/**
 * A short section between the shelf and the gallery: what's new, why it
 * matters, and the two apps as cells on the catalog's hairline grid.
 */
export function NewsSection() {
  return (
    <section
      aria-labelledby="plugins-title"
      className="mx-auto max-w-[720px] pt-28 md:pt-40"
    >
      <div className="flex flex-col items-center text-center">
        <p className={cn("font-medium text-[14px]", LEAF)}>New</p>
        <h2
          className={cn(
            "mt-3 text-balance font-semibold text-[clamp(28px,4.4vw,42px)] leading-[1.02] tracking-[-0.05em]",
            INK
          )}
          id="plugins-title"
        >
          Ask for components without leaving the chat.
        </h2>
        <p
          className={cn(
            "mt-4 max-w-[460px] text-pretty text-[16px] leading-[1.5]",
            SOFT
          )}
        >
          Kokonut UI is now a plugin in ChatGPT and in the Claude Directory. Add
          it once, then ask for the part you need.
        </p>
      </div>
      <ul className={cn("mt-10 grid border sm:grid-cols-2", GRID, LINE)}>
        {PLUGINS.map((plugin) => (
          <li className={CELL} key={plugin.id}>
            <a
              className={cn(
                "group flex h-full flex-col gap-12 p-6 hover:bg-neutral-50 dark:hover:bg-neutral-900",
                EASE_COLORS,
                FOCUS
              )}
              href={plugin.href}
              {...OUT}
            >
              <span className="flex items-start justify-between">
                <plugin.Mark className={cn("size-6", plugin.tone)} />
                <Arrow className="size-4 text-black/35 group-hover:text-black dark:text-white/40 dark:group-hover:text-white" />
              </span>
              <span className="flex items-end justify-between gap-4">
                <span className="flex flex-col gap-1 text-left">
                  <span
                    className={cn(
                      "font-medium text-[17px] tracking-[-0.02em]",
                      INK
                    )}
                  >
                    Add to {plugin.name}
                  </span>
                  <span className={cn("text-[14px]", SOFT)}>
                    In {plugin.place}
                  </span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-[13.5px] text-black/45 dark:text-white/45">
        Then try “Add a checkout from Kokonut UI”.
      </p>
    </section>
  );
}

/**
 * The way-out arrow. Pointed at, it steps 2px up and right, toward where the
 * link goes; nothing grows.
 */
function Arrow({ className }: { className?: string }) {
  return (
    <ArrowUpRightIcon
      aria-hidden
      className={cn(
        "motion-reduce:group-hover:translate-0 shrink-0 transition-[translate,color] duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-colors",
        className
      )}
    />
  );
}
