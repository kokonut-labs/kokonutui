"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { type PointerEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  EASE_OUT,
  FOCUS,
  INK,
  PHOTOS,
  photo,
  Swap,
  Tick,
} from "./shared";

interface View {
  label: string;
  note: string;
  /** Where the camera looks, as a share of the photo, and how close. */
  x: number;
  y: number;
  zoom: number;
}

const VIEWS: View[] = [
  { label: "Whole chair", note: "Dining chair", x: 0.5, y: 0.5, zoom: 1 },
  {
    label: "Fabric",
    note: "Wool blend, stain resistant",
    x: 0.62,
    y: 0.3,
    zoom: 3.4,
  },
  { label: "Edge", note: "Piped by hand", x: 0.42, y: 0.17, zoom: 4 },
  { label: "Frame", note: "Solid oak, oiled twice", x: 0.66, y: 0.6, zoom: 3 },
];

const CAMERA = { type: "spring", stiffness: 170, damping: 28 } as const;

/**
 * Slide across the photo and the camera moves in on the parts worth seeing.
 * One sharp photo does the work of a gallery.
 */
export function ProductDetails() {
  const [view, setView] = useState(0);
  const [added, setAdded] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const { x, y, zoom, note } = VIEWS[view];

  const look = (event: PointerEvent) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box) {
      return;
    }
    const at = (event.clientX - box.left) / box.width;
    setView(
      Math.min(VIEWS.length - 1, Math.max(0, Math.floor(at * VIEWS.length)))
    );
  };

  // Keep the photo's edges outside the frame however close the camera gets.
  const pan = (at: number) =>
    Math.min(0, Math.max(1 - zoom, 0.5 - at * zoom)) * 100;

  return (
    <article
      className={cn(
        "w-full max-w-[340px] overflow-hidden rounded-[28px]",
        CARD
      )}
    >
      <div
        className="relative aspect-[4/5] touch-pan-y overflow-hidden bg-zinc-200"
        onPointerDown={look}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") {
            setView(0);
          }
        }}
        onPointerMove={look}
        ref={frame}
      >
        <motion.div
          animate={{ x: `${pan(x)}%`, y: `${pan(y)}%`, scale: zoom }}
          className="absolute inset-0 origin-top-left"
          initial={false}
          transition={CAMERA}
        >
          <Image
            alt="Grey dining chair with oak legs"
            className="pointer-events-none select-none object-cover"
            fill
            src={photo(PHOTOS.chair, 1600, 2000)}
            unoptimized
          />
        </motion.div>

        <div className="absolute inset-x-4 top-1.5 flex gap-1.5">
          {VIEWS.map((v, i) => (
            <button
              aria-label={`Show ${v.label.toLowerCase()}`}
              aria-pressed={i === view}
              className="group flex h-8 flex-1 items-center rounded-full outline-hidden"
              key={v.label}
              onClick={() => setView(i)}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  setView(i);
                }
              }}
              type="button"
            >
              <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/45 ring-black/50 group-focus-visible:ring-2">
                <motion.span
                  animate={{ scaleX: i === view ? 1 : 0 }}
                  className="absolute inset-0 origin-left rounded-full bg-white"
                  initial={false}
                  transition={{ duration: 0.25, ease: EASE_OUT }}
                />
              </span>
            </button>
          ))}
        </div>

        <AnimatePresence initial={false} mode="popLayout">
          <motion.p
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            className="absolute bottom-3.5 left-3.5 rounded-full bg-white px-3.5 py-2 font-medium text-[13px] text-zinc-900 leading-none"
            exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
            initial={{ opacity: 0, y: 8, filter: "blur(2px)" }}
            key={note}
            transition={{ duration: 0.22, ease: EASE_OUT }}
          >
            {note}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-3 p-4 pl-5">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-[17px] tracking-tight">
            Alder chair
          </h3>
          <p className="text-[15px] text-zinc-500 tabular-nums dark:text-zinc-400">
            $185
          </p>
        </div>
        <button
          className={cn(
            "flex h-11 min-w-[104px] items-center justify-center rounded-full px-5 font-medium text-[14px] transition-colors",
            INK,
            FOCUS
          )}
          onClick={() => setAdded((on) => !on)}
          type="button"
        >
          <Swap id={String(added)}>
            {added && <Tick />}
            {added ? "In bag" : "Add to bag"}
          </Swap>
        </button>
      </div>
    </article>
  );
}
