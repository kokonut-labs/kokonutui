"use client";

import {
  type MotionValue,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PushActions } from "../home/actions";
import { ProSection } from "../home/pro-section";
import { INK } from "../home/styles";
import { KeptFreeBy } from "../products/kept-free-by";
import { ARCH_SETS, type ArchPart } from "./arch-sets";
import type { ArchId } from "./ids";
import { Live, More, Name, PAGE, Pitch, TITLE } from "./kit";

interface Column {
  /** Where it starts (px): the outer columns stand beside the headline. */
  top: number;
  /** How far it drifts up over the page's scroll (px). */
  drift: number;
  /** Leads the page where the columns stack, on phones and tablets. */
  first?: boolean;
}

const COLUMNS: Column[] = [
  { top: 0, drift: 260 },
  { top: 456, drift: 120 },
  { top: 536, drift: 0, first: true },
  { top: 456, drift: 120 },
  { top: 0, drift: 260 },
];

/**
 * The Arch. The wall comes up on both sides of the headline and closes under
 * it, edge to edge, so the first screen is already full of parts. Scrolling
 * moves the outer columns faster than the middle, and nothing moves by
 * itself.
 */
export function Arch({ set }: { set: ArchId }) {
  const wall = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: wall,
    offset: ["start start", "end end"],
  });
  const wide = useWide();

  return (
    <div className="overflow-x-clip pb-24">
      <div className="relative" ref={wall}>
        <section className="relative z-10 mx-auto flex max-w-[760px] flex-col items-center px-5 pt-14 text-center lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:max-w-[700px] lg:px-0 lg:*:pointer-events-auto">
          <h1
            className={cn(TITLE, "text-[clamp(40px,8vw,68px)] leading-[0.96]")}
          >
            UI and AI components for building apps.
          </h1>
          <Pitch className="mt-6" />
          <div className="mt-8">
            <PushActions />
          </div>
          {/* In the opening of the arch, so it's seen without scrolling. */}
          <KeptFreeBy className="mt-9" placement="kept-free-by" />
        </section>

        <div
          className={cn(
            "mt-10 grid grid-cols-1 gap-x-7 gap-y-14 px-5 sm:grid-cols-2 sm:px-8",
            "lg:mt-0 lg:flex lg:justify-center lg:px-0 lg:pt-6"
          )}
        >
          {ARCH_SETS[set].map((parts, i) => (
            <Drift
              column={COLUMNS[i]}
              key={parts[0].name}
              parts={parts}
              progress={scrollYProgress}
              still={!wide}
            />
          ))}
        </div>
      </div>

      <div className={PAGE}>
        {/* The outer columns drift up past the wall's end, which already leaves
            the room. Without the drift it takes its own. */}
        <More className="pt-28 lg:pt-4 motion-reduce:lg:pt-28" />
        <ProSection />
      </div>
    </div>
  );
}

function Drift({
  column: { top, drift, first },
  parts,
  progress,
  still,
}: {
  column: Column;
  parts: ArchPart[];
  progress: MotionValue<number>;
  still: boolean;
}) {
  const reduced = useReducedMotion();
  const y = useTransform(progress, [0, 1], [0, -drift]);
  return (
    <motion.div
      className={cn(
        "max-lg:!mt-0 flex min-w-0 flex-col gap-12 lg:w-[clamp(316px,21vw,380px)] lg:shrink-0",
        "sm:max-lg:last:col-span-2 sm:max-lg:last:grid sm:max-lg:last:grid-cols-2 sm:max-lg:last:gap-x-7",
        first && "max-lg:order-first"
      )}
      style={{ marginTop: top, y: still || reduced ? 0 : y }}
    >
      {parts.map(({ desktop, ...part }) => (
        <figure className={cn(INK, desktop && "max-lg:hidden")} key={part.name}>
          <Live {...part} />
          <Name className="mt-4" name={part.name} />
        </figure>
      ))}
    </motion.div>
  );
}

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const read = () => setWide(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return wide;
}
