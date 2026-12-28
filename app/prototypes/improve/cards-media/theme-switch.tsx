"use client";

import { useTheme } from "next-themes";
import { EASE_COLORS, FOCUS, LINE } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      className={cn(
        "h-9 shrink-0 border px-3.5 text-[13px] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]",
        LINE,
        EASE_COLORS,
        FOCUS
      )}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      type="button"
    >
      Light / dark
    </button>
  );
}
