"use client";

import { useState } from "react";
import CurvedText, { type CurveName } from "@/components/kokonutui/curved-text";
import { cn } from "@/lib/utils";

const SHAPES: CurveName[] = ["arch", "smile", "wave", "rise", "flat"];

/** Docs demo only: the named shapes on a switch, until you bend your own. */
export default function CurvedTextDemo() {
  const [curve, setCurve] = useState<CurveName | number[]>("arch");

  return (
    <div className="flex w-full max-w-[720px] flex-col items-center gap-3">
      <CurvedText curve={curve} onCurveChange={setCurve} />
      <fieldset className="flex rounded-full bg-zinc-100 p-1 dark:bg-zinc-800">
        <legend className="sr-only">Curve</legend>
        {SHAPES.map((name) => (
          <button
            aria-pressed={curve === name}
            className={cn(
              "h-8 rounded-full px-3 font-medium text-[13px] capitalize transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset sm:px-4 dark:focus-visible:ring-white/50",
              curve === name
                ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-zinc-600 dark:text-white"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            )}
            key={name}
            onClick={() => setCurve(name)}
            type="button"
          >
            {name}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
