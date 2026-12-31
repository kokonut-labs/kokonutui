import { LINE } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

/** Placeholder ink for the drawn pages: headlines, text, sidebar rows. */
const SKETCH = "bg-black/[0.08] dark:bg-white/[0.12]";
const MARK = "h-1 w-5 bg-black/70 dark:bg-white/80";

/**
 * The sponsor line in miniature: label, two marks, and the open slot in red,
 * the one place on the drawing a sponsor would be.
 */
function SketchLine({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <span className={cn("h-1 w-5", SKETCH)} />
      <span className="size-1.5 bg-[#3BB44B]" />
      <span className={MARK} />
      <span className="size-1.5 bg-[#1D9BF0]" />
      <span className={MARK} />
      <span className="size-1.5 bg-[#FF2D55]" />
      {/* Grows when its card is pointed at: this is where you'd be. */}
      <span className="h-1 w-5 origin-left bg-[#FF2D55] transition-[scale] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-x-[1.8]" />
    </div>
  );
}

function SketchDemo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "block border bg-black/[0.02] dark:bg-white/[0.03]",
        LINE,
        className
      )}
    />
  );
}

/** The homepage, drawn: the line under the headline, components around it. */
export function HomeSketch() {
  return (
    <div className="grid h-full grid-cols-[1fr_3fr_1fr] gap-1.5 px-5 pt-5 pb-4">
      <SketchDemo />
      <div className="flex flex-col items-center gap-2">
        <span className={cn("mt-1 h-2 w-4/5", SKETCH)} />
        <span className={cn("h-2 w-3/5", SKETCH)} />
        <SketchLine className="mt-1.5" />
        <div className="mt-1.5 grid w-full flex-1 grid-cols-3 gap-1.5">
          <SketchDemo />
          <SketchDemo />
          <SketchDemo />
        </div>
      </div>
      <SketchDemo />
    </div>
  );
}

/** A component page, drawn: sidebar, title, demo, text, the line at the end. */
export function DocsSketch() {
  return (
    <div className="grid h-full grid-cols-[1fr_3fr] gap-4 px-5 pt-5 pb-4">
      <div className="flex flex-col gap-2">
        {[70, 55, 80, 45, 65, 50].map((width) => (
          <span
            className={cn("h-1", SKETCH)}
            key={width}
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <span className={cn("h-2.5 w-1/2", SKETCH)} />
        <SketchDemo className="mt-1 flex-1" />
        <span className={cn("h-1 w-full", SKETCH)} />
        <span className={cn("h-1 w-4/5", SKETCH)} />
        <div className={cn("mt-2 border-t pt-2.5", LINE)}>
          <SketchLine />
        </div>
      </div>
    </div>
  );
}

export const PLACES = [
  {
    name: "Homepage",
    where: "Under the headline, with live components around it",
    Sketch: HomeSketch,
  },
  {
    name: "Every component page",
    where: "At the end, where readers finish and copy the code",
    Sketch: DocsSketch,
  },
];
