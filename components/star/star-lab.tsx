"use client";

import { useEffect, useState } from "react";
import { announceCopy } from "@/components/copy-toast";
import { MONO } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

/**
 * PROTOTYPE ONLY: delete with the `data-star` block in globals.css before any
 * of this merges. A small switch between the star ask options, so they can be
 * compared on the real pages. `?star=a|b|c|bc|all|off` sets it from the URL,
 * and it is kept for the tab.
 */
const OPTIONS = [
  { value: "", label: "Now", title: "The site as it is today" },
  { value: "a", label: "A", title: "A third key in the hero" },
  { value: "b", label: "B", title: "An ask in the Copied toast" },
  {
    value: "c",
    label: "C",
    title: "A Star button in the header and docs sidebar",
  },
  { value: "b c", label: "B+C", title: "Toast and always-there button" },
  { value: "a b c", label: "All", title: "All three at once" },
] as const;

const FROM_URL: Record<string, string> = {
  off: "",
  now: "",
  a: "a",
  b: "b",
  c: "c",
  bc: "b c",
  all: "a b c",
};

const STORE = "star-lab";

export function StarLab() {
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("star");
    const fromUrl = param === null ? undefined : FROM_URL[param.toLowerCase()];
    setValue(fromUrl ?? window.sessionStorage.getItem(STORE) ?? "");
  }, []);

  useEffect(() => {
    if (value === null) {
      return;
    }
    window.sessionStorage.setItem(STORE, value);
    if (value) {
      document.documentElement.dataset.star = value;
    } else {
      delete document.documentElement.dataset.star;
    }
  }, [value]);

  if (value === null) {
    return null;
  }

  return (
    <div
      className={cn(
        MONO,
        "fixed right-3 bottom-20 z-[90] flex items-center gap-0.5 rounded-full bg-white p-1 text-[11px] text-black/60 shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_6px_16px_-6px_rgb(0_0_0/0.25)] sm:bottom-4 dark:bg-neutral-900 dark:text-white/60 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
      )}
      data-nosnippet
    >
      <span className="px-2 max-sm:hidden">Star ask</span>
      {OPTIONS.map((option) => (
        <button
          aria-pressed={value === option.value}
          className={cn(
            "h-6 rounded-full px-2 transition-colors duration-150 ease-out",
            value === option.value
              ? "bg-black text-white dark:bg-white dark:text-black"
              : "hover:bg-black/[0.06] hover:text-black dark:hover:bg-white/10 dark:hover:text-white"
          )}
          key={option.label}
          onClick={() => setValue(option.value)}
          title={option.title}
          type="button"
        >
          {option.label}
        </button>
      ))}
      {value.includes("b") ? (
        <button
          className="h-6 rounded-full px-2 text-black underline decoration-black/30 underline-offset-2 hover:decoration-black dark:text-white dark:decoration-white/30 dark:hover:decoration-white"
          onClick={() =>
            announceCopy("npx shadcn@latest add @kokonutui/ai-composer")
          }
          title="Show the toast without copying anything"
          type="button"
        >
          Try a copy
        </button>
      ) : null}
    </div>
  );
}
