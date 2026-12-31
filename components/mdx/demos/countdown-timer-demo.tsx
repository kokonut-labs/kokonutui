"use client";

import { useState } from "react";
import CountdownTimer from "@/components/kokonutui/countdown-timer";
import { cn } from "@/lib/utils";

const JUMPS = [
  { label: "2 days", seconds: 2 * 86_400 + 7 * 3600 + 24 * 60 + 9 },
  { label: "3 hours", seconds: 3 * 3600 + 41 * 60 + 12 },
  { label: "1 minute", seconds: 64 },
  { label: "10 seconds", seconds: 11 },
];

/** Docs demo only: skips ahead, so nobody has to wait two days. */
export default function CountdownTimerDemo() {
  const [jump, setJump] = useState(0);
  const [to, setTo] = useState<number>();

  return (
    <div className="flex w-full flex-col items-center px-3">
      <CountdownTimer to={to} />
      <fieldset className="flex rounded-full bg-zinc-100 p-1 dark:bg-zinc-800">
        <legend className="sr-only">Skip to</legend>
        {JUMPS.map(({ label, seconds }, i) => (
          <button
            aria-pressed={jump === i}
            className={cn(
              "h-8 whitespace-nowrap rounded-full px-2.5 font-medium text-[12.5px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset sm:px-4 sm:text-[13px] dark:focus-visible:ring-white/50",
              jump === i
                ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-zinc-600 dark:text-white"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            )}
            key={label}
            onClick={() => {
              setJump(i);
              setTo(Date.now() + seconds * 1000);
            }}
            type="button"
          >
            {label}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
