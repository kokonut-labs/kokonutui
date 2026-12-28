"use client";

import { useEffect, useRef, useState } from "react";
import { EASE_COLORS, FOCUS, META } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";
import DatePicker from "./date-picker";
import Loader, { type LoaderProps, type LoaderVariant } from "./loader";

const VARIANTS: LoaderVariant[] = [
  "ripple",
  "wave",
  "orbit",
  "spiral",
  "rain",
  "snake",
];

/** The loader with its six patterns, and a way to end the wait. */
export function LoaderDemo() {
  const [variant, setVariant] = useState<LoaderVariant>("ripple");
  const [status, setStatus] = useState<LoaderProps["status"]>("loading");
  const timer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const end = (next: LoaderProps["status"]) => {
    window.clearTimeout(timer.current);
    setStatus(next);
    timer.current = window.setTimeout(() => setStatus("loading"), 2600);
  };

  return (
    <div className="flex w-full flex-col items-center gap-12">
      <Loader size="lg" status={status} variant={variant} />
      <div className="flex flex-col items-center gap-5">
        <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
          {VARIANTS.map((name) => (
            <button
              aria-pressed={name === variant}
              className={cn(
                "flex w-[72px] flex-col items-center gap-2.5 rounded-2xl pt-4 pb-2.5 text-[13px] text-zinc-600 hover:bg-zinc-100 aria-pressed:bg-zinc-100 aria-pressed:text-zinc-900 dark:text-zinc-400 dark:aria-pressed:bg-white/10 dark:aria-pressed:text-zinc-50 dark:hover:bg-white/10",
                EASE_COLORS,
                FOCUS
              )}
              key={name}
              onClick={() => {
                window.clearTimeout(timer.current);
                setStatus("loading");
                setVariant(name);
              }}
              type="button"
            >
              <Loader size="sm" title="" variant={name} />
              <span className="capitalize">{name}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-5">
          {(["done", "error"] as const).map((next) => (
            <button
              className={cn(
                META,
                "min-h-10 px-1 hover:text-black dark:hover:text-white",
                EASE_COLORS,
                FOCUS
              )}
              key={next}
              onClick={() => end(next)}
              type="button"
            >
              {next === "done" ? "Finish it" : "Make it fail"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Opens by itself with a day picked once it is fully on screen, so the
 * calendar shows without a click, and folds away when it leaves.
 */
export function DatePickerDemo() {
  const [value, setValue] = useState<string | null>(null);
  const [inView, setInView] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const day = new Date();
    day.setDate(day.getDate() + 9);
    setValue(
      [
        day.getFullYear(),
        String(day.getMonth() + 1).padStart(2, "0"),
        String(day.getDate()).padStart(2, "0"),
      ].join("-")
    );
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio > 0.97),
      { threshold: [0, 0.97, 1] }
    );
    if (stage.current) {
      observer.observe(stage.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="flex h-[480px] w-full items-start justify-center"
      ref={stage}
    >
      <DatePicker
        defaultOpen={inView}
        key={String(inView)}
        onValueChange={setValue}
        value={value}
      />
    </div>
  );
}
