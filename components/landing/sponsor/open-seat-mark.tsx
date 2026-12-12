import { cn } from "@/lib/utils";

/**
 * The open sponsor seat: a small rounded, dotted red square where a logo would sit,
 * inside the same 16px box as the other marks so the names stay aligned. Inside
 * a `group/seat` it turns a quarter on hover, so the dots seem to walk round.
 */
export function OpenSeatMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-4 shrink-0 items-center justify-center",
        className
      )}
    >
      <span className="size-3.5 rounded-[4px] border-[#FF2D55] border-[1.5px] border-dotted transition-[rotate] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/seat:rotate-90 group-focus-visible/seat:rotate-90 motion-reduce:transition-none" />
    </span>
  );
}
