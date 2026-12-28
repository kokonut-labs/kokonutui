import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import AICodeRun from "@/components/kokonutui/ai-code-run";
import AIDiffReview from "@/components/kokonutui/ai-diff-review";
import AIMemory from "@/components/kokonutui/ai-memory";
import AIMessageQueue from "@/components/kokonutui/ai-message-queue";
import AIModelSelector from "@/components/kokonutui/ai-model-selector";
import AIRedact from "@/components/kokonutui/ai-redact";
import AITokenAlternatives from "@/components/kokonutui/ai-token-alternatives";
import { ProPeek } from "@/components/mdx/pro-peek";
import NewCodeRun from "./ai-code-run";
import NewDiffReview from "./ai-diff-review";
import NewMemory from "./ai-memory";
import NewMessageQueue from "./ai-message-queue";
import NewModelSelector from "./ai-model-selector";
import NewRedact from "./ai-redact";
import NewTokenAlternatives from "./ai-token-alternatives";
import slashDark from "./slash-command-menu-dark.webp";
import slashLight from "./slash-command-menu-light.webp";

export const metadata: Metadata = {
  title: "AI agents: current and improved",
  robots: { index: false, follow: false },
};

const PAIRS: {
  name: string;
  change: string;
  before: ReactNode;
  after: ReactNode;
}[] = [
  {
    name: "AI Model Selector",
    change:
      "Gemini and Grok join Claude and GPT, each with its real logo, in a bigger list.",
    before: (
      <div className="pt-[380px]">
        <AIModelSelector defaultOpen />
      </div>
    ),
    after: (
      <div className="mx-auto w-full max-w-[340px] pt-[460px]">
        <NewModelSelector defaultOpen />
      </div>
    ),
  },
  {
    name: "AI Message Queue",
    change:
      "The empty chat is gone. Done, working and waiting messages share one list, and you drag the waiting ones.",
    before: <AIMessageQueue />,
    after: <NewMessageQueue />,
  },
  {
    name: "AI Diff Review",
    change:
      "Each change says what it does in plain words, the code folds away, and the card stays still while it is written. The phone top bar was already fixed.",
    before: <AIDiffReview />,
    after: <NewDiffReview />,
  },
  {
    name: "AI Code Run",
    change:
      "The code turns into the chart in the same card, with the answer as a headline and a number on every bar. The wrong bar height was already fixed.",
    before: <AICodeRun />,
    after: <NewCodeRun />,
  },
  {
    name: "AI Memory",
    change:
      "Only the list and the line that updates it. The new fact takes the old one's place.",
    before: <AIMemory />,
    after: <NewMemory />,
  },
  {
    name: "AI Redact",
    change:
      "Only the message box. Names, cards and emails get covered as you type, and a tap shows one again.",
    before: <AIRedact />,
    after: <NewRedact />,
  },
  {
    name: "AI Token Alternatives",
    change:
      "The colours are on from the start, only on the words the model wasn't sure of, in bigger text.",
    before: <AITokenAlternatives />,
    after: <NewTokenAlternatives />,
  },
  {
    name: "Slash Command Menu",
    change:
      "Its page on the free site shows the menu open. Only the picture changes, the component stays in Pro.",
    before: <ProPeek name="slash-command-menu" />,
    after: (
      <div className="my-6">
        {[
          { src: slashLight, theme: "dark:hidden" },
          { src: slashDark, theme: "hidden dark:block" },
        ].map(({ src, theme }) => (
          <Image
            alt="The slash menu open over a chat, with six commands"
            className={`h-auto w-full rounded-[20px] ${theme}`}
            key={theme}
            sizes="(min-width: 1024px) 660px, 100vw"
            src={src}
          />
        ))}
      </div>
    ),
  },
];

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col px-4 py-12 sm:px-8">
      <h1 className="font-semibold text-2xl text-zinc-950 tracking-tight dark:text-white">
        AI agents, current and improved
      </h1>
      <p className="mt-2 max-w-prose text-pretty text-[15px] text-zinc-600 dark:text-zinc-400">
        Today's component on the left, the improved one on the right. Everything
        but H is live, so try them. Pick by letter.
      </p>

      {PAIRS.map(({ name, change, before, after }, i) => (
        <section
          className="grid gap-x-10 gap-y-10 border-zinc-950/[0.08] border-t py-12 first-of-type:mt-10 lg:grid-cols-2 dark:border-white/[0.08]"
          key={name}
        >
          <Side
            label="Current"
            name={`${String.fromCharCode(65 + i)}. ${name}`}
          >
            {before}
          </Side>
          <Side label="Improved" note={change}>
            {after}
          </Side>
        </section>
      ))}
    </main>
  );
}

function Side({
  label,
  name,
  note,
  children,
}: {
  label: string;
  name?: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <div className="lg:min-h-[76px]">
        <h2 className="font-medium text-[17px] text-zinc-950 dark:text-white">
          {name ? `${name} ` : null}
          <span className="font-normal text-zinc-500 dark:text-zinc-400">
            {label}
          </span>
        </h2>
        {note ? (
          <p className="mt-1 max-w-[60ch] text-pretty text-[15px] text-zinc-600 leading-normal dark:text-zinc-400">
            {note}
          </p>
        ) : null}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}
