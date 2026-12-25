"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, Pill, prefersReduced, Roll, SOLID, useFrame } from "./shared";

const TICKS = 120;
const TICK_IDS = Array.from({ length: TICKS }, (_, i) => i);
const FULL = 60 * 60;
const SIZE = 320;
const INNER = 118;

const clock = (s: number) => {
  const whole = Math.ceil(s);
  return `${String(Math.floor(whole / 60)).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
};

/** A focus timer you set by dragging round the dial. */
export default function TickTimerDemo() {
  const root = useRef<HTMLDivElement>(null);
  const ticks = useRef<(SVGLineElement | null)[]>([]);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [held, setHeld] = useState(false);
  const [up, setUp] = useState(false);
  const from = useRef(25 * 60);
  const end = useRef(0);
  const live = useRef(25 * 60);
  const heights = useRef<number[]>(TICK_IDS.map(() => 0));
  const drag = useRef<{ last: number; value: number } | null>(null);

  const set = useCallback((seconds: number) => {
    const next = clamp(seconds, 0, FULL);
    setUp(next > live.current);
    live.current = next;
    setLeft(next);
  }, []);

  useEffect(() => {
    if (!running) {
      return;
    }
    end.current = Date.now() + live.current * 1000;
    const timer = setInterval(() => {
      const rest = Math.max(0, (end.current - Date.now()) / 1000);
      live.current = rest;
      setUp(false);
      setLeft(rest);
      if (rest === 0) {
        setRunning(false);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [running]);

  useFrame(root, (dt, now) => {
    const hand = (live.current / FULL) * TICKS;
    const still = prefersReduced();
    const sweep = running && !still ? ((now / 1000) % 4) / 4 : -1;
    ticks.current.forEach((el, i) => {
      if (!el) {
        return;
      }
      const lit = i < hand;
      let gap = Math.abs(i - hand);
      gap = Math.min(gap, TICKS - gap);
      // The ticks round the hand stand up, taller while it is being dragged.
      const swell = Math.exp(-(gap ** 2) / (held ? 26 : 9)) * (held ? 17 : 8);
      // While it runs, a small ripple walks the time that is left.
      const ripple =
        sweep >= 0 && lit
          ? Math.exp(-((i - (1 - sweep) * (hand + 14)) ** 2) / 12) * 5
          : 0;
      const want = (lit ? 15 : 8) + swell + ripple;
      const h = heights.current;
      h[i] = h[i] ? h[i] + (want - h[i]) * (1 - Math.exp(-dt * 20)) : want;
      el.setAttribute("y2", String(-(INNER + h[i])));
      el.dataset.lit = String(lit);
    });
  });

  const angle = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    const a = Math.atan2(
      e.clientX - (b.left + b.width / 2),
      -(e.clientY - (b.top + b.height / 2))
    );
    return ((a / (2 * Math.PI) + 1) % 1) * FULL;
  };
  const done = left === 0;

  return (
    <div className="flex flex-col items-center gap-6 px-3">
      <div className="relative w-[min(320px,82vw)]" ref={root}>
        <div
          aria-label="Minutes"
          aria-valuemax={60}
          aria-valuemin={0}
          aria-valuenow={Math.ceil(left / 60)}
          aria-valuetext={`${clock(left)} left`}
          className={cn(
            "touch-none rounded-full focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/40",
            held ? "cursor-grabbing" : "cursor-grab"
          )}
          onKeyDown={(e) => {
            const by = {
              ArrowUp: 60,
              ArrowRight: 60,
              ArrowDown: -60,
              ArrowLeft: -60,
              PageUp: 300,
              PageDown: -300,
            }[e.key];
            if (by) {
              e.preventDefault();
              setRunning(false);
              set(Math.round(live.current / 60) * 60 + by);
              from.current = live.current;
            }
          }}
          onPointerCancel={() => {
            drag.current = null;
            setHeld(false);
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setRunning(false);
            setHeld(true);
            const a = angle(e);
            drag.current = { last: a, value: a };
            set(Math.round(a / 60) * 60);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) {
              return;
            }
            const a = angle(e);
            let step = a - d.last;
            // Crossing the top continues the turn; it never jumps 60 to 0.
            step -= Math.round(step / FULL) * FULL;
            d.last = a;
            d.value += step;
            set(Math.round(clamp(d.value, 0, FULL) / 60) * 60);
          }}
          onPointerUp={() => {
            drag.current = null;
            setHeld(false);
            from.current = live.current;
          }}
          role="slider"
          tabIndex={0}
        >
          <svg
            aria-hidden="true"
            className="block w-full"
            viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`}
          >
            {TICK_IDS.map((i) => (
              <line
                className="stroke-zinc-300 transition-[stroke] duration-200 data-[lit=true]:stroke-[#ff5a1f] dark:stroke-zinc-700 dark:data-[lit=true]:stroke-[#ff6a33]"
                data-lit={i < (25 / 60) * TICKS}
                key={i}
                ref={(el) => {
                  ticks.current[i] = el;
                }}
                strokeLinecap="round"
                strokeWidth="2.6"
                transform={`rotate(${(i / TICKS) * 360})`}
                x1="0"
                x2="0"
                y1={-INNER}
                y2={-(INNER + (i < (25 / 60) * TICKS ? 15 : 8))}
              />
            ))}
          </svg>
        </div>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <Roll
            className="font-semibold text-[56px] text-zinc-900 leading-none tracking-[-0.045em] dark:text-white"
            text={clock(left)}
            up={up}
          />
          <span className="mt-2 text-[14px] text-zinc-500 dark:text-zinc-400">
            {done ? "Time is up" : null}
            {!done && running ? "Deep work" : null}
            {done || running ? null : "Drag to set"}
          </span>
        </div>
      </div>
      <div className="flex gap-2">
        <Pill
          className={cn("h-11 w-32", SOLID)}
          disabled={done}
          onClick={() => setRunning((r) => !r)}
        >
          {running ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="size-4 fill-current" />
          )}
          {running ? "Pause" : "Start"}
        </Pill>
        <Pill
          aria-label="Reset"
          className="h-11 w-11 px-0"
          onClick={() => {
            setRunning(false);
            set(from.current || 25 * 60);
          }}
        >
          <RotateCcw className="size-4" />
        </Pill>
      </div>
    </div>
  );
}
