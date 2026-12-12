"use client";

import { PlusIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import {
  EASE_COLORS,
  FOCUS_INSET,
  INK,
  LINE,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { BOOK_URL } from "@/components/landing/sponsor/data";
import { OUR_PRODUCTS, PRO_RED } from "@/lib/our-products";
import { cn } from "@/lib/utils";

const DEFAULT_LINE = "What these earn keeps Kokonut UI free and open source.";
/** What the slot types out on arrival, before anyone edits it. */
const INTRO_NAME = "Your product";
const PITCH_HINT = "Your one-line pitch, shown when someone points here.";
/** Per character, and the wait before the first one. */
const TYPE_MS = 55;
const TYPE_DELAY_MS = 700;
const YOURS = "yours";

/** The site's strong ease-out, for the glide and the caption swap. */
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const GLIDE = { duration: 0.28, ease: EASE_OUT };

const FIELD = cn(
  "h-full min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-black/35 dark:placeholder:text-white/35",
  INK
);
const CELL_FIELD = cn(
  "flex h-11 items-center gap-2.5 px-3.5 focus-within:bg-black/[0.02] sm:h-full dark:focus-within:bg-white/[0.03]",
  EASE_COLORS
);

/** The slot's mark: the first letter on red once there is a name. */
function SlotMark({ name }: { name: string }) {
  return name ? (
    <span
      aria-hidden
      className="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-[#FF2D55] font-semibold text-[9.5px] text-white"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  ) : (
    <span
      aria-hidden
      className="flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-[#FF2D55] border-dashed text-[#FF2D55]"
    >
      <PlusIcon className="size-2.5" />
    </span>
  );
}

/**
 * One name in the line. The pointed one sits on a soft tile, and there is
 * only one tile, so it glides from name to name.
 */
function Entry({
  id,
  pointed,
  onPoint,
  children,
}: {
  id: string;
  pointed: string | null;
  onPoint: (id: string | null) => void;
  children: ReactNode;
}) {
  return (
    <span
      className="relative flex items-center px-2.5 py-1.5"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          onPoint(id);
        }
      }}
    >
      {pointed === id ? (
        <motion.span
          aria-hidden
          className="absolute inset-0 bg-black/[0.05] dark:bg-white/[0.08]"
          layoutId="sponsor-tile"
          transition={GLIDE}
        />
      ) : null}
      <span className="relative flex items-center gap-2">{children}</span>
    </span>
  );
}

/** The caption under the line, swapped in place with a short blur. */
function Caption({ text }: { text: string }) {
  const reduced = useReducedMotion();
  const swap = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 4, filter: "blur(2px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -4, filter: "blur(2px)" },
      };
  return (
    <div className="mt-3 flex min-h-5 w-full justify-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.p
          className={cn("text-center text-[12.5px]", SOFT)}
          key={text}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          {...swap}
        >
          {text}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

/**
 * Prototype B's stage: the sponsor line at twice its size, with the open
 * slot filled by whatever the visitor types into the bar below it. On
 * arrival it types "Your product" into the slot behind a red caret, so the
 * first thing anyone sees is a product that isn't there yet, in red, beside
 * the two that are. Pointing at a name glides a tile under it and swaps the
 * caption to its pitch; Enter in the bar books the slot.
 */
export function TryTheLine() {
  const [name, setName] = useState("");
  const [pitch, setPitch] = useState("");
  const [typed, setTyped] = useState("");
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
      setTyped(INTRO_NAME.slice(0, index));
      if (index < INTRO_NAME.length) {
        timer = window.setTimeout(step, TYPE_MS);
        return;
      }
      setPointed(YOURS);
      // Let the pitch read for a moment, then hand the line back.
      timer = window.setTimeout(() => {
        setTyping(false);
        setPointed(null);
      }, 1700);
    }, TYPE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const slotName = typing ? typed : name || INTRO_NAME;
  const caption =
    pointed === YOURS
      ? pitch || PITCH_HINT
      : (OUR_PRODUCTS.find((p) => p.name === pointed)?.pitch ?? DEFAULT_LINE);
  const editing = () => {
    setTyping(false);
    setPointed(YOURS);
  };

  return (
    <div className={cn("border bg-white dark:bg-black", LINE)}>
      <div className="flex min-h-[176px] flex-col items-center justify-center px-4 py-10">
        <div
          className="flex flex-wrap items-center justify-center gap-x-0.5 gap-y-1"
          onPointerLeave={() => setPointed(null)}
        >
          <span className={cn("pr-1.5 text-[13px]", SOFT)}>Kept free by</span>
          {OUR_PRODUCTS.map((product) => (
            <Entry
              id={product.name}
              key={product.name}
              onPoint={setPointed}
              pointed={pointed}
            >
              <Image
                alt=""
                className="size-4"
                height={16}
                src={product.mark}
                width={16}
              />
              <span
                className={cn(
                  "font-medium text-[13.5px] tracking-[-0.01em]",
                  INK
                )}
              >
                {product.name}
              </span>
              {product.code ? (
                <span className={cn(MONO, "text-[10.5px]", PRO_RED)}>
                  {product.code}
                </span>
              ) : null}
            </Entry>
          ))}
          <Entry id={YOURS} onPoint={setPointed} pointed={pointed}>
            <SlotMark name={slotName} />
            <span className="font-medium text-[#FF2D55] text-[13.5px] tracking-[-0.01em]">
              {slotName}
              {typing ? (
                <span
                  aria-hidden
                  className="sponsor-caret ml-px inline-block h-[1.1em] w-px translate-y-[0.2em] bg-[#FF2D55]"
                />
              ) : null}
            </span>
          </Entry>
        </div>
        <Caption text={caption} />
      </div>

      <form
        className={cn(
          "flex flex-col border-t sm:h-11 sm:flex-row sm:items-center",
          LINE
        )}
        onSubmit={(event) => {
          event.preventDefault();
          window.location.href = BOOK_URL;
        }}
      >
        <label
          className={cn(
            CELL_FIELD,
            "border-b sm:w-[34%] sm:border-r sm:border-b-0",
            LINE
          )}
        >
          <SlotMark name={name} />
          <span className="sr-only">Product name</span>
          <input
            className={FIELD}
            maxLength={24}
            onBlur={() => setPointed(null)}
            onChange={(event) => setName(event.target.value)}
            onFocus={editing}
            placeholder="Your product"
            value={name}
          />
        </label>
        <label
          className={cn(CELL_FIELD, "border-b sm:flex-1 sm:border-b-0", LINE)}
        >
          <span className="sr-only">One-line pitch</span>
          <input
            className={FIELD}
            maxLength={64}
            onBlur={() => setPointed(null)}
            onChange={(event) => setPitch(event.target.value)}
            onFocus={editing}
            placeholder="Its one-line pitch"
            value={pitch}
          />
        </label>
        <div className="p-1.5 sm:pl-0">
          <button
            className={cn(
              "flex h-8 w-full items-center justify-between gap-3 whitespace-nowrap bg-[#FF2D55] pr-1.5 pl-3 font-medium text-[13px] text-white hover:bg-[#E6264B] sm:w-auto",
              EASE_COLORS,
              FOCUS_INSET
            )}
            type="submit"
          >
            Book it
            <kbd
              className={cn(
                MONO,
                "flex h-5 min-w-5 items-center justify-center bg-white/20 px-1 text-[11px]"
              )}
            >
              ↵
            </kbd>
          </button>
        </div>
      </form>
    </div>
  );
}
