"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PushActions } from "../home/actions";
import { ProSection } from "../home/pro-section";
import { INK } from "../home/styles";
import { KeptFreeBy } from "../products/kept-free-by";
import { Exhibit, More, PAGE, Pitch, type Shown, TITLE } from "./kit";

interface Turn {
  ask: string;
  answers: (Shown & { span: string })[];
}

const NARROW = "md:col-span-5";

const TURNS: Turn[] = [
  {
    ask: "Draw me a pink tulip.",
    answers: [{ name: "ai-image-generator", room: 443, span: NARROW }],
  },
  {
    ask: "How did we do this year?",
    answers: [
      { name: "bar-chart", room: 498, span: NARROW },
      { name: "sankey-chart", room: 518, span: "md:col-span-7" },
    ],
  },
  {
    ask: "Where are my flowers?",
    answers: [
      {
        name: "ai-order-status",
        room: 356,
        span: NARROW,
        props: { prompt: "" },
      },
    ],
  },
  {
    ask: "Find me a chair to read in.",
    answers: [
      {
        name: "ai-product-picks",
        room: 332,
        span: NARROW,
        props: { prompt: "" },
      },
      { name: "product-card", room: 532, span: "md:col-span-4" },
    ],
  },
  {
    ask: "What can I cook with this?",
    answers: [
      { name: "ai-vision", room: 500, span: NARROW, props: { prompt: "" } },
    ],
  },
  {
    ask: "Who are we about to close?",
    answers: [{ name: "kanban-board", room: 536, span: "md:col-span-12" }],
  },
  {
    ask: "How do you say it in Korean?",
    answers: [{ name: "ai-translate", room: 392, span: NARROW }],
  },
  {
    ask: "What’s on in January?",
    answers: [
      { name: "event-calendar", room: 569, span: NARROW },
      { name: "event-card", room: 215, span: "md:col-span-4" },
    ],
  },
  {
    ask: "Play something for a rainy Sunday.",
    answers: [
      { name: "ai-music", room: 410, span: NARROW, props: { prompt: "" } },
    ],
  },
];

/**
 * 8. Questions. One conversation down the page: what people ask, set as big
 * as the headline, and the answer as a part that runs. The answer starts
 * once its question has been asked.
 */
export function Questions() {
  return (
    <div className="overflow-x-clip pb-24">
      <section className={cn(PAGE, "pt-14 md:pt-24")}>
        <h1 className={cn(TITLE, "max-w-[1000px] lg:text-[96px]")}>
          UI and AI components that answer back.
        </h1>
        <div className="mt-9 flex flex-col items-start gap-7">
          <Pitch />
          <PushActions align="start" />
        </div>
      </section>
      <ol className={cn(PAGE, "mt-28 flex flex-col gap-28 md:mt-44 md:gap-44")}>
        {TURNS.map((turn) => (
          <TurnRow key={turn.ask} turn={turn} />
        ))}
      </ol>
      <div className={PAGE}>
        <More className="pt-32 md:pt-48" title="What will people ask yours?" />
        <KeptFreeBy className="mt-14" placement="kept-free-by" />
        <ProSection />
      </div>
    </div>
  );
}

/** Words of a question before the answer starts, in ms each. */
const WORD = 70;

function TurnRow({ turn: { ask, answers } }: { turn: Turn }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [asked, setAsked] = useState(false);
  const [answered, setAnswered] = useState(false);
  const words = ask.split(" ");

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    let timer = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setAsked(true);
          timer = window.setTimeout(
            () => setAnswered(true),
            words.length * WORD + 250
          );
        }
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [words.length]);

  return (
    <li>
      <h2
        className={cn(
          "ml-auto max-w-[14ch] text-balance text-right font-semibold text-[clamp(38px,7vw,92px)] leading-[0.98] tracking-[-0.055em]",
          INK
        )}
        ref={ref}
      >
        {words.map((word, i) => (
          <span key={`${word}-${i.toString()}`}>
            <span
              className={asked ? "word-in" : "inline-block opacity-0"}
              style={{ "--word": i } as CSSProperties}
            >
              {word}
            </span>{" "}
          </span>
        ))}
      </h2>
      <div className="mt-10 grid grid-cols-1 items-start gap-x-10 gap-y-12 md:mt-14 md:grid-cols-12">
        {answers.map(({ span, ...part }) =>
          answered ? (
            <Exhibit
              {...part}
              className={cn("home-enter", span)}
              key={part.name}
            />
          ) : (
            <div
              className={span}
              key={part.name}
              style={{ height: part.room + 41 }}
            />
          )
        )}
      </div>
    </li>
  );
}
