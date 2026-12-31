"use client";

/**
 * @author: @dorianbaffier
 * @description: Blur Text
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const COLORS = ["#ff5a1f", "#ff3d81", "#a855f7", "#3b82f6", "#06b6d4"];
/** One color per letter spread along the palette, `at` from 0 to 1. */
function tone(colors: string[], at: number) {
  const place = Math.min(0.999, Math.max(0, at)) * (colors.length - 1);
  const i = Math.floor(place);
  const next = colors[i + 1] ?? colors[i];
  return `color-mix(in oklab, ${next} ${Math.round((place - i) * 100)}%, ${colors[i]})`;
}

const segmenter = new Intl.Segmenter();

interface Letter {
  /** Its place in the whole text. */
  index: number;
  text: string;
}

interface Line {
  id: number;
  words: { id: number; letters: Letter[] }[];
}

/** Lines, then words that never break, then letters. */
function split(text: string) {
  let index = 0;
  const lines: Line[] = text.split("\n").map((line, id) => ({
    id,
    words: line.split(" ").map((word, w) => ({
      id: w,
      letters: Array.from(segmenter.segment(word), ({ segment }) => ({
        index: index++,
        text: segment,
      })),
    })),
  }));
  return { lines, count: index };
}

/** From soft color to sharp color, and the color dries into the text's own. */
function bloom(el: HTMLElement, colors: string[], at: number, delay: number) {
  el.animate(
    [
      {
        opacity: 0,
        color: tone(colors, at),
        filter: "blur(0.42em)",
        transform: "translateY(0.16em) scale(1.12)",
      },
      {
        opacity: 1,
        color: tone(colors, at + 0.12),
        filter: "blur(0.16em)",
        offset: 0.38,
      },
      {
        color: tone(colors, at + 0.2),
        filter: "blur(0)",
        transform: "none",
        offset: 0.68,
      },
      {},
    ],
    {
      duration: 1500,
      delay,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      fill: "backwards",
    }
  );
}

/** Wets a dry letter again for a moment. */
function rewet(el: HTMLElement, colors: string[], at: number) {
  el.animate(
    [
      {},
      { color: tone(colors, at), filter: "blur(0.1em)", offset: 0.16 },
      { color: tone(colors, at + 0.15), filter: "blur(0)", offset: 0.5 },
      {},
    ],
    { duration: 1300, easing: "ease-out" }
  );
}

export interface BlurTextProps
  extends Omit<ComponentProps<"h2">, "children" | "ref"> {
  /** The text. A line break in it starts a new line. */
  text?: string;
  /** The element to render. */
  as?: "h1" | "h2" | "h3" | "p";
  /** Colors the letters pass through, from the first letter to the last. */
  colors?: string[];
  /** Milliseconds between one letter and the next. */
  stagger?: number;
  /** Let the pointer bring the color back as it passes over the letters. */
  interactive?: boolean;
  ref?: Ref<HTMLHeadingElement | null>;
}

/**
 * Letters arrive as soft clouds of color, sharpen, and dry into ink. It plays
 * once when the text scrolls into view, and again when the text changes.
 */
export default function BlurText({
  text = "Say it softly,\nthen say it clearly.",
  as: Tag = "h2",
  colors = COLORS,
  stagger = 34,
  interactive = true,
  className,
  onPointerOver,
  ref,
  ...props
}: BlurTextProps) {
  const root = useRef<HTMLHeadingElement>(null);
  const palette = useRef(colors);
  const [shown, setShown] = useState(false);
  const inView = useInView(root, { once: true, amount: 0.4 });
  const reduced = useReducedMotion();
  const { lines, count } = useMemo(() => split(text), [text]);
  useImperativeHandle(ref, () => root.current as HTMLHeadingElement);

  useEffect(() => {
    palette.current = colors;
  }, [colors]);

  const place = useCallback((i: number) => i / Math.max(1, count - 1), [count]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text plays again
  useEffect(() => {
    if (!inView) {
      return;
    }
    const letters = Array.from(
      root.current?.querySelectorAll<HTMLElement>("[data-letter]") ?? []
    );
    letters.forEach((el, i) => {
      if (reduced) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], 300);
      } else {
        bloom(el, palette.current, place(i), i * stagger);
      }
    });
    setShown(true);
    return () => {
      for (const el of letters) {
        for (const animation of el.getAnimations()) {
          animation.cancel();
        }
      }
    };
  }, [inView, reduced, stagger, place, text]);

  const wet = (event: ReactPointerEvent<HTMLHeadingElement>) => {
    onPointerOver?.(event);
    const letter = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-letter]"
    );
    if (!(interactive && letter) || reduced || letter.getAnimations().length) {
      return;
    }
    rewet(letter, colors, place(Number(letter.dataset.letter)));
  };

  return (
    <Tag
      {...props}
      className={cn(
        "text-center font-semibold text-[clamp(2.1rem,9vw,4.9rem)] text-zinc-900 tracking-[-0.05em] dark:text-white",
        className
      )}
      onPointerOver={wet}
      ref={root}
    >
      <span className="sr-only">{text}</span>
      {/* Line height sits here: a text size passed as a class would drop it. */}
      <span
        aria-hidden="true"
        className={cn("block leading-[1.06]", !shown && "opacity-0")}
      >
        {lines.map((line) => (
          <span className="block" key={line.id}>
            {line.words.map((word) => (
              <span key={word.id}>
                {word.id > 0 ? " " : null}
                <span className="inline-block whitespace-nowrap">
                  {word.letters.map((letter) => (
                    <span
                      className="inline-block"
                      data-letter={letter.index}
                      key={letter.index}
                    >
                      {letter.text}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  );
}
