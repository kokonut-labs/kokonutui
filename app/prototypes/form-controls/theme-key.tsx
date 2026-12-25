"use client";

import { useTheme } from "next-themes";

export function ThemeKey() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      className="ml-auto whitespace-nowrap hover:text-zinc-900 dark:hover:text-zinc-50"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      type="button"
    >
      Light / dark
    </button>
  );
}
