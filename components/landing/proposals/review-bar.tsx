import Link from "next/link";
import { cn } from "@/lib/utils";
import { EASE_COLORS, FOCUS, SOFT } from "../home/styles";
import { ARCHES, type ArchId, PROPOSALS, type ProposalId } from "./ids";

/**
 * Only for choosing: moves between the Arch's sets, then the other proposals
 * and today's homepage.
 */
export function ReviewBar({ current }: { current: ArchId | ProposalId }) {
  const item = (active: boolean) =>
    cn(
      "shrink-0 rounded-md px-2 py-1 hover:text-black dark:hover:text-white",
      active &&
        "bg-black/[0.06] text-black dark:bg-white/[0.1] dark:text-white",
      EASE_COLORS,
      FOCUS
    );
  const link = ({ id, label }: { id: ArchId | ProposalId; label: string }) => (
    <Link
      aria-current={id === current ? "page" : undefined}
      className={item(id === current)}
      href={`/landing/${id}`}
      key={id}
    >
      {label}
    </Link>
  );
  return (
    <nav
      aria-label="Homepage proposals"
      className={cn(
        "relative z-10 flex items-center gap-1 overflow-x-auto bg-white px-4 pb-2 text-[13px] [scrollbar-width:none] lg:px-6 dark:bg-black",
        SOFT
      )}
    >
      <span className="shrink-0 pr-1 max-sm:hidden">Arch</span>
      {ARCHES.map(link)}
      <span
        aria-hidden
        className="mx-2 h-3.5 w-px shrink-0 bg-black/15 dark:bg-white/20"
      />
      {PROPOSALS.map(link)}
      <Link className={item(false)} href="/">
        Current
      </Link>
    </nav>
  );
}
