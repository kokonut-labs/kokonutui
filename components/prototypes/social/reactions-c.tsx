"use client";

import { MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Rolling } from "./lib";

const KEYS = [
  ["❤️", "Love"],
  ["👏", "Clap"],
  ["🔥", "Fire"],
  ["😂", "Laugh"],
  ["🤯", "Mind blown"],
];
const PHOTO =
  "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&h=800&fit=crop&auto=format&q=75";
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Tap to send one up. Hold and they keep coming. */
export default function ReactionsLive() {
  const sky = useRef<HTMLDivElement>(null);
  const keys = useRef<(HTMLButtonElement | null)[]>([]);
  const [heat, setHeat] = useState(() => KEYS.map(() => 0));
  const [combo, setCombo] = useState<{ i: number; n: number } | null>(null);
  const [total, setTotal] = useState(846);
  const repeat = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fade = useRef<ReturnType<typeof setTimeout>>(undefined);

  const launch = useCallback((i: number, mine: boolean) => {
    const box = sky.current;
    const key = keys.current[i];
    if (!(box && key)) {
      return;
    }
    const b = box.getBoundingClientRect();
    const k = key.getBoundingClientRect();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (box.childElementCount > 60 || !b.width) {
      return;
    }
    const el = document.createElement("span");
    el.textContent = KEYS[i][0];
    const size = mine ? rand(30, 40) : rand(18, 26);
    // Yours leave the key you pressed. Everyone else's rise along the edge.
    const x = mine
      ? k.left - b.left + k.width / 2 - size / 2 + rand(-6, 6)
      : b.width - rand(34, 96);
    const y = mine ? k.top - b.top - 4 : b.height - 20;
    el.style.cssText = `position:absolute;left:0;top:0;font-size:${size}px;line-height:1;will-change:transform,opacity`;
    box.append(el);
    const rise = mine
      ? rand(0.62, 0.9) * b.height
      : rand(0.45, 0.75) * b.height;
    const sway = rand(8, 24) * (Math.random() < 0.5 ? -1 : 1);
    const drift = mine ? rand(-70, 70) : rand(-30, 14);
    const turn = rand(-14, 14);
    const frames = Array.from({ length: 9 }, (_, s) => {
      const p = s / 8;
      const up = 1 - (1 - p) ** 1.7;
      const grow = p < 0.12 ? 0.5 + p * 4.6 : 1.05 - p * 0.2;
      return {
        transform: `translate(${x + Math.sin(p * Math.PI * 2) * sway * p + drift * up}px, ${y - up * rise}px) rotate(${Math.sin(p * 5) * turn}deg) scale(${grow})`,
        opacity: Math.min(mine ? 1 : 0.85, (1 - p) / 0.4),
      };
    });
    el.animate(
      still
        ? [
            { transform: `translate(${x}px, ${y - 40}px)`, opacity: 1 },
            { transform: `translate(${x}px, ${y - 40}px)`, opacity: 0 },
          ]
        : frames,
      { duration: still ? 900 : rand(2200, 3100), easing: "linear" }
    ).onfinish = () => el.remove();
    setTotal((t) => t + 1);
    setHeat((h) => h.map((v, n) => (n === i ? Math.min(1, v + 0.09) : v)));
  }, []);

  useEffect(() => {
    const cool = setInterval(
      () => setHeat((h) => h.map((v) => (v < 0.01 ? 0 : v * 0.88))),
      320
    );
    let id: ReturnType<typeof setTimeout>;
    // The rest of the room.
    const crowd = () => {
      if (!document.hidden) {
        launch(
          [0, 0, 1, 1, 1, 2, 2, 3, 4][Math.floor(Math.random() * 9)],
          false
        );
      }
      id = setTimeout(crowd, rand(500, 1500));
    };
    id = setTimeout(crowd, 600);
    return () => {
      clearInterval(cool);
      clearTimeout(id);
      clearTimeout(repeat.current);
      clearTimeout(fade.current);
    };
  }, [launch]);

  const fire = (i: number) => {
    launch(i, true);
    setCombo((c) => ({ i, n: c?.i === i ? c.n + 1 : 1 }));
    clearTimeout(fade.current);
    fade.current = setTimeout(() => setCombo(null), 900);
  };
  const start = (i: number) => {
    fire(i);
    const again = () => {
      fire(i);
      repeat.current = setTimeout(again, 110);
    };
    clearTimeout(repeat.current);
    repeat.current = setTimeout(again, 380);
  };
  const stop = () => clearTimeout(repeat.current);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative w-full max-w-[560px] select-none overflow-hidden rounded-3xl bg-zinc-950 text-white">
        {/* biome-ignore lint/performance/noImgElement: works outside Next too */}
        {/* biome-ignore lint/correctness/useImageSize: sized by the box */}
        <img
          alt="A crowd in front of a lit stage"
          className="aspect-[3/2] w-full object-cover max-sm:aspect-[4/5]"
          draggable={false}
          src={PHOTO}
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,rgb(9_9_11/0.72),rgb(9_9_11/0.3)_50%,transparent)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden"
          ref={sky}
        />
        <p className="absolute top-4 left-4 flex items-baseline gap-1.5 rounded-full bg-zinc-950/55 px-3 py-1.5 text-[13px] text-white/80 backdrop-blur-xl sm:top-5 sm:left-5">
          <Rolling className="font-semibold text-white" value={total} />
          reactions
        </p>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-4 sm:p-5">
          <div className="flex rounded-full bg-zinc-950/55 p-1.5 shadow-[inset_0_0_0_0.5px_rgb(255_255_255/0.2)] backdrop-blur-xl">
            {KEYS.map(([emoji, label], i) => (
              <button
                aria-label={label}
                className="group relative flex h-12 w-[52px] touch-none items-center justify-center rounded-full text-[24px] outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-white sm:w-14"
                key={emoji}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fire(i);
                  }
                }}
                onPointerCancel={stop}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  start(i);
                }}
                onPointerUp={stop}
                ref={(el) => {
                  keys.current[i] = el;
                }}
                type="button"
              >
                {/* Warms up with the room, so you see what's popular. */}
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-white transition-opacity duration-300"
                  style={{ opacity: heat[i] * 0.3 }}
                />
                <span
                  className="relative transition-[scale] duration-150 ease-out group-hover:scale-110"
                  style={{ scale: combo?.i === i ? 1.16 : undefined }}
                >
                  {emoji}
                </span>
                <motion.span
                  animate={
                    combo?.i === i && combo.n > 1
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 6 }
                  }
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute -top-2 rounded-full bg-white px-1.5 font-semibold text-[11px] text-zinc-950 tabular-nums leading-[18px]"
                  )}
                  initial={false}
                  transition={{ duration: 0.15 }}
                >
                  ×{combo?.i === i ? combo.n : 1}
                </motion.span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
