"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, type ReactNode, Suspense, useId, useState } from "react";
import {
  EASE_COLORS,
  FOCUS,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import {
  DEFAULT_LINE,
  SPONSOR_LINE,
} from "@/components/landing/products/kept-free-by";
import {
  LineCaption,
  LineTile,
} from "@/components/landing/products/line-motion";
import { OpenSeatMark } from "@/components/landing/sponsor/open-seat-mark";
import { OUR_PRODUCTS, PRO_RED } from "@/lib/our-products";
import { cn } from "@/lib/utils";

const PLACEMENT = "sidebar";

/** Everything the line names: the products, then the open seat. */
const ENTRIES = [
  ...OUR_PRODUCTS.map((product) => ({
    key: product.name,
    name: product.name,
    code: product.code,
    pitch: product.pitch,
    href: product.url(PLACEMENT),
    external: true,
    mark: (
      <Image
        alt=""
        className="size-4"
        height={16}
        src={product.mark}
        width={16}
      />
    ),
  })),
  {
    key: "sponsor",
    name: "1 seat open",
    code: undefined,
    pitch: SPONSOR_LINE,
    href: "/sponsor",
    external: false,
    mark: <OpenSeatMark />,
  },
];

type Entry = (typeof ENTRIES)[number];

function linkProps(entry: Entry) {
  return entry.external
    ? { href: entry.href, rel: "noopener", target: "_blank" }
    : { href: entry.href };
}

function Code({ code }: { code?: string }) {
  return code ? (
    <span className={cn(MONO, "translate-y-px text-[10px]", PRO_RED)}>
      {code}
    </span>
  ) : null;
}

/** Which entry the mouse or keyboard is on; a tap on a phone only opens. */
function usePointed() {
  const [pointed, setPointed] = useState<string | null>(null);
  const point = (key: string) => ({
    onBlur: () => setPointed(null),
    onFocus: () => setPointed(key),
    onPointerEnter: (event: { pointerType: string }) => {
      if (event.pointerType === "mouse") {
        setPointed(key);
      }
    },
  });
  return { pointed, point, clear: () => setPointed(null) };
}

const ROW = cn(
  "relative flex items-center gap-2 rounded-md px-2 py-1 font-medium text-[13px] text-black/70 tracking-[-0.01em] hover:text-black dark:text-white/70 dark:hover:text-white",
  EASE_COLORS,
  FOCUS
);

/**
 * A: the line stood on its end. The label, one short row per name with the
 * gliding tile, and the caption under them swapping to the pointed pitch.
 */
function Stack() {
  const group = useId();
  const { pointed, point, clear } = usePointed();
  const lines = [DEFAULT_LINE, ...ENTRIES.map((entry) => entry.pitch)];
  const shown = ENTRIES.find((entry) => entry.key === pointed);
  return (
    <>
      <span className={cn("text-[12px]", SOFT)}>Kept free by</span>
      <ul className="-mx-2 mt-1 flex flex-col" onPointerLeave={clear}>
        {ENTRIES.map((entry) => (
          <li className="relative" key={entry.key}>
            <LineTile
              active={pointed === entry.key}
              className="rounded-md"
              group={group}
            />
            <Link
              className={cn(
                ROW,
                entry.key === "sponsor" &&
                  "group/seat text-black/45 dark:text-white/45"
              )}
              {...linkProps(entry)}
              {...point(entry.key)}
            >
              {entry.mark}
              {entry.name}
              <Code code={entry.code} />
            </Link>
          </li>
        ))}
      </ul>
      <LineCaption
        align="start"
        className="mt-1.5 text-[12px] leading-snug"
        lines={lines}
        text={shown?.pitch ?? DEFAULT_LINE}
      />
    </>
  );
}

/**
 * B: marks only. "Kept free by" and three 16px marks on one line, the size of
 * the icon bar above; the caption under them names the pointed one and its
 * pitch, so the names are one hover away and the block stays two lines tall.
 */
function Marks() {
  const group = useId();
  const { pointed, point, clear } = usePointed();
  const caption = (entry: Entry) =>
    entry.key === "sponsor"
      ? `1 seat open. ${SPONSOR_LINE}`
      : `${entry.name}${entry.code ? ` ${entry.code}` : ""}. ${entry.pitch}`;
  const resting = "Kokonut UI Pro, Postrippl and one open seat.";
  const lines = [resting, ...ENTRIES.map(caption)];
  const shown = ENTRIES.find((entry) => entry.key === pointed);
  return (
    <>
      <div className="flex items-center justify-between">
        <span className={cn("text-[12px]", SOFT)}>Kept free by</span>
        <ul className="-mr-1 flex items-center" onPointerLeave={clear}>
          {ENTRIES.map((entry) => (
            <li className="relative" key={entry.key}>
              <LineTile
                active={pointed === entry.key}
                className="rounded-md"
                group={group}
              />
              <Link
                aria-label={entry.name}
                className={cn(
                  "relative flex size-7 items-center justify-center rounded-md",
                  entry.key === "sponsor" && "group/seat",
                  FOCUS
                )}
                {...linkProps(entry)}
                {...point(entry.key)}
              >
                {entry.mark}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <LineCaption
        align="start"
        className="mt-1 text-[12px] leading-snug"
        lines={lines}
        text={shown ? caption(shown) : resting}
      />
    </>
  );
}

/**
 * C: one sentence. The names sit in running text with their marks, so the
 * line wraps like prose in the narrow column; pointing glides the tile from
 * name to name. No caption: the sentence already says it all.
 */
function Sentence() {
  const group = useId();
  const { pointed, point, clear } = usePointed();
  const [pro, postrippl, seat] = ENTRIES;
  const name = (entry: Entry) => (
    <span className="relative inline-block">
      <LineTile
        active={pointed === entry.key}
        className="-inset-x-1 rounded"
        group={group}
      />
      <Link
        className={cn(
          "relative inline-flex items-baseline gap-1 rounded font-medium text-black/75 hover:text-black dark:text-white/75 dark:hover:text-white",
          entry.key === "sponsor" &&
            "group/seat text-black/50 dark:text-white/50",
          EASE_COLORS,
          FOCUS
        )}
        title={entry.pitch}
        {...linkProps(entry)}
        {...point(entry.key)}
      >
        <span className="self-center">{entry.mark}</span>
        {entry.name}
        <Code code={entry.code} />
      </Link>
    </span>
  );
  return (
    <p
      className={cn("text-[12.5px] leading-[1.9]", SOFT)}
      onPointerLeave={clear}
    >
      {[
        "Kept free by ",
        name(pro),
        " and ",
        name(postrippl),
        ", with ",
        name(seat),
        ".",
      ].map((part, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed sentence
        <Fragment key={index}>{part}</Fragment>
      ))}
    </p>
  );
}

const VARIANTS: Record<string, () => ReactNode> = {
  a: Stack,
  b: Marks,
  c: Sentence,
};

function Picked() {
  const kept = useSearchParams().get("kept") ?? "a";
  const Variant = VARIANTS[kept] ?? Stack;
  return <Variant />;
}

/**
 * "Kept free by" at the foot of the docs sidebar, under the icon bar.
 * Prototype: `?kept=a|b|c` picks the variant.
 */
export function SidebarKeptFreeBy() {
  return (
    <section
      aria-label="Kept free by"
      className="mt-3 flex flex-col px-1"
      data-nosnippet
    >
      <Suspense fallback={<Stack />}>
        <Picked />
      </Suspense>
    </section>
  );
}
