"use client";

/**
 * @author: @dorianbaffier
 * @description: Scroll Text Reveal
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import { cn } from "@/lib/utils";

const DEMO_TEXT =
  "*Good* ideas get buried. The *software* piles up, the meetings multiply, and soon everyone *needs* a second tool just to keep track of the first one. We went the other way. We took out what nobody asked for, kept what people touch every day, and put back the *care.*";

/** Share of the scroll over which the other words go grey. */
const DIM = 0.2;
const WHITESPACE = /\s+/;

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

interface Word {
  id: number;
  text: string;
  keep: boolean;
}

/** Words between stars are kept, so `*two words*` keeps both. */
function parse(text: string): Word[] {
  let keep = false;
  const words: Word[] = [];
  for (const raw of text.trim().split(WHITESPACE)) {
    const stars = raw.split("*").length - 1;
    const kept = keep || stars > 0;
    if (stars % 2 === 1) {
      keep = !keep;
    }
    words.push({ id: words.length, text: raw.replaceAll("*", ""), keep: kept });
  }
  return words;
}

/** How to put a headline word exactly over its twin in the paragraph. */
interface Move {
  dx: number;
  dy: number;
  scale: number;
}

/** Where the letters of a word stand, read off an empty box set beside them. */
const baseline = (word: HTMLElement) =>
  word.lastElementChild?.getBoundingClientRect().bottom ?? 0;

const fontSize = (el: HTMLElement) =>
  Number.parseFloat(getComputedStyle(el).fontSize);

function measure(from: HTMLElement[], to: HTMLElement[]): Move[] {
  for (const node of to) {
    node.style.transform = "none";
  }
  return to.map((node, i) => {
    const a = from[i].getBoundingClientRect();
    const b = node.getBoundingClientRect();
    const scale = fontSize(from[i]) / fontSize(node);
    return {
      dx: a.left - b.left,
      dy: baseline(from[i]) - (baseline(node) - b.top) * scale - b.top,
      scale,
    };
  });
}

/** Carries the kept words from the paragraph to the headline. */
function lift(
  from: HTMLElement[],
  to: HTMLElement[],
  moves: Move[],
  progress: number,
  reduced: boolean
) {
  const go = clamp((progress - DIM) / 0.7);
  to.forEach((node, i) => {
    const { dx, dy, scale } = moves[i];
    if (reduced) {
      node.style.transform = "none";
      node.style.opacity = String(clamp(go * 2 - 1));
      from[i].style.opacity = String(1 - clamp(go * 2));
      return;
    }
    // Each word leaves a little after the one before it.
    const t = ease(clamp(go * 1.12 - i * 0.04));
    node.style.transform = `translate(${dx * (1 - t)}px, ${dy * (1 - t)}px) scale(${scale + (1 - scale) * t})`;
    // The paragraph shows its own word until the copy starts to move.
    node.style.opacity = go > 0 ? "1" : "0";
    from[i].style.opacity = go > 0 ? "0" : "1";
  });
}

/** Greys the other words out, then takes them away from the end backwards. */
function drop(rest: HTMLElement[], progress: number, reduced: boolean) {
  const dim = clamp(progress / DIM);
  rest.forEach((el, i) => {
    const order = reduced ? 0 : (1 - i / rest.length) * 0.26;
    const out = clamp((progress - DIM + 0.02 - order) / 0.18);
    el.style.opacity = String((1 - dim * 0.68) * (1 - out));
    el.style.filter = out > 0 && !reduced ? `blur(${out * 5}px)` : "none";
  });
}

export interface ScrollTextRevealProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The paragraph. Words between `*stars*` stay and become the headline. */
  text?: string;
  /**
   * What drives it. `scroll` is a box with its own scroll; `page` pins the
   * text to the screen while the page scrolls.
   */
  mode?: "scroll" | "page";
  /** How far to scroll from the paragraph to the headline, in px. */
  distance?: number;
  /** Height of the box in px, in `scroll` mode. */
  height?: number;
}

/**
 * Scrolling edits a paragraph down to the sentence that was inside it. The
 * words that don't matter go grey and leave, and the kept ones glide out of
 * their lines into a headline.
 */
export default function ScrollTextReveal({
  text = DEMO_TEXT,
  mode = "scroll",
  distance = 700,
  height = 540,
  className,
  ref,
  ...props
}: ScrollTextRevealProps) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const words = useMemo(() => parse(text), [text]);
  const reduced = useReducedMotion() ?? false;
  useImperativeHandle(ref, () => root.current as HTMLDivElement);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new words are new elements to measure
  useEffect(() => {
    const outer = track.current;
    const stage = pinned.current;
    if (!(outer && stage)) {
      return;
    }
    const find = (selector: string) =>
      Array.from(stage.querySelectorAll<HTMLElement>(selector));
    const from = find("[data-word=kept]");
    const rest = find("[data-word=dropped]");
    const to = find("[data-word=headline]");
    let moves: Move[] = [];
    let frame = 0;

    // The pinned text slides down its track by exactly what was scrolled, so
    // this works the same in a box, on the page, or in any other scroller.
    const paint = () => {
      frame = 0;
      const scrolled =
        stage.getBoundingClientRect().top - outer.getBoundingClientRect().top;
      const progress = clamp(scrolled / distance);
      lift(from, to, moves, progress, reduced);
      drop(rest, progress, reduced);
    };
    const layout = () => {
      moves = measure(from, to);
      paint();
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(paint);
    };
    layout();
    document.fonts?.ready.then(layout);
    const resize = new ResizeObserver(layout);
    resize.observe(stage);
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [words, distance, reduced]);

  const boxHeight = mode === "page" ? "100svh" : `${height}px`;
  const pin = (
    <div
      ref={track}
      // A little extra scroll, so the headline holds before it moves on.
      style={{ height: `calc(${boxHeight} + ${distance + 120}px)` }}
    >
      <div
        className="sticky top-0 mx-auto flex max-w-[680px] items-center overflow-hidden px-5"
        ref={pinned}
        style={{ height: boxHeight }}
      >
        <p className="font-medium text-[clamp(18px,3.4cqi,23px)] leading-[1.55] tracking-[-0.03em]">
          {words.map((word) => (
            <span key={word.id}>
              <span
                className="inline-block"
                data-word={word.keep ? "kept" : "dropped"}
              >
                {word.text}
                <span className="inline-block size-0" />
              </span>{" "}
            </span>
          ))}
        </p>
        <p
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-wrap content-center gap-x-[0.24em] px-5 font-medium text-[clamp(2.75rem,14cqi,6rem)] leading-[1.02] tracking-[-0.03em]"
        >
          {words
            .filter((word) => word.keep)
            .map((word) => (
              <span
                className="inline-block origin-top-left opacity-0 will-change-transform"
                data-word="headline"
                key={word.id}
              >
                {word.text}
                <span className="inline-block size-0" />
              </span>
            ))}
        </p>
      </div>
    </div>
  );

  return (
    <div
      {...props}
      className={cn(
        "@container w-full text-zinc-900 dark:text-white",
        className
      )}
      ref={root}
    >
      {mode === "page" ? (
        pin
      ) : (
        <section
          aria-label="Scroll to reveal the headline"
          className="overflow-y-auto rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset"
          style={{ height }}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area needs keyboard focus
          tabIndex={0}
        >
          {pin}
        </section>
      )}
    </div>
  );
}
