import { cn } from "@/lib/utils";

/** A five-point star on a 16px grid, shared by the icon and the toast's drawn star. */
export const STAR_PATH =
  "M8 1.9l1.86 3.78 4.17.6-3.02 2.94.72 4.15L8 11.41l-3.73 1.96.72-4.15-3.02-2.94 4.17-.6L8 1.9z";

/**
 * The star in ink, never yellow: an outline that fills when its link (a
 * `group/star`) is pointed at or focused.
 */
export function StarIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={cn(
        "size-4 shrink-0 fill-transparent stroke-current transition-[fill] duration-150 ease-out group-hover/star:fill-current group-focus-visible/star:fill-current",
        className
      )}
      strokeLinejoin="round"
      strokeWidth="1.4"
      viewBox="0 0 16 16"
    >
      <title>Star</title>
      <path d={STAR_PATH} />
    </svg>
  );
}
