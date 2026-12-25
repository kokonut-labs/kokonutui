"use client";

import { useEffect, useRef } from "react";
import { clamp } from "./shared";

// Words in *stars* are kept.
const TEXT =
  "*Good* ideas get buried. The *software* piles up, the meetings multiply, and soon everyone *needs* a second tool just to keep track of the first one. We went the other way. We took out what nobody asked for, kept what people touch every day, and put back the *care.*";
const WORDS = TEXT.split(" ").map((raw, i) => ({
  id: i,
  keep: raw.startsWith("*"),
  text: raw.replaceAll("*", ""),
}));
const KEPT = WORDS.filter((w) => w.keep);
const RUN = 700;
const STAGE = 540;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Where the letters of a word stand, read off an empty box set beside them. */
const baseline = (word: HTMLElement) =>
  word.lastElementChild?.getBoundingClientRect().bottom ?? 0;

/** Scrolling edits a paragraph down to the sentence that was inside it. */
export default function DistillDemo() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scroller = root.current;
    const box = stage.current;
    if (!(scroller && box)) {
      return;
    }
    const source = Array.from(box.querySelectorAll<HTMLElement>("[data-src]"));
    const target = Array.from(box.querySelectorAll<HTMLElement>("[data-dst]"));
    let moves: { dx: number; dy: number; s: number }[] = [];
    let raf = 0;

    const paint = () => {
      raf = 0;
      const p = clamp(scroller.scrollTop / RUN);
      const go = clamp((p - 0.2) / 0.7);
      const still = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      let k = 0;
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: prototype
      source.forEach((el, i) => {
        if (WORDS[i].keep) {
          const { dx, dy, s } = moves[k];
          // Each word leaves a little after the one before it.
          const t = ease(clamp(go * 1.12 - k * 0.04));
          const node = target[k];
          node.style.transform = still
            ? "none"
            : `translate(${dx * (1 - t)}px, ${dy * (1 - t)}px) scale(${s + (1 - s) * t})`;
          // The paragraph's own word shows until the copy starts to move.
          const lifted = still ? clamp(go * 2 - 1) : Number(go > 0);
          node.style.opacity = String(lifted);
          el.style.opacity = String(still ? 1 - clamp(go * 2) : 1 - lifted);
          k++;
          return;
        }
        // Dropped words go grey first, then leave from the end backwards.
        const order = 1 - i / source.length;
        const dim = clamp(p / 0.2);
        const out = clamp((p - 0.18 - order * (still ? 0 : 0.26)) / 0.18);
        el.style.opacity = String((1 - dim * 0.68) * (1 - out));
        el.style.filter = out > 0 && !still ? `blur(${out * 5}px)` : "none";
      });
    };
    const measure = () => {
      for (const node of target) {
        node.style.transform = "none";
      }
      const kept = source.filter((_, i) => WORDS[i].keep);
      const big = Number.parseFloat(getComputedStyle(target[0]).fontSize);
      const small = Number.parseFloat(getComputedStyle(kept[0]).fontSize);
      moves = target.map((node, i) => {
        const a = kept[i].getBoundingClientRect();
        const b = node.getBoundingClientRect();
        const s = small / big;
        return {
          dx: a.left - b.left,
          dy: baseline(kept[i]) - (baseline(node) - b.top) * s - b.top,
          s,
        };
      });
      paint();
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(paint);
    };
    measure();
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scroller.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      aria-label="Scroll to distill the paragraph"
      className="w-full overflow-y-auto"
      ref={root}
      style={{ height: STAGE }}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area needs keyboard focus
      tabIndex={0}
    >
      <div style={{ height: STAGE + RUN + 120 }}>
        <div
          className="sticky top-0 mx-auto flex max-w-[680px] items-center overflow-hidden px-5 text-zinc-900 dark:text-white"
          ref={stage}
          style={{ height: STAGE }}
        >
          <p className="font-medium text-[18px] leading-[1.55] tracking-[-0.03em] sm:text-[23px]">
            {WORDS.map((word) => (
              <span key={word.id}>
                <span className="inline-block" data-src>
                  {word.text}
                  <span className="inline-block size-0" />
                </span>{" "}
              </span>
            ))}
          </p>
          <p
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-wrap content-center gap-x-[0.24em] px-5 font-medium text-[clamp(3rem,13vw,6rem)] leading-[1.02] tracking-[-0.03em]"
          >
            {KEPT.map((word) => (
              <span
                className="inline-block origin-top-left will-change-transform"
                data-dst
                key={word.id}
              >
                {word.text}
                <span className="inline-block size-0" />
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
