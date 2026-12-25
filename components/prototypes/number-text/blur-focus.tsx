"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import { clamp, Pill, prefersReduced, useFrame } from "./shared";

const LINES = ["Look closer.", "The details", "are the product."];
const WORDS = LINES.map((line) => line.split(" "));

/**
 * A headline behind a lens. It arrives out of focus, the lens hunts across it,
 * then stops down so all of it is sharp. Point at a word to focus on it.
 */
export default function FocusDemo() {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const lens = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    /** How wide open the aperture is. 0 is everything sharp. */
    open: 1,
    wantOpen: 1,
    box: { x: 0, y: 0, w: 0, h: 0, pad: 26, show: 0 },
    want: { x: 0, y: 0, w: 0, h: 0, show: 0 },
    settled: false,
  });
  const letters = useRef<{ el: HTMLElement; x: number; y: number }[]>([]);
  const timers = useRef<number[]>([]);

  const focus = (el: HTMLElement) => {
    const base = root.current?.getBoundingClientRect();
    if (!base) {
      return;
    }
    const r = el.getBoundingClientRect();
    const l = lens.current;
    const x = r.left - base.left;
    const y = r.top - base.top;
    l.tx = x + r.width / 2;
    l.ty = y + r.height / 2;
    l.want = { x, y, w: r.width, h: r.height, show: 1 };
    if (l.box.show < 0.05) {
      Object.assign(l.box, { x, y, w: r.width, h: r.height });
    }
    l.box.pad = 26;
    l.wantOpen = 1;
    l.settled = false;
  };
  const release = () => {
    const l = lens.current;
    l.wantOpen = 0;
    l.want.show = 0;
    l.settled = false;
  };
  const stop = () => {
    for (const id of timers.current) {
      clearTimeout(id);
    }
    timers.current = [];
  };
  const play = () => {
    stop();
    const el = root.current;
    if (!el) {
      return;
    }
    const words = Array.from(el.querySelectorAll<HTMLElement>("[data-word]"));
    if (prefersReduced()) {
      lens.current.open = 0;
      release();
      return;
    }
    lens.current.open = 1.5;
    lens.current.box.show = 0;
    // Hunts like an autofocus: first word, too far, then the one it wanted.
    const path = [words[0], words[3], words.at(-1) ?? words[0]];
    path.forEach((word, i) => {
      timers.current.push(window.setTimeout(() => focus(word), 150 + i * 720));
    });
    timers.current.push(window.setTimeout(release, 150 + 3 * 720 + 200));
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once
  useEffect(() => {
    const el = root.current;
    if (!el) {
      return;
    }
    const measure = () => {
      const base = el.getBoundingClientRect();
      letters.current = Array.from(
        el.querySelectorAll<HTMLElement>("[data-letter]")
      ).map((node) => {
        const r = node.getBoundingClientRect();
        return {
          el: node,
          x: r.left - base.left + r.width / 2,
          y: r.top - base.top + r.height / 2,
        };
      });
      lens.current.settled = false;
    };
    measure();
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    play();
    return () => {
      ro.disconnect();
      stop();
    };
  }, []);

  useFrame(root, (dt) => {
    const l = lens.current;
    if (l.settled) {
      return;
    }
    const k = 1 - Math.exp(-dt * 9);
    l.vx += ((l.tx - l.x) * 90 - l.vx * 15) * dt;
    l.vy += ((l.ty - l.y) * 90 - l.vy * 15) * dt;
    l.x += l.vx * dt;
    l.y += l.vy * dt;
    l.open += (l.wantOpen - l.open) * (1 - Math.exp(-dt * 6));
    for (const key of ["x", "y", "w", "h", "show"] as const) {
      l.box[key] += (l.want[key] - l.box[key]) * (1 - Math.exp(-dt * 14));
    }
    l.box.pad += (8 - l.box.pad) * k;
    const reach = Math.max(120, (root.current?.clientWidth ?? 600) * 0.2);
    for (const { el, x, y } of letters.current) {
      const d = Math.hypot(x - l.x, (y - l.y) * 1.5);
      const blur = clamp((d - reach * 0.55) / reach, 0, 1.5) * 7.5 * l.open;
      el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "";
    }
    const f = frame.current;
    if (f) {
      f.style.opacity = String(l.box.show);
      f.style.transform = `translate(${l.box.x - l.box.pad}px, ${l.box.y - l.box.pad * 0.4}px)`;
      f.style.width = `${l.box.w + l.box.pad * 2}px`;
      f.style.height = `${l.box.h + l.box.pad * 0.8}px`;
    }
    if (l.wantOpen === 0 && l.open < 0.01 && l.box.show < 0.01) {
      l.settled = true;
    }
  });

  return (
    <div className="flex w-full flex-col items-center gap-10 px-4">
      <div className="relative" onPointerLeave={release} ref={root}>
        <h2 className="font-semibold text-[clamp(2.3rem,10.5vw,5.4rem)] text-zinc-900 leading-[1.04] tracking-[-0.05em] dark:text-white">
          <span className="sr-only">{LINES.join(" ")}</span>
          {WORDS.map((words, i) => (
            <span aria-hidden="true" className="block" key={LINES[i]}>
              {words.map((word, w) => (
                <span key={word}>
                  <span
                    className="inline-block cursor-crosshair"
                    data-word
                    onPointerEnter={(e) => {
                      stop();
                      focus(e.currentTarget);
                    }}
                  >
                    {[...word].map((letter, n) => (
                      <span
                        className="inline-block"
                        data-letter
                        // biome-ignore lint/suspicious/noArrayIndexKey: letters never reorder
                        key={n}
                      >
                        {letter}
                      </span>
                    ))}
                  </span>
                  {w < words.length - 1 ? " " : null}
                </span>
              ))}
            </span>
          ))}
        </h2>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 text-[#ff4f14] opacity-0"
          ref={frame}
        >
          <span className="absolute top-0 left-0 size-3.5 rounded-tl-[5px] border-current border-t-2 border-l-2" />
          <span className="absolute top-0 right-0 size-3.5 rounded-tr-[5px] border-current border-t-2 border-r-2" />
          <span className="absolute bottom-0 left-0 size-3.5 rounded-bl-[5px] border-current border-b-2 border-l-2" />
          <span className="absolute right-0 bottom-0 size-3.5 rounded-br-[5px] border-current border-r-2 border-b-2" />
        </div>
      </div>
      <Pill onClick={play}>
        <RotateCcw className="size-3.5" />
        Refocus
      </Pill>
    </div>
  );
}
