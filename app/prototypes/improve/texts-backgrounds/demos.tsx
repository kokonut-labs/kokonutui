"use client";

import DynamicText from "@/components/kokonutui/dynamic-text";
import FlowFieldNow from "@/components/kokonutui/flow-field";
import FlowField from "./flow-field";
import TypeWriter from "./type-writer";

/** The words over the wind, the same ones as in the docs today. */
function WindWords({ quiet }: { quiet: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <h2 className="font-semibold text-4xl tracking-tight sm:text-5xl">
        Ship with the wind
      </h2>
      <p className={`max-w-sm text-base ${quiet}`}>
        The air parts around your cursor and swirls in its wake. Click anywhere
        for a gust.
      </p>
    </div>
  );
}

const SKY =
  "relative min-h-[560px] w-full self-stretch overflow-hidden bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100";

export function WindNow() {
  return (
    <div className={SKY}>
      <FlowFieldNow>
        <WindWords quiet="text-zinc-500 dark:text-zinc-400" />
      </FlowFieldNow>
    </div>
  );
}

export function WindImproved() {
  return (
    <div className={SKY}>
      <FlowField>
        <WindWords quiet="text-zinc-600 dark:text-zinc-400" />
      </FlowField>
    </div>
  );
}

export function DynamicTextImproved() {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <h2 className="font-semibold text-4xl text-zinc-900 leading-[1.08] tracking-[-0.04em] sm:text-6xl dark:text-zinc-100">
        Turn a meeting into
        <br />
        <DynamicText
          className="text-violet-600 dark:text-violet-400"
          words={["a plan", "a task list", "a timeline", "an email", "a demo"]}
        />
      </h2>
      <p className="max-w-sm text-balance text-base text-zinc-600 leading-relaxed dark:text-zinc-400">
        Record it once. Your notes come back as whatever you need next.
      </p>
    </div>
  );
}

export function TypingTextImproved() {
  return (
    <div className="@container flex justify-center px-6">
      <h2 className="w-[10.4em] max-w-full font-semibold @lg:text-5xl text-3xl text-zinc-900 leading-[1.15] tracking-[-0.04em] dark:text-zinc-100">
        Ask your inbox to
        <TypeWriter
          as="span"
          className="justify-start text-sky-600 tracking-[-0.04em] dark:text-sky-400"
          deleteMode="select"
          textClassName="@2xl:text-[1em] @lg:text-[1em] text-[1em] leading-[1.15]"
          typos={0.06}
        />
      </h2>
    </div>
  );
}
