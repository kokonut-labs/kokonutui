"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE_OUT, FOCUS, INK, MUTED, PHOTOS, photo } from "./shared";

const SIZES = [
  { name: "S", stock: 4 },
  { name: "M", stock: 9 },
  { name: "L", stock: 1 },
  { name: "XL", stock: 0 },
];

type Step = "idle" | "sizes" | "bag";

/**
 * The sizes are inside the button. Picking one is the add, and the photo
 * drops into the button so you can see what went in.
 */
export function ProductSizes() {
  const [step, setStep] = useState<Step>("idle");
  const [size, setSize] = useState<string | null>(null);
  const [flight, setFlight] = useState<{
    from: DOMRect;
    to: DOMRect;
    root: DOMRect;
  } | null>(null);
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const firstSize = useRef<HTMLButtonElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const src = photo(PHOTOS.jacket, 720, 800);

  useEffect(() => {
    if (step === "sizes") {
      firstSize.current?.focus({ preventScroll: true });
    }
    if (step === "bag") {
      undo.current?.focus({ preventScroll: true });
    }
  }, [step]);

  const add = (name: string) => {
    const from = frame.current?.getBoundingClientRect();
    const to = bar.current?.getBoundingClientRect();
    const box = root.current?.getBoundingClientRect();
    if (from && to && box) {
      setFlight({ from, to, root: box });
    }
    setSize(name);
    setStep("bag");
  };

  return (
    <article
      className={cn("relative w-full max-w-[340px] rounded-[28px] p-2", CARD)}
      ref={root}
    >
      <div
        className="relative aspect-[9/10] overflow-hidden rounded-[20px] bg-zinc-200"
        ref={frame}
      >
        <Image
          alt="Rust bomber jacket on a hanger"
          className="object-cover"
          fill
          src={src}
          unoptimized
        />
      </div>
      <div className="px-3 pt-4 pb-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="truncate font-semibold text-[17px] tracking-tight">
            Rust bomber
          </h3>
          <p className="flex items-baseline gap-1.5 font-medium text-[17px] tabular-nums tracking-tight">
            <s className="font-normal text-[14px] text-zinc-500 dark:text-zinc-400">
              $160
            </s>
            $120
          </p>
        </div>
        <p className={cn("mt-0.5 text-[13px]", MUTED)}>
          Light shell, ribbed cuffs
        </p>

        <div className="relative mt-4 h-12" ref={bar}>
          <AnimatePresence initial={false}>
            {step === "idle" && (
              <motion.button
                animate={{ opacity: 1 }}
                className={cn(
                  "absolute inset-0 rounded-[14px] font-medium text-[15px] transition-colors",
                  INK,
                  FOCUS
                )}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                initial={{ opacity: 0 }}
                key="add"
                onClick={() => setStep("sizes")}
                transition={{ duration: 0.2 }}
                type="button"
              >
                Add to bag
              </motion.button>
            )}
            {step === "sizes" && (
              <motion.fieldset
                className="absolute inset-0 flex"
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                key="sizes"
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setStep("idle");
                  }
                }}
              >
                <legend className="sr-only">Pick a size</legend>
                {SIZES.map((s, i) => (
                  <motion.button
                    animate={{ marginLeft: i ? 6 : 0, borderRadius: 14 }}
                    aria-label={
                      s.stock ? `Size ${s.name}` : `Size ${s.name}, sold out`
                    }
                    className={cn(
                      "relative flex flex-1 flex-col items-center justify-center font-medium text-[15px] leading-tight transition-colors",
                      s.stock
                        ? INK
                        : "cursor-not-allowed bg-zinc-100 text-zinc-500 line-through dark:bg-white/5 dark:text-zinc-400",
                      FOCUS
                    )}
                    disabled={!s.stock}
                    initial={{
                      marginLeft: 0,
                      borderRadius: 0,
                    }}
                    key={s.name}
                    onClick={() => add(s.name)}
                    ref={i === 0 ? firstSize : undefined}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    type="button"
                  >
                    {s.name}
                    {s.stock === 1 && (
                      <span className="font-normal text-[11px] text-orange-300 dark:text-orange-700">
                        Last one
                      </span>
                    )}
                  </motion.button>
                ))}
              </motion.fieldset>
            )}
            {step === "bag" && (
              <motion.div
                animate={{ opacity: 1 }}
                className="absolute inset-0 flex items-center gap-3 rounded-[14px] bg-zinc-100 pr-1.5 pl-[52px] text-[14px] dark:bg-white/10"
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                initial={{ opacity: 0 }}
                key="bag"
                transition={{ duration: 0.2 }}
              >
                <span className="flex-1 font-medium" role="status">
                  Size {size} is in your bag
                </span>
                <button
                  className={cn(
                    "h-9 rounded-[10px] px-3 font-medium text-[13px] text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white",
                    FOCUS
                  )}
                  onClick={() => {
                    setFlight(null);
                    setStep("idle");
                  }}
                  ref={undo}
                  type="button"
                >
                  Undo
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {flight && (
          <Flight
            from={flight.from}
            key={size}
            root={flight.root}
            src={src}
            to={flight.to}
          />
        )}
      </AnimatePresence>
    </article>
  );
}

/** The photo's trip from its frame to a 36px thumbnail in the bar. */
function Flight({
  from,
  to,
  root,
  src,
}: {
  from: DOMRect;
  to: DOMRect;
  root: DOMRect;
  src: string;
}) {
  const thumb = 36;
  return (
    <motion.span
      animate={{
        x: to.left - root.left + 6,
        y: to.top - root.top + 6,
        width: thumb,
        height: thumb,
        borderRadius: 9,
      }}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 overflow-hidden"
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      initial={{
        x: from.left - root.left,
        y: from.top - root.top,
        width: from.width,
        height: from.height,
        borderRadius: 20,
      }}
      transition={{
        duration: 0.55,
        ease: [0.6, 0, 0.1, 1],
        x: { duration: 0.55, ease: [0.3, 0, 0.1, 1] },
      }}
    >
      <Image alt="" className="object-cover" fill src={src} unoptimized />
    </motion.span>
  );
}
