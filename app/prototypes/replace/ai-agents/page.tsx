import type { Metadata } from "next";
import type { ReactNode } from "react";
import AIBranches from "@/components/kokonutui/ai-branches";
import AICheckpoint from "@/components/kokonutui/ai-checkpoint";
import AIFileTree from "@/components/kokonutui/ai-file-tree";
import AIStackTrace from "@/components/kokonutui/ai-stack-trace";
import AITerminal from "@/components/kokonutui/ai-terminal";
import AITestResults from "@/components/kokonutui/ai-test-results";
import AIBackgroundTask from "./ai-background-task";
import AIChangeList from "./ai-change-list";
import AIRecovery from "./ai-recovery";
import AIRewind from "./ai-rewind";
import AISelfCheck from "./ai-self-check";

export const metadata: Metadata = {
  title: "AI agents: before and after",
  robots: { index: false, follow: false },
};

const PAIRS: {
  old: string;
  now: string;
  idea: string;
  before: ReactNode;
  after: ReactNode;
}[] = [
  {
    old: "AI Checkpoint",
    now: "AI Rewind",
    idea: "One knob beside the chat. Drag it up and the messages and the result roll back together, then carry on from there.",
    before: <AICheckpoint />,
    after: <AIRewind />,
  },
  {
    old: "AI Conversation Branches",
    now: "AI Rewind",
    idea: "The same component. Going back and asking something else makes a new version, and Undo brings the old ones back.",
    before: <AIBranches />,
    after: <AIRewind />,
  },
  {
    old: "AI File Tree",
    now: "AI Change List",
    idea: "What the agent changed, in plain words. Hold a line to see that part as it was, or put it back.",
    before: <AIFileTree />,
    after: <AIChangeList />,
  },
  {
    old: "AI Terminal",
    now: "AI Background Task",
    idea: "A long job leaves the chat as a small pill, keeps its time left, and comes back with the result.",
    before: <AITerminal />,
    after: <AIBackgroundTask />,
  },
  {
    old: "AI Test Results",
    now: "AI Self Check",
    idea: "Your own words become the checklist. The agent checks its answer against each one and fixes the one it missed.",
    before: <AITestResults />,
    after: <AISelfCheck />,
  },
  {
    old: "AI Stack Trace",
    now: "AI Recovery",
    idea: "A step fails, the agent says why in one line, then takes another way. You can pick a different one.",
    before: <AIStackTrace />,
    after: <AIRecovery />,
  },
];

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col px-4 py-12 sm:px-8">
      <h1 className="font-semibold text-2xl text-zinc-950 tracking-tight dark:text-white">
        AI agents, before and after
      </h1>
      <p className="mt-2 max-w-prose text-pretty text-[15px] text-zinc-600 dark:text-zinc-400">
        The six components to replace on the left, the new one for each on the
        right. Everything is live, so try them.
      </p>

      {PAIRS.map(({ old, now, idea, before, after }) => (
        <section
          className="grid gap-x-10 gap-y-8 border-zinc-950/[0.08] border-t py-12 first-of-type:mt-10 lg:grid-cols-2 dark:border-white/[0.08]"
          key={old}
        >
          <Side label="Today" name={old}>
            {before}
          </Side>
          <Side idea={idea} label="New" name={now}>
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
  idea,
  children,
}: {
  label: string;
  name: string;
  idea?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <div className="lg:min-h-[76px]">
        <h2 className="flex items-baseline gap-2.5 font-medium text-[17px] text-zinc-950 dark:text-white">
          {name}
          <span className="font-normal text-[14px] text-zinc-500 dark:text-zinc-400">
            {label}
          </span>
        </h2>
        {idea && (
          <p className="mt-1 max-w-[60ch] text-pretty text-[14px] text-zinc-600 leading-normal dark:text-zinc-400">
            {idea}
          </p>
        )}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}
