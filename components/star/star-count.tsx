import { getGithubStars } from "@/lib/github-stars";
import { cn } from "@/lib/utils";

const EXACT = new Intl.NumberFormat("en");

/** The grey chip the count sits in on a push key, the size of the ⌘ K keys. */
export const STAR_CHIP =
  "h-5 rounded-[5px] bg-neutral-100 px-1.5 font-normal text-[11px] text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400";

interface Cell {
  now: string;
  next?: string;
}

/** Splits the count into still runs and the digits that change at +1. */
function cellsOf(now: string, next: string): Cell[] {
  if (now.length !== next.length) {
    return [{ now, next }];
  }
  const cells: Cell[] = [];
  for (let i = 0; i < now.length; i += 1) {
    const last = cells.at(-1);
    if (now[i] !== next[i]) {
      cells.push({ now: now[i], next: next[i] });
    } else if (last && last.next === undefined) {
      last.now += now[i];
    } else {
      cells.push({ now: now[i] });
    }
  }
  return cells;
}

/**
 * The exact star count. Inside a `group/star` link, pointing at the link
 * rolls the digits that would change up to the count plus one: what the
 * number becomes with your star. CSS only, so it renders on the server; it
 * renders nothing when GitHub doesn't answer.
 */
export async function StarCount({ className }: { className?: string }) {
  const stars = await getGithubStars();
  if (stars === null) {
    return null;
  }
  const now = EXACT.format(stars);
  const cells = cellsOf(now, EXACT.format(stars + 1));

  return (
    <span
      className={cn(
        "inline-flex items-center tabular-nums leading-[1.2] tracking-normal",
        className
      )}
    >
      <span className="sr-only">{now} stars</span>
      <span aria-hidden className="inline-flex">
        {cells.map((cell, i) =>
          cell.next === undefined ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: the cells never reorder
            <span key={i}>{cell.now}</span>
          ) : (
            <span
              className="inline-flex h-[1.2em] overflow-hidden"
              // biome-ignore lint/suspicious/noArrayIndexKey: the cells never reorder
              key={i}
            >
              <span className="flex flex-col transition-[translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/star:-translate-y-[1.2em] group-focus-visible/star:-translate-y-[1.2em] motion-reduce:transition-none">
                <span className="h-[1.2em]">{cell.now}</span>
                <span className="h-[1.2em]">{cell.next}</span>
              </span>
            </span>
          )
        )}
      </span>
    </span>
  );
}
