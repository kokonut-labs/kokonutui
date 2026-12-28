"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PushActions } from "../home/actions";
import { ProSection } from "../home/pro-section";
import { MONO, SOFT } from "../home/styles";
import { KeptFreeBy } from "../products/kept-free-by";
import { Live, More, Name, PAGE, Pitch, type Shown, TITLE } from "./kit";

interface Size {
  /** Widest the row gets (px); the last one has no limit. */
  width?: number;
  columns: string;
  parts: Shown[];
}

const SIZES: Size[] = [
  {
    width: 620,
    columns: "grid-cols-2 sm:grid-cols-3",
    parts: [
      { name: "copy-button", room: 48 },
      { name: "open-in-ai-button", room: 48 },
      { name: "avatar-group", room: 48 },
    ],
  },
  {
    width: 760,
    columns: "sm:grid-cols-2",
    parts: [
      { name: "progress-bar", room: 163 },
      { name: "otp-input", room: 163 },
    ],
  },
  {
    width: 1040,
    columns: "md:grid-cols-3",
    parts: [
      { name: "event-card", room: 222 },
      { name: "download-progress", room: 222 },
      { name: "star-rating", room: 222 },
    ],
  },
  {
    width: 1140,
    columns: "md:grid-cols-3",
    parts: [
      { name: "ai-music", room: 457 },
      { name: "color-palette", room: 457 },
      { name: "ai-voice-agent", room: 457 },
    ],
  },
  {
    width: 1200,
    columns: "md:grid-cols-3",
    parts: [
      { name: "product-card", room: 569 },
      { name: "event-calendar", room: 569 },
      { name: "notification-center", room: 569 },
    ],
  },
  {
    width: 1256,
    columns: "lg:grid-cols-2",
    parts: [
      { name: "sankey-chart", room: 518 },
      { name: "pricing-table", room: 518 },
    ],
  },
  {
    width: 1600,
    columns: "",
    parts: [{ name: "kanban-board", room: 536 }],
  },
  { columns: "", parts: [{ name: "3d-marquee", room: 430 }] },
];

/**
 * 4. Sizes. The smallest parts first, then bigger ones, and the page widens
 * with them until the last one runs off both edges. Every measure is read off
 * the running part, so it moves when the part does.
 */
export function Sizes() {
  return (
    <div className="overflow-x-clip pb-24">
      <section
        className={cn(
          PAGE,
          "flex flex-col items-center pt-14 text-center md:pt-24"
        )}
      >
        <h1 className={cn(TITLE, "max-w-[960px] lg:text-[88px]")}>
          UI and AI components, from a button to a whole board.
        </h1>
        <Pitch className="mt-7" />
        <div className="mt-8">
          <PushActions />
        </div>
      </section>

      <div className="mt-24 flex flex-col items-center gap-24 md:mt-32 md:gap-36">
        {SIZES.map((size) => (
          <section
            className={cn("w-full", size.width && "px-5 sm:px-8")}
            key={size.parts[0].name}
          >
            <div className="mx-auto" style={{ maxWidth: size.width }}>
              <Rule />
              <div
                className={cn(
                  "mt-10 grid grid-cols-1 items-end gap-x-8 gap-y-14",
                  size.columns
                )}
              >
                {size.parts.map((part) => (
                  <Measured key={part.name} padded={!size.width} part={part} />
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      <div className={PAGE}>
        <More
          className="pt-32 md:pt-48"
          title="Every size, in every category."
        />
        <KeptFreeBy className="mt-14" placement="kept-free-by" />
        <ProSection />
      </div>
    </div>
  );
}

const TICK = "h-2.5 w-px shrink-0 bg-black/35 dark:bg-white/40";
const RULE = "h-px flex-1 bg-black/20 dark:bg-white/25";

/** A drafting line the width of its row, with the width written on it. */
function Rule() {
  const ref = useRef<HTMLDivElement>(null);
  const width = useSize(ref)?.width;
  return (
    <div aria-hidden className="flex items-center" ref={ref}>
      <span className={TICK} />
      <span className={RULE} />
      <span className={cn(MONO, "min-w-[84px] text-center text-[12px]", SOFT)}>
        {width ? `${width} px` : ""}
      </span>
      <span className={RULE} />
      <span className={TICK} />
    </div>
  );
}

function Measured({ part, padded }: { part: Shown; padded: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useSize(ref, "[data-part] > *");
  return (
    <figure className="min-w-0 text-black dark:text-white">
      <div ref={ref}>
        <Live {...part} />
      </div>
      <Name className={cn("mt-6", padded && "px-5 sm:px-8")} name={part.name}>
        <span
          aria-hidden
          className={cn(MONO, "whitespace-nowrap text-[12px] opacity-60")}
        >
          {size ? `${size.width} × ${size.height}` : ""}
        </span>
      </Name>
    </figure>
  );
}

/** The size of `ref`, or of the first `inner` match in it once it's there. */
function useSize(ref: React.RefObject<HTMLElement | null>, inner?: string) {
  const [size, setSize] = useState<{ width: number; height: number }>();
  useEffect(() => {
    const box = ref.current;
    if (!box) {
      return;
    }
    const read = (el: Element) => {
      const { offsetWidth, offsetHeight } = el as HTMLElement;
      if (offsetWidth > 1) {
        setSize({ width: offsetWidth, height: offsetHeight });
      }
    };
    const sizes = new ResizeObserver(([entry]) => read(entry.target));
    if (!inner) {
      sizes.observe(box);
      return () => sizes.disconnect();
    }
    // The part loads later, so wait for it to appear.
    const find = () => {
      const el = box.querySelector(inner);
      if (el) {
        sizes.observe(el);
        arrivals.disconnect();
      }
    };
    const arrivals = new MutationObserver(find);
    arrivals.observe(box, { childList: true, subtree: true });
    find();
    return () => {
      sizes.disconnect();
      arrivals.disconnect();
    };
  }, [ref, inner]);
  return size;
}
