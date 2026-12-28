"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

/** For this page only, to compare both themes quickly. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      aria-label="Switch between light and dark"
      className="flex size-10 items-center justify-center rounded-xl text-zinc-600 outline-none transition-colors duration-150 hover:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-300 dark:hover:bg-zinc-800"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      type="button"
    >
      <Sun aria-hidden="true" className="hidden size-[18px] dark:block" />
      <Moon aria-hidden="true" className="size-[18px] dark:hidden" />
    </button>
  );
}
