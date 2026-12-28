import Link from "next/link";
import { cn } from "@/lib/utils";
import { EASE_COLORS, FOCUS, SOFT } from "../home/styles";
import { PROPOSALS, type ProposalId } from "./ids";

/** Only for choosing: moves between the proposals and today's homepage. */
export function ReviewBar({ current }: { current: ProposalId }) {
  const item = (active: boolean) =>
    cn(
      "shrink-0 rounded-md px-2 py-1 hover:text-black dark:hover:text-white",
      active &&
        "bg-black/[0.06] text-black dark:bg-white/[0.1] dark:text-white",
      EASE_COLORS,
      FOCUS
    );
  return (
    <nav
      aria-label="Homepage proposals"
      className={cn(
        "relative z-10 flex items-center gap-1 overflow-x-auto bg-white px-4 pb-2 text-[13px] [scrollbar-width:none] lg:px-6 dark:bg-black",
        SOFT
      )}
    >
      {PROPOSALS.map(({ id, label }, i) => (
        <Link
          aria-current={id === current ? "page" : undefined}
          className={item(id === current)}
          href={`/landing/${id}`}
          key={id}
        >
          {i + 1}. {label}
        </Link>
      ))}
      <Link className={item(false)} href="/">
        Current
      </Link>
    </nav>
  );
}
