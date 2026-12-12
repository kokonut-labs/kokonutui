import { CELL, GRID, INK, LINE, SOFT } from "@/components/landing/home/styles";
import { PLACES } from "@/components/landing/sponsor/sketches";
import { cn } from "@/lib/utils";

/**
 * The two places the line shows, drawn. Pointing at one stretches the red
 * slot in its drawing, so the eye lands where a sponsor would be.
 */
export function Placements({ className }: { className?: string }) {
  return (
    <ul
      className={cn(
        "grid grid-cols-1 border sm:grid-cols-2",
        GRID,
        LINE,
        className
      )}
    >
      {PLACES.map(({ name, where, Sketch }) => (
        <li className={cn("group flex flex-col", CELL)} key={name}>
          <div aria-hidden className="h-[150px]">
            <Sketch />
          </div>
          <div className={cn("border-t px-4 py-3", LINE)}>
            <p className={cn("font-medium text-[13.5px]", INK)}>{name}</p>
            <p className={cn("mt-0.5 text-[12.5px] leading-snug", SOFT)}>
              {where}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
