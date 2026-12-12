"use client";

import { PlusIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, useState } from "react";
import {
  EASE_COLORS,
  FOCUS,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { OUR_PRODUCTS, PRO_RED } from "@/lib/our-products";
import { cn } from "@/lib/utils";

const DEFAULT_LINE = "What these earn keeps Kokonut UI free and open source.";
const SPONSOR_LINE = "Put your product here. Message me on X.";
const SPONSOR_URL = "https://x.com/dorianbaffier";

const NAME = cn(
  "flex items-center gap-2.5 rounded-sm font-medium text-[15px] text-black/75 tracking-[-0.01em] hover:text-black dark:text-white/75 dark:hover:text-white",
  EASE_COLORS,
  FOCUS
);

/**
 * A "powered by" line in the homepage hero, under its buttons: the maker's
 * other products by their own marks, then an open slot for a sponsor. One
 * caption under the row says why it's there, and turns into the pitch of
 * whichever product you point at, in place.
 */
export function KeptFreeBy({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  const [pointed, setPointed] = useState<string | null>(null);
  const lines = [
    { key: "default", text: DEFAULT_LINE },
    ...OUR_PRODUCTS.map((p) => ({ key: p.name, text: p.pitch })),
    { key: "sponsor", text: SPONSOR_LINE },
  ];
  const shown = pointed ?? "default";

  return (
    <section
      aria-label="Kept free by"
      className={cn("flex flex-col items-center text-center", className)}
      data-nosnippet
      style={style}
    >
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-9">
        <span className={cn("text-[15px]", SOFT)}>Kept free by</span>
        <ul className="flex flex-wrap items-center justify-center gap-x-9 gap-y-4">
          {OUR_PRODUCTS.map((product) => (
            <li key={product.name}>
              <Link
                className={NAME}
                href={product.url("kept-free-by")}
                onBlur={() => setPointed(null)}
                onFocus={() => setPointed(product.name)}
                onPointerEnter={() => setPointed(product.name)}
                onPointerLeave={() => setPointed(null)}
                rel="noopener"
                target="_blank"
              >
                <Image
                  alt=""
                  className="size-5"
                  height={20}
                  src={product.mark}
                  width={20}
                />
                {product.name}
                {product.code ? (
                  <span className={cn(MONO, "text-[11.5px]", PRO_RED)}>
                    {product.code}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
          <li>
            <Link
              className={cn(NAME, "text-black/45 dark:text-white/45")}
              href={SPONSOR_URL}
              onBlur={() => setPointed(null)}
              onFocus={() => setPointed("sponsor")}
              onPointerEnter={() => setPointed("sponsor")}
              onPointerLeave={() => setPointed(null)}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span
                aria-hidden
                className="flex size-5 items-center justify-center rounded-[5px] border border-current border-dashed"
              >
                <PlusIcon className="size-3" />
              </span>
              Your logo
            </Link>
          </li>
        </ul>
      </div>
      {/* Every line sits in the same cell, so a swap never moves the page. */}
      <p className="mt-5 grid text-[13.5px]">
        {lines.map((line) => (
          <span
            aria-hidden={line.key !== shown}
            className={cn(
              "col-start-1 row-start-1 transition-[opacity,translate] duration-150 ease-out",
              SOFT,
              line.key === shown
                ? "translate-y-0 opacity-100"
                : "pointer-events-none translate-y-0.5 opacity-0"
            )}
            key={line.key}
          >
            {line.text}
          </span>
        ))}
      </p>
    </section>
  );
}
