"use client";

import { useEffect, useRef, useState } from "react";
import CommandButton from "@/components/kokonutui/command-button";

/**
 * Docs demo only: a line below the buttons names a key to press, then says
 * what it did.
 */
export default function CommandButtonDemo() {
  const [last, setLast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const say = (text: string) => () => {
    setLast(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLast(""), 1800);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <CommandButton global={false} onClick={say("Search opened")} />
        <CommandButton onClick={say("New issue started")} shortcut="c">
          New issue
        </CommandButton>
        <CommandButton onClick={say("New project created")} shortcut="shift+n">
          New project
        </CommandButton>
      </div>
      <div className="grid h-8 place-items-center text-[13px]">
        <output className="font-medium text-emerald-700 dark:text-emerald-400">
          {last}
        </output>
        {last ? null : (
          <p className="text-zinc-500 dark:text-zinc-400">
            <span className="pointer-coarse:hidden">
              Press{" "}
              <kbd className="mx-1 inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-zinc-200 bg-white px-1.5 font-medium font-sans text-[11px] text-zinc-600 leading-none shadow-[0_2px_0_0_var(--color-zinc-200)] dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300 dark:shadow-[0_2px_0_0_var(--color-zinc-950)]">
                C
              </kbd>{" "}
              to try a shortcut
            </span>
            <span className="pointer-coarse:inline hidden">
              Tap one to try it
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
