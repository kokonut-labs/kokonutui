"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE_OUT, FOCUS, INK, MUTED, Tick } from "./shared";

const CODE = "LUCKY25";
/** Share of the foil that has to go before the rest lets go. */
const ENOUGH = 0.45;
const BRUSH = 38;

/** Brushed foil with a small percent-sign print, drawn once. */
function drawFoil(canvas: HTMLCanvasElement) {
  const box = canvas.getBoundingClientRect();
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(box.width * scale);
  canvas.height = Math.round(box.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }
  ctx.scale(scale, scale);
  const sheen = ctx.createLinearGradient(0, 0, box.width, box.height);
  for (const [at, color] of [
    [0, "#b9bcc4"],
    [0.22, "#e3e5ea"],
    [0.42, "#aeb1ba"],
    [0.6, "#d9dbe1"],
    [0.8, "#a7aab4"],
    [1, "#cfd2d9"],
  ] as const) {
    sheen.addColorStop(at, color);
  }
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, box.width, box.height);
  // Fine grain along the brushing.
  for (let y = 0; y < box.height; y += 1) {
    const tone = Math.sin(y * 12.9898) * 43_758.5453;
    const light = tone - Math.floor(tone);
    ctx.fillStyle = `rgba(255,255,255,${light * 0.08})`;
    ctx.fillRect(0, y, box.width, 1);
  }
  ctx.fillStyle = "rgba(60,64,76,0.16)";
  ctx.font = "600 15px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  for (let row = 0; row * 26 < box.height + 26; row += 1) {
    for (let col = 0; col * 34 < box.width + 34; col += 1) {
      ctx.fillText("%", col * 34 + (row % 2 ? 17 : 0), row * 26 + 14);
    }
  }
}

/**
 * Scratch the foil and the code underneath goes straight into the order. The
 * last scraps let go on their own once enough is gone.
 */
export function CouponScratch() {
  const [open, setOpen] = useState(false);
  const [applied, setApplied] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const strokes = useRef(0);

  useEffect(() => {
    if (!open && canvas.current) {
      drawFoil(canvas.current);
    }
  }, [open]);

  const cleared = useCallback(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!(el && ctx)) {
      return 0;
    }
    const { data } = ctx.getImageData(0, 0, el.width, el.height);
    let gone = 0;
    let seen = 0;
    for (let i = 3; i < data.length; i += 4 * 97) {
      seen += 1;
      if (data[i] < 40) {
        gone += 1;
      }
    }
    return gone / seen;
  }, []);

  const scratch = (event: PointerEvent<HTMLCanvasElement>) => {
    const ctx = event.currentTarget.getContext("2d");
    if (!(ctx && last.current)) {
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const to = { x: event.clientX - box.left, y: event.clientY - box.top };
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineWidth = BRUSH;
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(to.x + 0.01, to.y);
    ctx.stroke();
    last.current = to;
    strokes.current += 1;
    if (strokes.current % 6 === 0 && cleared() > ENOUGH) {
      last.current = null;
      setOpen(true);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Scratch card"
        className={cn("w-full max-w-[360px] rounded-[28px] p-3", CARD)}
      >
        <div className="relative h-[168px] select-none overflow-hidden rounded-[18px] bg-[#0f5c4a] text-white">
          <div className="flex size-full flex-col items-center justify-center">
            <p className="font-semibold text-[56px] leading-none tracking-[-0.04em]">
              25% off
            </p>
            <p
              aria-hidden={!open}
              className="mt-3 font-medium font-mono text-[#bdf0de] text-[17px] tracking-[0.14em]"
            >
              {CODE}
            </p>
          </div>
          <AnimatePresence>
            {!open && (
              <motion.div
                aria-hidden="true"
                className="absolute inset-0"
                exit={{ opacity: 0, scale: 1.04, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
              >
                <canvas
                  className="size-full cursor-grab touch-none active:cursor-grabbing"
                  onPointerCancel={() => {
                    last.current = null;
                  }}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    const box = event.currentTarget.getBoundingClientRect();
                    last.current = {
                      x: event.clientX - box.left,
                      y: event.clientY - box.top,
                    };
                    scratch(event);
                  }}
                  onPointerMove={scratch}
                  onPointerUp={() => {
                    last.current = null;
                    if (cleared() > ENOUGH) {
                      setOpen(true);
                    }
                  }}
                  ref={canvas}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="px-2 pt-4 pb-2">
          <h3 className="font-semibold text-[17px] tracking-tight">
            {open ? "You got 25% off" : "Scratch for your discount"}
          </h3>
          <p className={cn("mt-0.5 text-[14px]", MUTED)}>
            {open
              ? "Good on this order until midnight."
              : "Every card wins something."}
          </p>
          <button
            className={cn(
              "mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-[14px] font-medium text-[15px] transition-colors",
              open && !applied
                ? INK
                : "bg-zinc-100 hover:bg-zinc-200 dark:bg-white/10 dark:hover:bg-white/15",
              FOCUS
            )}
            onClick={() => (open ? setApplied((on) => !on) : setOpen(true))}
            type="button"
          >
            {applied && <Tick />}
            {applied && "Applied to your order"}
            {!applied && (open ? `Use ${CODE}` : "Reveal it for me")}
          </button>
        </div>
      </section>
    </MotionConfig>
  );
}
