"use client";

import { useEffect, useRef } from "react";
import { clamp } from "./shared";

const ITEMS = [
  { text: "side project", color: "#f0531c" },
  { text: "landing page", color: "#1f8a4c" },
  { text: "weekend idea", color: "#2563eb" },
  { text: "first invoice", color: "#d6336c" },
  { text: "second draft", color: "#7c3aed" },
  { text: "next big thing", color: "#0e8fa3" },
];
const STEP = 24;
const PER_ITEM = 110;
const RADIUS = 1.12 / 2 / Math.tan((STEP / 2) * (Math.PI / 180));

export default function ScrollDrumDemo() {
  const root = useRef<HTMLDivElement>(null);
  const drum = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scroller = root.current;
    const el = drum.current;
    if (!(scroller && el)) {
      return;
    }
    const faces = Array.from(el.children) as HTMLElement[];
    let raf = 0;
    const paint = () => {
      raf = 0;
      const pos = clamp(scroller.scrollTop / PER_ITEM, 0, ITEMS.length - 1);
      el.style.transform = `translateZ(${-RADIUS}em) rotateX(${pos * STEP}deg)`;
      faces.forEach((face, i) => {
        const far = Math.abs(i - pos);
        // The line in front is in color; the rest fall off as they turn away.
        face.style.opacity = String(clamp(1.05 - far * 0.34, 0, 1));
        face.style.setProperty("--on", `${clamp(1 - far * 1.6) * 100}%`);
      });
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(paint);
    };
    paint();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      scroller.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      aria-label="Scroll through the list"
      className="h-[540px] w-full snap-y snap-mandatory overflow-y-auto"
      ref={root}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area needs keyboard focus
      tabIndex={0}
    >
      <div className="sticky top-0 flex h-[540px] items-center justify-center overflow-hidden px-4">
        <p className="flex items-baseline gap-[0.24em] whitespace-nowrap font-semibold text-[clamp(1.6rem,7vw,3.9rem)] text-zinc-900 leading-[1.12] tracking-[-0.04em] dark:text-white">
          <span>Start your</span>
          <span
            className="relative inline-block"
            style={{ perspective: "26em", perspectiveOrigin: "50% 50%" }}
          >
            <span className="invisible">next big thing</span>
            <span
              className="absolute inset-0 block"
              ref={drum}
              style={{
                transformStyle: "preserve-3d",
                transform: `translateZ(${-RADIUS}em)`,
              }}
            >
              {ITEMS.map((item, i) => (
                <span
                  className="absolute inset-0 text-zinc-400 [backface-visibility:hidden] dark:text-zinc-500"
                  key={item.text}
                  style={{
                    transform: `rotateX(${-i * STEP}deg) translateZ(${RADIUS}em)`,
                    opacity: clamp(1.05 - i * 0.34),
                  }}
                >
                  <span
                    style={{
                      color: `color-mix(in oklab, ${item.color} var(--on, ${i === 0 ? 100 : 0}%), currentColor)`,
                    }}
                  >
                    {item.text}
                  </span>
                </span>
              ))}
            </span>
          </span>
        </p>
      </div>
      <div aria-hidden="true" className="-mt-[540px]">
        {ITEMS.map((item, i) => (
          <div
            className="snap-start"
            key={item.text}
            style={{
              height: i === ITEMS.length - 1 ? 540 : PER_ITEM,
            }}
          />
        ))}
      </div>
    </section>
  );
}
