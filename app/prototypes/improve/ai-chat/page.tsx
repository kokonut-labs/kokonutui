import type { Metadata } from "next";
import type { ReactNode } from "react";
import CurrentAIPost from "@/components/kokonutui/ai-post";
import AIPost from "./ai-post";
import { Replay } from "./replay";

export const metadata: Metadata = {
  title: "AI Post: current and new",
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
    letter: "E",
    name: "AI Post",
    changed:
      "Today’s card with a small photo of what goes out, redrawn in Postrippl’s style: one flat card, the networks in their own colours, blue only on Post now.",
    fixes:
      "Edit did nothing in the demo. Now it changes the text in the card, for the accounts still waiting.",
    hint: "Press Edit and type, then Save. Then press Post now.",
    current: <CurrentAIPost />,
    improved: <AIPost />,
  },
];

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-12 text-zinc-900 sm:px-8 sm:py-16 dark:text-zinc-100">
      <h1 className="font-semibold text-[32px] leading-[38px] tracking-[-0.025em]">
        AI Post, current and new
      </h1>
      <p className="mt-3 max-w-[60ch] text-pretty text-[16px] text-zinc-600 leading-7 dark:text-zinc-400">
        The one AI chat pick still to approve. The other four are done. Nothing
        on the site has changed yet.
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
              <Stage hint={pair.hint} name={pair.name} side="New">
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
  side: "Current" | "New";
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
