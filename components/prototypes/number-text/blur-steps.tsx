"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Pill, prefersReduced, SOLID } from "./shared";

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

/**
 * Text that changes through a blur. Letters leave the way you are heading and
 * the next line comes in behind them, starting from the side it enters on.
 */
export function BlurSwap({
  children: text,
  direction = 1,
  by = "letter",
  className,
}: {
  children: string;
  /** 1 going forward, -1 going back. */
  direction?: 1 | -1;
  by?: "letter" | "word";
  className?: string;
}) {
  const live = useRef<HTMLSpanElement>(null);
  const before = useRef(text);

  useLayoutEffect(() => {
    const el = live.current;
    if (!el || before.current === text) {
      return;
    }
    before.current = text;
    if (prefersReduced()) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], 200);
      return;
    }
    const parts = Array.from(el.querySelectorAll<HTMLElement>("[data-l]"));
    const move = by === "letter" ? 0.45 : 0.9;
    parts.forEach((part, i) => {
      const order = direction === 1 ? i : parts.length - 1 - i;
      part.animate(
        [
          {
            opacity: 0,
            filter: "blur(0.32em)",
            transform: `translateX(${direction * move}em)`,
          },
          { opacity: 1, filter: "blur(0)", transform: "none" },
        ],
        {
          duration: 520,
          delay: 60 + Math.min(260, order * (by === "letter" ? 14 : 12)),
          easing: EASE,
          fill: "backwards",
        }
      );
    });
  }, [text, direction, by]);

  return (
    <span className={cn("relative block", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="block" key={text} ref={live}>
        {text.split(" ").map((word, w) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: remounted on change
          <span key={w}>
            <span
              className="inline-block"
              data-l={by === "word" ? "" : undefined}
            >
              {by === "word"
                ? word
                : [...word].map((letter, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: remounted on change
                    <span className="inline-block" data-l key={i}>
                      {letter}
                    </span>
                  ))}
            </span>{" "}
          </span>
        ))}
      </span>
      <Leaving direction={direction} text={text} />
    </span>
  );
}

/** The outgoing text, kept on top just long enough to blur away. */
function Leaving({ text, direction }: { text: string; direction: 1 | -1 }) {
  const [old, setOld] = useState<string | null>(null);
  const last = useRef(text);
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (last.current !== text) {
      setOld(last.current);
      last.current = text;
    }
  }, [text]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!(old && el)) {
      return;
    }
    const run = el.animate(
      [
        { opacity: 1, filter: "blur(0)", transform: "none" },
        {
          opacity: 0,
          filter: "blur(0.28em)",
          transform: prefersReduced()
            ? "none"
            : `translateX(${direction * -0.7}em)`,
        },
      ],
      { duration: 240, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "both" }
    );
    run.onfinish = () => setOld(null);
    return () => run.cancel();
  }, [old, direction]);

  return old ? (
    <span aria-hidden="true" className="absolute inset-0 block" ref={ref}>
      {old}
    </span>
  ) : null;
}

const STEPS = [
  {
    title: "Name your space",
    body: "Your team sees this name in invites and in the sidebar. You can change it later.",
  },
  {
    title: "Bring your notes",
    body: "Drop in a folder of Markdown files. Links between notes keep working.",
  },
  {
    title: "Invite two people",
    body: "Spaces with three people get used. Pick the two you talk to most.",
  },
  {
    title: "You are ready",
    body: "Press N anywhere for a new note. The rest will come when you need it.",
  },
];

export default function BlurStepsDemo() {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const go = (to: number) => {
    setDirection(to > step ? 1 : -1);
    setStep(to);
  };

  return (
    <div className="w-full max-w-[440px] rounded-[28px] bg-white p-7 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-12px_rgb(0_0_0/0.16)] ring-1 ring-black/[0.07] sm:p-8 dark:bg-zinc-900 dark:shadow-none dark:ring-white/10">
      <div className="flex gap-1.5">
        {STEPS.map((s, i) => (
          <span
            className="h-1 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700"
            key={s.title}
          >
            <span
              className={cn(
                "block h-full origin-left rounded-full bg-zinc-900 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] dark:bg-white",
                i <= step ? "scale-x-100" : "scale-x-0"
              )}
            />
          </span>
        ))}
      </div>
      <div className="mt-14 h-[178px]">
        <h3>
          <BlurSwap
            className="font-semibold text-[32px] text-zinc-900 leading-[1.1] tracking-[-0.04em] sm:text-[38px] dark:text-white"
            direction={direction}
          >
            {STEPS[step].title}
          </BlurSwap>
        </h3>
        <p className="mt-3">
          <BlurSwap
            by="word"
            className="text-[15.5px] text-zinc-600 leading-[1.55] dark:text-zinc-400"
            direction={direction}
          >
            {STEPS[step].body}
          </BlurSwap>
        </p>
      </div>
      <div className="flex justify-between">
        <Pill
          aria-disabled={step === 0}
          className={cn("h-10", step === 0 && "opacity-40")}
          onClick={() => step > 0 && go(step - 1)}
        >
          <ArrowLeft className="size-4" />
          Back
        </Pill>
        <Pill
          className={cn("h-10 px-5", SOLID)}
          onClick={() => go(step === STEPS.length - 1 ? 0 : step + 1)}
        >
          {step === STEPS.length - 1 ? "Start over" : "Continue"}
          <ArrowRight className="size-4" />
        </Pill>
      </div>
    </div>
  );
}
