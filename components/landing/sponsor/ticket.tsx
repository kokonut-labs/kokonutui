import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import {
  EASE_COLORS,
  FOCUS,
  INK,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { BOOK_URL, MAILTO, PRICE } from "@/components/landing/sponsor/data";
import { CONTACT_EMAIL } from "@/components/layout/legal-page";
import { cn } from "@/lib/utils";

const GROUPS = [
  {
    name: "Placement",
    items: [
      { label: "Homepage, under the hero", value: "Included" },
      { label: "Every component page", value: "100+ pages" },
      { label: "Your pitch on hover", value: "Included" },
    ],
  },
  {
    name: "Reach",
    items: [
      { label: "Visitors a month", value: "50K+" },
      { label: "Page views a month", value: "750K+" },
      { label: "Stars on GitHub", value: "2.4K+" },
    ],
  },
];

const PAPER = "bg-neutral-100 dark:bg-neutral-900";
const FAINT = "text-black/45 dark:text-white/45";
const CODE = "KUI-SPONSOR-001";

/**
 * Bars for the stub's barcode, read off the slot's code so they never
 * change between renders: each character sets a bar's width and the gap
 * after it.
 */
const BARS = (() => {
  const bars: { x: number; width: number }[] = [];
  let x = 0;
  for (const char of CODE.repeat(3)) {
    const code = char.charCodeAt(0);
    const width = 1 + (code % 3);
    bars.push({ x, width });
    x += width + 1 + (Math.floor(code / 4) % 2);
  }
  return { bars, width: x };
})();

function Barcode() {
  return (
    <svg
      aria-hidden
      className="h-9 w-full"
      preserveAspectRatio="none"
      role="presentation"
      viewBox={`0 0 ${BARS.width} 36`}
    >
      {BARS.bars.map((bar) => (
        <rect
          fill="currentColor"
          height="36"
          key={bar.x}
          width={bar.width}
          x={bar.x}
        />
      ))}
    </svg>
  );
}

/** One line of the slip: label, dotted leader, value. */
function Row({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-baseline gap-2">
      <span className="shrink-0 text-black/70 dark:text-white/70">{label}</span>
      <span
        aria-hidden
        className="mb-[3px] flex-1 border-black/20 border-b border-dotted dark:border-white/20"
      />
      <span className="shrink-0 tabular-nums">{value}</span>
    </li>
  );
}

/**
 * Prototype C's slip: a sponsor ticket fed out of a printer slot. The body
 * lists what the slot is and what it reaches; a perforation with a notch on
 * each side divides it from the stub, which holds the total, the book
 * button and a barcode. A red stamp says the one slot is open. On arrival
 * the ticket feeds down out of the slot, then the stamp lands on it.
 */
export function Ticket() {
  return (
    <div className="relative">
      {/* The printer's mouth the ticket feeds out of. */}
      <div className="relative z-10 -mx-3 h-2.5 bg-neutral-900 dark:bg-neutral-700">
        <span className="absolute inset-x-3 bottom-0 h-px bg-white/15" />
      </div>
      <div className="-mx-6 -mt-px overflow-hidden px-6 pb-10">
        <div className="sponsor-feed [filter:drop-shadow(0_1px_0_rgb(0_0_0/0.05))_drop-shadow(0_18px_28px_rgb(0_0_0/0.10))] dark:[filter:none]">
          <div className="relative">
            <div className={cn(PAPER, "px-7 pt-7 pb-2")}>
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "flex items-center gap-2 font-medium text-[14px]",
                    INK
                  )}
                >
                  <Image
                    alt=""
                    className="size-5"
                    height={20}
                    src="/logo.svg"
                    width={20}
                  />
                  Kokonut UI
                </span>
                <span className={cn(MONO, "text-[12px]", FAINT)}>No. 001</span>
              </div>
              <p
                className={cn(
                  "mt-7 font-semibold text-[28px] leading-none tracking-[-0.04em]",
                  INK
                )}
              >
                Sponsor slot
              </p>
              <p className={cn(MONO, "mt-2 text-[12px]", FAINT)}>
                Issued December 2026 · renews monthly
              </p>
              {GROUPS.map((group) => (
                <div className="mt-7" key={group.name}>
                  <p className={cn("mb-2.5 text-[12.5px]", SOFT)}>
                    {group.name}
                  </p>
                  <ul
                    className={cn(
                      MONO,
                      "flex flex-col gap-2 text-[12.5px]",
                      INK
                    )}
                  >
                    {group.items.map((item) => (
                      <Row key={item.label} {...item} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* The perforation, with a notch cut out of each side. */}
            <div
              className={cn(PAPER, "sponsor-perf flex h-10 items-center px-5")}
            >
              <span className="h-px flex-1 border-black/25 border-t border-dashed dark:border-white/25" />
            </div>

            <div className={cn(PAPER, "px-7 pb-7")}>
              <div className="flex items-baseline justify-between">
                <span className={cn("text-[14px]", SOFT)}>Total</span>
                <span
                  className={cn(
                    "font-semibold text-[36px] tracking-[-0.045em]",
                    INK
                  )}
                >
                  {PRICE}
                  <span
                    className={cn(
                      "font-normal text-[14px] tracking-normal",
                      FAINT
                    )}
                  >
                    {" "}
                    / month
                  </span>
                </span>
              </div>
              <a
                className={cn(
                  "mt-5 flex h-12 items-center justify-between bg-[#FF2D55] px-5 font-medium text-[14px] text-white hover:bg-[#E6264B]",
                  EASE_COLORS,
                  FOCUS
                )}
                href={BOOK_URL}
              >
                Book the slot
                <ArrowUpRight aria-hidden className="size-4" />
              </a>
              <a
                className={cn(
                  MONO,
                  "mt-3 block text-center text-[12px] hover:text-black dark:hover:text-white",
                  FAINT,
                  EASE_COLORS,
                  FOCUS
                )}
                href={MAILTO}
              >
                or write to {CONTACT_EMAIL}
              </a>
              <div className="mt-6 text-black/80 dark:text-white/80">
                <Barcode />
                <p
                  className={cn(
                    MONO,
                    "mt-1.5 flex justify-between text-[11px]",
                    FAINT
                  )}
                >
                  <span>{CODE}</span>
                  <span>kokonutui.com/sponsor</span>
                </p>
              </div>
            </div>

            <span
              aria-hidden
              className={cn(
                MONO,
                "sponsor-stamp pointer-events-none absolute top-[262px] right-6 -rotate-[8deg] border-2 border-[#FF2D55] px-2.5 py-1 font-semibold text-[#FF2D55] text-[13px] mix-blend-multiply dark:mix-blend-normal"
              )}
            >
              1 slot open
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
