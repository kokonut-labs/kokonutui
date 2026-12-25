"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { GROUPS } from "./options";

const LETTERS = ["A", "B", "C"];

function Group({
  group,
  only,
}: {
  group: (typeof GROUPS)[number];
  only?: number;
}) {
  const [at, setAt] = useState(only ?? 0);
  const option = group.options[at];
  return (
    <section
      className="border-black/10 border-t py-14 sm:py-20 dark:border-white/15"
      id={group.id}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-1">
        <div>
          <h2 className="font-semibold text-[26px] tracking-[-0.03em]">
            {group.name}
          </h2>
          <p className="mt-1.5 max-w-[56ch] text-[15px] text-zinc-600 dark:text-zinc-400">
            {option.note}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {group.options.map((o, i) => (
            <button
              aria-pressed={at === i}
              className={cn(
                "h-9 rounded-full px-4 font-medium text-[13.5px] transition-colors duration-150",
                at === i
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              )}
              key={o.name}
              onClick={() => setAt(i)}
              type="button"
            >
              {LETTERS[i]} {o.name}
            </button>
          ))}
        </div>
      </div>
      <div
        className="mt-7 flex min-h-[540px] items-center justify-center overflow-hidden rounded-[32px] border border-black/10 bg-white py-8 dark:border-white/15 dark:bg-black"
        data-stage
      >
        <option.Demo key={option.name} />
      </div>
    </section>
  );
}

export function Compare({ only }: { only?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (only) {
    const [id, letter] = only.split("--");
    const group = GROUPS.find((g) => g.id === id);
    return group ? (
      <main className="mx-auto max-w-[980px] px-4">
        <Group group={group} only={LETTERS.indexOf(letter?.toUpperCase())} />
      </main>
    ) : null;
  }
  return (
    <main className="mx-auto max-w-[980px] px-4 pb-24 text-zinc-900 dark:text-white">
      <header className="flex flex-wrap items-center justify-between gap-4 py-8">
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-zinc-600 dark:text-zinc-400">
          {GROUPS.map((g) => (
            <a
              className="hover:text-zinc-900 dark:hover:text-white"
              href={`#${g.id}`}
              key={g.id}
            >
              {g.name}
            </a>
          ))}
        </nav>
        <button
          className="h-9 rounded-full bg-zinc-100 px-4 font-medium text-[13.5px] dark:bg-zinc-800"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          type="button"
        >
          {mounted && resolvedTheme === "dark" ? "Light" : "Dark"}
        </button>
      </header>
      {GROUPS.map((group) => (
        <Group group={group} key={group.id} />
      ))}
    </main>
  );
}
