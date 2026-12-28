"use client";

import { type ReactNode, useState } from "react";

/** Starts a demo over by mounting it again. */
export function Replay({ children }: { children: ReactNode }) {
  const [run, setRun] = useState(0);
  return (
    <>
      <button
        className="absolute top-3 right-3 h-9 rounded-full px-3 font-medium text-[13px] text-zinc-500 outline-none transition-colors duration-150 hover:bg-zinc-200/60 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:text-zinc-400 dark:focus-visible:ring-white/70 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
        onClick={() => setRun(run + 1)}
        type="button"
      >
        Play again
      </button>
      <div className="flex w-full justify-center" key={run}>
        {children}
      </div>
    </>
  );
}
