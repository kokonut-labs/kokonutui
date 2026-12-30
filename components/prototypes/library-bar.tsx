"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MONO } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

const LAYOUTS = [
  { id: "a", name: "A · Mixed" },
  { id: "b", name: "B · Two shelves" },
  { id: "c", name: "C · One library" },
];

/** Switches layout and keeps the page you're on. Prototype only. */
export function LibraryBar() {
  const pathname = usePathname();
  const segments = pathname.split("/");
  // ["", "prototypes", "library", variant, ...rest]
  const current = segments[3];
  const rest = segments.slice(4).join("/");

  return (
    <nav
      aria-label="Prototype layouts"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-black/10 bg-white/95 p-1 shadow-sm backdrop-blur dark:border-white/15 dark:bg-neutral-900/95"
    >
      <span
        className={cn(
          MONO,
          "hidden px-2.5 text-[11px] text-black/50 sm:inline dark:text-white/50"
        )}
      >
        Prototype
      </span>
      {LAYOUTS.map((layout) => (
        <Link
          aria-current={layout.id === current ? "page" : undefined}
          className={cn(
            "whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] transition-colors",
            layout.id === current
              ? "bg-black text-white dark:bg-white dark:text-black"
              : "text-black/65 hover:bg-black/5 hover:text-black dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white"
          )}
          href={`/prototypes/library/${layout.id}${rest ? `/${rest}` : ""}`}
          key={layout.id}
        >
          {layout.name}
        </Link>
      ))}
    </nav>
  );
}
