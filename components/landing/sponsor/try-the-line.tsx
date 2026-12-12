"use client";

import { ArrowUpRight, PlusIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  CELL,
  EASE_COLORS,
  FOCUS,
  INK,
  LINE,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { BOOK_URL, PRICE } from "@/components/landing/sponsor/data";
import { OUR_PRODUCTS, PRO_RED } from "@/lib/our-products";
import { cn } from "@/lib/utils";

const DEFAULT_LINE = "What these earn keeps Kokonut UI free and open source.";
/** What the slot types out on arrival, before anyone edits it. */
const INTRO_NAME = "Your product";
const INTRO_PITCH = "Your one-line pitch, shown when someone points here.";
/** Per character, and the wait before the first one. */
const TYPE_MS = 55;
const TYPE_DELAY_MS = 650;

const FIELD = cn(
  "h-11 w-full min-w-0 bg-transparent px-4 text-[14px] outline-none placeholder:text-black/35 focus-visible:bg-black/[0.03] dark:focus-visible:bg-white/[0.04] dark:placeholder:text-white/35",
  INK,
  EASE_COLORS
);

/**
 * Prototype B's stage: the sponsor line at twice its size, with the open
 * slot filled by whatever the visitor types. On arrival it types "Your
 * product" into the slot with a red caret, so the first thing anyone sees is
 * a product that isn't there yet, in red, beside the two that are. Pointing
 * at a name shows its pitch under the line, the same as the real one.
 */
export function TryTheLine() {
  const [name, setName] = useState("");
  const [pitch, setPitch] = useState("");
  const [typing, setTyping] = useState(true);
  const [pointed, setPointed] = useState<string | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyping(false);
      return;
    }
    let index = 0;
    let timer = window.setTimeout(function step() {
      index += 1;
      setName(INTRO_NAME.slice(0, index));
      if (index < INTRO_NAME.length) {
        timer = window.setTimeout(step, TYPE_MS);
        return;
      }
      setPitch(INTRO_PITCH);
      setPointed("yours");
      // Let the pitch read for a moment, then hand the line back with the
      // fields empty, so their placeholders invite the visitor's own.
      timer = window.setTimeout(() => {
        setTyping(false);
        setName("");
        setPitch("");
        setPointed(null);
      }, 1600);
    }, TYPE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const shownName = name || (typing ? "" : "Your product");
  const caption =
    pointed === "yours"
      ? pitch || INTRO_PITCH
      : (OUR_PRODUCTS.find((p) => p.name === pointed)?.pitch ?? DEFAULT_LINE);

  return (
    <div className={cn("border", LINE)}>
      <div
        className={cn(
          "flex min-h-[280px] flex-col items-center justify-center px-5 py-16",
          CELL
        )}
      >
        <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          <span className={cn("text-[17px]", SOFT)}>Kept free by</span>
          {OUR_PRODUCTS.map((product) => (
            <span
              className={cn(
                "flex items-center gap-2.5 font-medium text-[19px] tracking-[-0.02em]",
                INK
              )}
              key={product.name}
              onPointerEnter={() => setPointed(product.name)}
              onPointerLeave={() => setPointed(null)}
            >
              <Image
                alt=""
                className="size-6"
                height={24}
                src={product.mark}
                width={24}
              />
              {product.name}
              {product.code ? (
                <span className={cn(MONO, "text-[12px]", PRO_RED)}>
                  {product.code}
                </span>
              ) : null}
            </span>
          ))}
          <span
            className="flex items-center gap-2.5 font-medium text-[#FF2D55] text-[19px] tracking-[-0.02em]"
            onPointerEnter={() => setPointed("yours")}
            onPointerLeave={() => setPointed(null)}
          >
            {shownName ? (
              <span
                aria-hidden
                className="flex size-6 items-center justify-center bg-[#FF2D55] font-semibold text-[13px] text-white"
              >
                {shownName.trim().charAt(0).toUpperCase()}
              </span>
            ) : (
              <span
                aria-hidden
                className="flex size-6 items-center justify-center border border-[#FF2D55] border-dashed"
              >
                <PlusIcon className="size-3" />
              </span>
            )}
            <span>
              {shownName}
              {typing ? (
                <span
                  aria-hidden
                  className="sponsor-caret ml-px inline-block h-[1.05em] w-[2px] translate-y-[0.15em] bg-[#FF2D55]"
                />
              ) : null}
            </span>
          </span>
        </div>
        <p
          aria-live="polite"
          className={cn("mt-5 min-h-[1.5em] text-center text-[14.5px]", SOFT)}
        >
          {caption}
        </p>
      </div>
      <form
        className={cn(
          "grid grid-cols-1 border-t md:grid-cols-[1fr_1.6fr_auto]",
          LINE
        )}
        onSubmit={(event) => event.preventDefault()}
      >
        <label className={cn("border-b md:border-r md:border-b-0", LINE)}>
          <span className="sr-only">Product name</span>
          <input
            className={FIELD}
            maxLength={28}
            onChange={(event) => {
              setTyping(false);
              setName(event.target.value);
            }}
            onFocus={() => setPointed("yours")}
            placeholder="Your product name"
            value={typing ? "" : name}
          />
        </label>
        <label className={cn("border-b md:border-r md:border-b-0", LINE)}>
          <span className="sr-only">One-line pitch</span>
          <input
            className={FIELD}
            maxLength={70}
            onBlur={() => setPointed(null)}
            onChange={(event) => {
              setTyping(false);
              setPitch(event.target.value);
              setPointed("yours");
            }}
            onFocus={() => setPointed("yours")}
            placeholder="Its one-line pitch"
            value={typing ? "" : pitch}
          />
        </label>
        <a
          className={cn(
            "flex h-11 items-center justify-between gap-6 bg-[#FF2D55] px-5 font-medium text-[14px] text-white hover:bg-[#E6264B]",
            EASE_COLORS,
            FOCUS
          )}
          href={BOOK_URL}
        >
          Book it, {PRICE} / month
          <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </form>
    </div>
  );
}
