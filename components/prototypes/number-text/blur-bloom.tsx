"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { Pill, prefersReduced } from "./shared";

const COLORS = ["#ff5a1f", "#ff3d81", "#a855f7", "#3b82f6", "#06b6d4"];
const TEXT = ["Say it softly,", "then say it clearly."];

/** The color at a place along the palette, 0 to 1. */
function tone(t: number) {
  const at = Math.min(0.999, Math.max(0, t)) * (COLORS.length - 1);
  const i = Math.floor(at);
  return `color-mix(in oklab, ${COLORS[i + 1]} ${Math.round((at - i) * 100)}%, ${COLORS[i]})`;
}

/**
 * Letters arrive as soft color and dry into ink. Passing the pointer over
 * them wets the color again.
 */
export default function BloomDemo() {
  const root = useRef<HTMLHeadingElement>(null);

  const letters = useCallback(
    () =>
      Array.from(root.current?.querySelectorAll<HTMLElement>("[data-l]") ?? []),
    []
  );

  const play = useCallback(() => {
    const all = letters();
    const still = prefersReduced();
    all.forEach((el, i) => {
      for (const a of el.getAnimations()) {
        a.cancel();
      }
      if (still) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], 300);
        return;
      }
      const t = i / (all.length - 1);
      el.animate(
        [
          {
            opacity: 0,
            color: tone(t),
            filter: "blur(0.42em)",
            transform: "translateY(0.16em) scale(1.12)",
          },
          {
            opacity: 1,
            color: tone(t + 0.12),
            filter: "blur(0.16em)",
            offset: 0.38,
          },
          {
            color: tone(t + 0.2),
            filter: "blur(0)",
            transform: "none",
            offset: 0.68,
          },
          {},
        ],
        {
          duration: 1500,
          delay: i * 34,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          fill: "backwards",
        }
      );
    });
  }, [letters]);

  useEffect(() => {
    const el = root.current;
    if (!el) {
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          play();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play]);

  const wet = (el: HTMLElement, index: number, total: number) => {
    if (prefersReduced() || el.getAnimations().length > 0) {
      return;
    }
    const t = index / total;
    el.animate(
      [
        {},
        { color: tone(t), filter: "blur(0.1em)", offset: 0.16 },
        { color: tone(t + 0.15), filter: "blur(0)", offset: 0.5 },
        {},
      ],
      { duration: 1300, easing: "ease-out" }
    );
  };

  const total = TEXT.join("").length;
  let index = -1;

  return (
    <div className="flex w-full flex-col items-center gap-10 px-4">
      <h2
        className="text-center font-semibold text-[clamp(2.1rem,9vw,4.9rem)] text-zinc-900 leading-[1.06] tracking-[-0.05em] dark:text-white"
        ref={root}
      >
        <span className="sr-only">{TEXT.join(" ")}</span>
        {TEXT.map((line) => (
          <span aria-hidden="true" className="block" key={line}>
            {line.split(" ").map((word, w, words) => (
              <span key={word}>
                <span className="inline-block whitespace-nowrap">
                  {[...word].map((letter, n) => {
                    index += 1;
                    const at = index;
                    return (
                      <span
                        className="inline-block"
                        data-l
                        // biome-ignore lint/suspicious/noArrayIndexKey: letters never reorder
                        key={n}
                        onPointerEnter={(e) => wet(e.currentTarget, at, total)}
                      >
                        {letter}
                      </span>
                    );
                  })}
                </span>
                {w < words.length - 1 ? " " : null}
              </span>
            ))}
          </span>
        ))}
      </h2>
      <Pill onClick={play}>
        <RotateCcw className="size-3.5" />
        Replay
      </Pill>
    </div>
  );
}
