"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import NumberTicker from "@/components/kokonutui/number-ticker";

const BUTTON =
  "relative inline-flex size-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-800 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-200/80 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset dark:bg-zinc-800 dark:text-zinc-100 dark:focus-visible:ring-white/50 dark:hover:bg-zinc-700";

/** Docs demo only: readers come and go until you take over with the buttons. */
export default function NumberTickerDemo() {
  const [value, setValue] = useState(1284);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched) {
      return;
    }
    const timer = setInterval(
      () =>
        setValue((v) =>
          Math.max(900, v + Math.round((Math.random() - 0.35) * 24))
        ),
      2200
    );
    return () => clearInterval(timer);
  }, [touched]);

  const bump = (by: number) => {
    setTouched(true);
    setValue((v) => Math.max(0, v + by));
  };

  return (
    <div className="w-full max-w-[520px] px-3">
      <NumberTicker value={value} />
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="text-[14px] text-zinc-500 dark:text-zinc-400">
          people reading right now
        </p>
        <div className="flex gap-1.5">
          <button
            aria-label="37 leave"
            className={BUTTON}
            onClick={() => bump(-37)}
            type="button"
          >
            <Minus aria-hidden className="size-4" />
          </button>
          <button
            aria-label="112 join"
            className={BUTTON}
            onClick={() => bump(112)}
            type="button"
          >
            <Plus aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
