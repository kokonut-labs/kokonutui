"use client";

import { type ReactNode, useState } from "react";
import { EASE_COLORS, FOCUS } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

export interface Look {
  /** What the button says, which is also the `variant` to pass. */
  name: string;
  demo: ReactNode;
}

/** Docs only: one demo at a time, for a component that comes in two looks. */
export function LookSwitch({ looks }: { looks: Look[] }) {
  const [at, setAt] = useState(0);
  return (
    <div className="flex w-full flex-col gap-8 self-stretch">
      <div className="flex justify-center gap-1">
        {looks.map(({ name }, i) => (
          <button
            aria-pressed={i === at}
            className={cn(
              "h-10 rounded-full px-4 text-[14px] text-zinc-600 capitalize hover:bg-zinc-100 aria-pressed:bg-zinc-100 aria-pressed:text-zinc-900 dark:text-zinc-400 dark:aria-pressed:bg-white/10 dark:aria-pressed:text-zinc-50 dark:hover:bg-white/10",
              EASE_COLORS,
              FOCUS
            )}
            key={name}
            onClick={() => setAt(i)}
            type="button"
          >
            {name}
          </button>
        ))}
      </div>
      <div className="flex justify-center" key={looks[at].name}>
        {looks[at].demo}
      </div>
    </div>
  );
}
