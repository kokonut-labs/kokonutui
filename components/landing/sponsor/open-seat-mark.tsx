import { cn } from "@/lib/utils";

/**
 * The open sponsor seat: a small rounded, dotted red square where a logo would sit,
 * inside the same 16px box as the other marks so the names stay aligned.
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
      <span className="size-3.5 rounded-[4px] border-[#FF2D55] border-[1.5px] border-dotted" />
    </span>
  );
}
