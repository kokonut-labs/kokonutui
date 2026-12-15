"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, type ReactNode, useId, useState } from "react";
import {
  EASE_COLORS,
  FOCUS,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import {
  LineCaption,
  LineTile,
} from "@/components/landing/products/line-motion";
import { OpenSeatMark } from "@/components/landing/sponsor/open-seat-mark";
import { OUR_PRODUCTS, PRO_RED } from "@/lib/our-products";
import { cn } from "@/lib/utils";

export const DEFAULT_LINE =
  "What these earn keeps Kokonut UI free and open source.";
export const SPONSOR_LINE =
  "Your product and its description, beside every component.";

const NAME = cn(
  "relative flex items-center gap-2 rounded-md px-2.5 py-1.5 font-medium text-[13.5px] text-black/70 tracking-[-0.01em] hover:text-black dark:text-white/70 dark:hover:text-white",
  EASE_COLORS,
  FOCUS
);

/** One name in the line, with the shared tile behind it when pointed. */
function Entry({
  group,
  active,
  children,
}: {
  group: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <li className="relative">
      <LineTile active={active} className="rounded-md" group={group} />
      {children}
    </li>
  );
}

/**
 * A small "powered by" line: the maker's other products by their own marks,
 * then one open seat for a sponsor. It closes the homepage hero, centred, and
 * the end of every component page, aligned left with the page. Pointing at a
 * name glides a soft tile under it, and the one caption under the row, which
 * says why it's there, blurs over to that product's pitch in place.
 */
export function KeptFreeBy({
  placement,
  align = "center",
  className,
  style,
}: {
  /** Where it sits, for the links' utm_medium. */
  placement: string;
  align?: "center" | "start";
  className?: string;
  style?: CSSProperties;
}) {
  const start = align === "start";
  const group = useId();
  const [pointed, setPointed] = useState<string | null>(null);
  const lines = [
    { key: "default", text: DEFAULT_LINE },
    ...OUR_PRODUCTS.map((p) => ({ key: p.name, text: p.pitch })),
    { key: "sponsor", text: SPONSOR_LINE },
  ];
  const shown = lines.find((line) => line.key === pointed) ?? lines[0];
  /** Mouse only: a tap on a phone opens the link, it doesn't point. */
  const point = (key: string) => ({
    onBlur: () => setPointed(null),
    onFocus: () => setPointed(key),
    onPointerEnter: (event: { pointerType: string }) => {
      if (event.pointerType === "mouse") {
        setPointed(key);
      }
    },
  });

  return (
    <section
      aria-label="Kept free by"
      className={cn(
        "flex flex-col",
        start ? "items-start text-left" : "items-center text-center",
        className
      )}
      data-nosnippet
      style={style}
    >
      <div
        className={cn(
          "flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-7",
          start ? "items-start" : "items-center"
        )}
      >
        <span className={cn("text-[13px]", SOFT)}>Kept free by</span>
        {/* Leaving the whole list, not one name, clears it, so the tile
            glides across the gaps instead of dropping between names. */}
        <ul
          className={cn(
            "-mx-2.5 flex flex-wrap items-center gap-x-2 gap-y-1",
            start ? "justify-start" : "justify-center"
          )}
          onPointerLeave={() => setPointed(null)}
        >
          {OUR_PRODUCTS.map((product) => (
            <Entry
              active={pointed === product.name}
              group={group}
              key={product.name}
            >
              <Link
                className={NAME}
                href={product.url(placement)}
                rel="noopener"
                target="_blank"
                {...point(product.name)}
              >
                <Image
                  alt=""
                  className="size-4"
                  height={16}
                  src={product.mark}
                  width={16}
                />
                {product.name}
                {product.code ? (
                  <span
                    className={cn(
                      MONO,
                      "translate-y-px text-[10.5px]",
                      PRO_RED
                    )}
                  >
                    {product.code}
                  </span>
                ) : null}
              </Link>
            </Entry>
          ))}
          <Entry active={pointed === "sponsor"} group={group}>
            <Link
              className={cn(
                NAME,
                "group/seat text-black/45 dark:text-white/45"
              )}
              href="/sponsor"
              {...point("sponsor")}
            >
              <OpenSeatMark />1 seat open
            </Link>
          </Entry>
        </ul>
      </div>
      <LineCaption
        align={align}
        className="mt-2"
        lines={lines.map((line) => line.text)}
        text={shown.text}
      />
    </section>
  );
}
