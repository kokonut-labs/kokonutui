import type { Metadata } from "next";
import type { ReactNode } from "react";
import CurrentAIAutocomplete from "@/components/kokonutui/ai-autocomplete";
import CurrentAIChat from "@/components/kokonutui/ai-chat";
import CurrentAILoading from "@/components/kokonutui/ai-loading";
import CurrentAIPost from "@/components/kokonutui/ai-post";
import CurrentAISketch from "@/components/kokonutui/ai-sketch";
import AIAutocomplete from "./ai-autocomplete";
import AIChat from "./ai-chat";
import AILoading from "./ai-loading";
import AIPost from "./ai-post";
import AISketch from "./ai-sketch";
import { Replay } from "./replay";

export const metadata: Metadata = {
  title: "AI chat: current and improved",
  robots: { index: false, follow: false },
};

interface Pair {
  letter: string;
  name: string;
  /** What changed, in one line. */
  changed: string;
  /** Small fixes that come with it. */
  fixes: string;
  /** Something to try. */
  hint: string;
  current: ReactNode;
  improved: ReactNode;
}

const PAIRS: Pair[] = [
  {
    letter: "A",
    name: "AI Chat",
    changed:
      "Replies can hold photos and any other component, and an answer picked inside a reply flies up as your next message.",
    fixes:
      "The purple cursor, orb and focus rings are gone. The demo is a bit taller. The scroll behaviour is untouched.",
    hint: "Press send, open a photo, then pick a time for the table.",
    current: <CurrentAIChat />,
    improved: <AIChat />,
  },
  {
    letter: "B",
    name: "AI State Loading",
    changed:
      "The run is one band of dots that fills with every line of work, with what it’s doing now in large type above it.",
    fixes:
      "No more code font. The steps no longer jump as their logs open and close.",
    hint: "When it’s done, open it and press a step to read what it did.",
    current: <CurrentAILoading />,
    improved: <AILoading />,
  },
  {
    letter: "C",
    name: "AI Sketch",
    changed:
      "“Build it” now builds: the drawing becomes a map and each shape opens as a screen you can press through.",
    fixes:
      "The button used to end on “Sent”. Now it takes you back to the drawing.",
    hint: "Press Continue, or press a shape on the map. Then press Edit and draw your own.",
    current: <CurrentAISketch />,
    improved: <AISketch />,
  },
  {
    letter: "D",
    name: "AI Autocomplete",
    changed:
      "It finishes whole sentences, the down arrow gives a different answer, and the words you accept arrive in green before they turn to ink.",
    fixes:
      "The box keeps its height while you go through the versions. It shows the email you’re answering.",
    hint: "Click in the text, press ↓ a few times, then Tab.",
    current: <CurrentAIAutocomplete />,
    improved: <AIAutocomplete />,
  },
  {
    letter: "E",
    name: "AI Post",
    changed:
      "You see the post as X, Bluesky and LinkedIn will show it, and one photo reshapes itself from network to network.",
    fixes:
      "Words over a network’s limit are marked in the post. The Edit button that did nothing in the demo is gone.",
    hint: "Let it post, press the three tabs, then Post now.",
    current: <CurrentAIPost />,
    improved: <AIPost />,
  },
];

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-12 text-zinc-900 sm:px-8 sm:py-16 dark:text-zinc-100">
      <h1 className="font-semibold text-[32px] leading-[38px] tracking-[-0.025em]">
        AI chat, current and improved
      </h1>
      <p className="mt-3 max-w-[60ch] text-pretty text-[16px] text-zinc-600 leading-7 dark:text-zinc-400">
        Five free site components that keep their job and get better at it.
        Everything here runs. Nothing on the site has changed yet.
      </p>

      <div className="mt-14 flex flex-col gap-20">
        {PAIRS.map((pair) => (
          <section id={pair.letter.toLowerCase()} key={pair.letter}>
            <h2 className="font-semibold text-[24px] leading-8 tracking-[-0.02em]">
              {pair.letter}. {pair.name}
            </h2>
            <p className="mt-2 max-w-[72ch] text-pretty text-[16px] text-zinc-800 leading-7 dark:text-zinc-200">
              {pair.changed}
            </p>
            <p className="mt-1 max-w-[72ch] text-pretty text-[15px] text-zinc-500 leading-6 dark:text-zinc-400">
              Also: {pair.fixes}
            </p>
            <div className="mt-6 grid gap-3 lg:grid-cols-2">
              <Stage name={pair.name} side="Current">
                <Replay>{pair.current}</Replay>
              </Stage>
              <Stage hint={pair.hint} name={pair.name} side="Improved">
                <Replay>{pair.improved}</Replay>
              </Stage>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

function Stage({
  side,
  name,
  hint,
  children,
}: {
  side: "Current" | "Improved";
  name: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <figure className="relative flex min-w-0 flex-col rounded-[32px] bg-zinc-50 p-3 pt-16 sm:p-8 sm:pt-16 dark:bg-white/[0.03]">
      <figcaption className="absolute top-5 left-5 max-w-[60%] truncate text-[14px]">
        <span className="font-medium">{side}</span>
        <span className="text-zinc-500 dark:text-zinc-400"> {name}</span>
      </figcaption>
      <div className="flex min-h-[360px] flex-1 items-center justify-center">
        {children}
      </div>
      {hint ? (
        <p className="mt-6 px-2 pb-2 text-center text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
          {hint}
        </p>
      ) : null}
    </figure>
  );
}
