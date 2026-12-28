"use client";

import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import {
  type CSSProperties,
  createContext,
  type ReactNode,
  use,
  useMemo,
} from "react";
import { LazyDemo } from "@/components/mdx/lazy-demo";
import { cn } from "@/lib/utils";
import { InlineLink, PushActions } from "../home/actions";
import type { CategoryLink, GalleryPart } from "../home/gallery-parts";
import { Fit, PressOnce, useNearViewport } from "../home/live";
import { EASE_COLORS, FOCUS, INK, SOFT } from "../home/styles";

interface Catalog {
  byName: Map<string, GalleryPart>;
  categories: CategoryLink[];
}

const CatalogContext = createContext<Catalog>({
  byName: new Map(),
  categories: [],
});

/** The catalog's titles and links, for every part a proposal shows. */
export function PartsProvider({
  parts,
  categories,
  children,
}: {
  parts: GalleryPart[];
  categories: CategoryLink[];
  children: ReactNode;
}) {
  const catalog = useMemo(
    () => ({ byName: new Map(parts.map((p) => [p.name, p])), categories }),
    [parts, categories]
  );
  return <CatalogContext value={catalog}>{children}</CatalogContext>;
}

/** Parts whose docs demo shows more than the bare component does. */
const DEMOS = new Set([
  "airplane-banner",
  "breadcrumb",
  "curved-text",
  "date-picker",
  "number-ticker",
  "stepper",
]);

/** Parts that rest empty until a button is pressed. */
const PRESS: Record<string, string> = {
  "ai-image-generator": "Generate",
  "receipt-printer": "Print receipt",
};

export interface Shown {
  name: string;
  /** Props that tune the demo for the page. */
  props?: Record<string, unknown>;
  /** Height (px) the part takes, held before it loads. */
  room: number;
}

/**
 * A part, running. It loads once it's within a screen of the viewport and
 * holds its room until then, so nothing under it moves. With `fit` the room
 * is exact and a part too big for it scales down.
 */
export function Live({
  name,
  room,
  props,
  fit = false,
  align = "center",
  className,
}: Shown & {
  fit?: boolean;
  align?: "center" | "start" | "end";
  className?: string;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  const demo = (
    <LazyDemo
      demo={DEMOS.has(name) ? `mdx/demos/${name}-demo` : `kokonutui/${name}`}
      {...props}
    />
  );
  const press = PRESS[name];
  const part = press ? <PressOnce label={press}>{demo}</PressOnce> : demo;
  return (
    <div
      className={cn(
        "relative flex w-full justify-center",
        align === "center" && "items-center",
        align === "end" && "items-end",
        className
      )}
      data-part={name}
      ref={ref}
      style={fit ? { height: room } : { minHeight: room }}
    >
      {near && fit ? (
        <Fit className="-inset-x-5 -top-5 -bottom-12 px-5 pt-5 pb-12">
          {part}
        </Fit>
      ) : null}
      {near && !fit ? part : null}
    </div>
  );
}

/** A part's name, linked to its page. `children` sits on the right. */
export function Name({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children?: ReactNode;
}) {
  const part = use(CatalogContext).byName.get(name);
  if (!part) {
    return null;
  }
  return (
    <figcaption
      className={cn(
        "flex items-baseline justify-between gap-3 text-[14px]",
        className
      )}
    >
      <Link
        className={cn(
          "font-medium tracking-[-0.01em] opacity-70 hover:opacity-100",
          "transition-opacity duration-150 ease-out",
          FOCUS
        )}
        href={part.url}
      >
        {part.title}
      </Link>
      {children}
    </figcaption>
  );
}

/** A part with its name under it. */
export function Exhibit({
  className,
  style,
  fit,
  align,
  aside,
  ...shown
}: Shown & {
  className?: string;
  style?: CSSProperties;
  fit?: boolean;
  align?: "center" | "start" | "end";
  aside?: ReactNode;
}) {
  return (
    <figure className={cn("min-w-0", INK, className)} style={style}>
      <Live {...shown} align={align} fit={fit} />
      <Name className="mt-5" name={shown.name}>
        {aside}
      </Name>
    </figure>
  );
}

/** The two lines under the headline, the same on every proposal. */
export function Pitch({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "max-w-[560px] text-pretty text-[17px] leading-[1.5] tracking-[-0.01em] sm:text-[19px]",
        className
      )}
    >
      <span className={INK}>
        Open-source React components, from buttons to AI chat.
      </span>{" "}
      <span className={SOFT}>
        Add one with the <InlineLink href="/docs">CLI</InlineLink>,{" "}
        <InlineLink href="/docs/agents#kokonut-ui-mcp-server">MCP</InlineLink>{" "}
        or{" "}
        <InlineLink href="/docs/agents#ask-your-agent">
          ask your agent
        </InlineLink>
        .
      </span>
    </p>
  );
}

/** The headline's size and weight, shared so only the words change. */
export const TITLE = cn(
  "text-balance font-semibold text-[clamp(40px,8vw,72px)] leading-[0.96] tracking-[-0.055em]",
  INK
);

export const PAGE = "mx-auto w-full max-w-[1320px] px-5 sm:px-8";

/** The last thing before Pro: a line, every category, and the two buttons. */
export function More({
  title = "There's more in every category.",
  className,
}: {
  title?: string;
  className?: string;
}) {
  const { categories } = use(CatalogContext);
  return (
    <section
      aria-label="Categories"
      className={cn("flex flex-col items-center text-center", className)}
    >
      <h2
        className={cn(
          "text-balance font-semibold text-[clamp(32px,5vw,52px)] leading-[1] tracking-[-0.05em]",
          INK
        )}
      >
        {title}
      </h2>
      <nav
        aria-label="Categories"
        className="mt-8 flex max-w-[880px] flex-wrap justify-center gap-2"
      >
        {categories.map((category) => (
          <Link
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[14px] text-black/70 ring-1 ring-black/[0.1] hover:text-black hover:ring-black/30 dark:text-white/70 dark:ring-white/[0.14] dark:hover:text-white dark:hover:ring-white/35",
              "transition-[color,box-shadow] duration-150 ease-out",
              FOCUS
            )}
            href={category.url}
            key={category.url}
          >
            {category.title}
          </Link>
        ))}
      </nav>
      <div className="mt-10">
        <PushActions />
      </div>
    </section>
  );
}

/** A plain link with an arrow, for the end of a section. */
export function ArrowLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      className={cn(
        "inline-flex items-center gap-1 font-medium text-[15px]",
        INK,
        "hover:text-black/60 dark:hover:text-white/60",
        EASE_COLORS,
        FOCUS
      )}
      href={href}
    >
      {children}
      <ArrowUpRightIcon aria-hidden className="size-4" />
    </Link>
  );
}
