"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PushActions } from "../home/actions";
import { ProSection } from "../home/pro-section";
import { INK, LINE, SOFT } from "../home/styles";
import { KeptFreeBy } from "../products/kept-free-by";
import { Live, More, Name, PAGE, Pitch, type Shown, TITLE } from "./kit";

interface Gesture extends Shown {
  verb: string;
  done: string;
  /** The part's own color, which the verb takes once you've done it. */
  color: string;
}

const GESTURES: Gesture[] = [
  {
    verb: "Scratch",
    done: "Scratched",
    name: "scratch-card",
    room: 329,
    color: "#7C8494",
  },
  {
    verb: "Pull",
    done: "Pulled",
    name: "pull-cord",
    room: 360,
    color: "#F0A400",
  },
  {
    verb: "Draw",
    done: "Drawn",
    name: "ai-sketch",
    room: 357,
    color: "#2563EB",
  },
  {
    verb: "Break",
    done: "Broken",
    name: "break-glass-button",
    room: 324,
    color: "#E11D2E",
  },
  {
    verb: "Plug",
    done: "Plugged",
    name: "patch-cable",
    room: 306,
    color: "#6D4AFF",
  },
  {
    verb: "Turn",
    done: "Turned",
    name: "detent-dial",
    room: 300,
    color: "#F97316",
  },
  {
    verb: "Tilt",
    done: "Tilted",
    name: "lenticular-card",
    room: 485,
    color: "#DB2777",
  },
  {
    verb: "Pour",
    done: "Poured",
    name: "liquid-slider",
    room: 360,
    color: "#0EA5E9",
  },
  {
    verb: "Tear",
    done: "Torn",
    name: "tear-button",
    room: 220,
    color: "#15803D",
  },
  {
    verb: "Bend",
    done: "Bent",
    name: "curved-text",
    room: 300,
    color: "#D9301A",
  },
];

/**
 * 2. Touch. One gesture a row, its verb as big as the part. Do it and the
 * verb goes into the past tense, in the part's own color, so the page fills
 * with color as you play.
 */
export function Touch() {
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const finish = (verb: string) =>
    setDone((prev) => (prev.has(verb) ? prev : new Set(prev).add(verb)));

  return (
    <div className="overflow-x-clip pb-24">
      <section
        className={cn(
          PAGE,
          "grid gap-x-10 gap-y-8 pt-14 md:pt-24 lg:grid-cols-12"
        )}
      >
        <h1 className={cn(TITLE, "lg:col-span-8 lg:text-[104px]")}>
          UI and AI components you’ll want to touch.
        </h1>
        <div className="flex flex-col items-start justify-end gap-7 lg:col-span-4">
          <Pitch />
          <PushActions align="start" />
        </div>
      </section>

      <ol className="mt-16 md:mt-24">
        {GESTURES.map((gesture, i) => (
          <Row
            done={done.has(gesture.verb)}
            flip={i % 2 === 1}
            gesture={gesture}
            key={gesture.verb}
            onDone={() => finish(gesture.verb)}
          />
        ))}
      </ol>

      <div className={PAGE}>
        <p
          aria-live="polite"
          className={cn("border-t pt-6 text-[15px] tabular-nums", LINE, SOFT)}
        >
          {done.size === GESTURES.length
            ? "That's all ten. You're good at this."
            : `${done.size} of ${GESTURES.length} done`}
        </p>
        <More className="pt-28 md:pt-40" />
        <KeptFreeBy className="mt-14" placement="kept-free-by" />
        <ProSection />
      </div>
    </div>
  );
}

function Row({
  gesture: { verb, done: past, color, ...part },
  flip,
  done,
  onDone,
}: {
  gesture: Gesture;
  flip: boolean;
  done: boolean;
  onDone: () => void;
}) {
  const reduced = useReducedMotion();
  const hand = useRef<HTMLElement>(null);

  // Done when the hand lets go, wherever that is, or on a key.
  useEffect(() => {
    const el = hand.current;
    if (!el || done) {
      return;
    }
    const stop = new AbortController();
    const { signal } = stop;
    el.addEventListener(
      "pointerdown",
      () =>
        window.addEventListener("pointerup", onDone, { once: true, signal }),
      { signal }
    );
    el.addEventListener(
      "keyup",
      (event) => {
        if (event.key !== "Tab") {
          onDone();
        }
      },
      { signal }
    );
    return () => stop.abort();
  }, [done, onDone]);

  return (
    <li className={cn("border-t", LINE)}>
      <div
        className={cn(
          PAGE,
          "grid items-center gap-x-10 gap-y-8 py-12 md:grid-cols-12 md:py-20"
        )}
      >
        <h2
          className={cn(
            "relative select-none font-semibold text-[clamp(72px,13vw,184px)] leading-[0.9] tracking-[-0.07em] md:col-span-7",
            INK,
            flip && "md:order-2 md:text-right"
          )}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              className="inline-block pb-[0.12em]"
              exit={{
                opacity: 0,
                y: reduced ? 0 : "-0.25em",
                filter: "blur(8px)",
              }}
              initial={{
                opacity: 0,
                y: reduced ? 0 : "0.3em",
                filter: "blur(8px)",
              }}
              key={done ? past : verb}
              style={done ? { color } : undefined}
              transition={{ type: "spring", duration: 0.5, bounce: 0.12 }}
            >
              {done ? past : verb}
            </motion.span>
          </AnimatePresence>
        </h2>
        <figure className="min-w-0 md:col-span-5" ref={hand}>
          <Live {...part} />
          <Name
            className="mt-6 justify-center text-black dark:text-white"
            name={part.name}
          />
        </figure>
      </div>
    </li>
  );
}
