import type { Metadata } from "next";
import type { ReactNode } from "react";
import CradleText from "@/components/kokonutui/cradle-text";
import ExtrudedText from "@/components/kokonutui/extruded-text";
import PluckedText from "@/components/kokonutui/plucked-text";
import GlitchTextDemo from "@/components/mdx/demos/glitch-text-demo";
import {
  EditableTitleDemo,
  FindInTextDemo,
  StatusPillDemo,
  TextSelectionMenuDemo,
} from "./demos";

export const metadata: Metadata = {
  title: "Texts and Backgrounds: old and new",
  robots: { index: false, follow: false },
};

const PAIRS: {
  old: string;
  before: ReactNode;
  name: string;
  after: ReactNode;
  line: string;
  hint: string;
}[] = [
  {
    old: "Cradle Text",
    before: <CradleText />,
    name: "Editable Title",
    after: <EditableTitleDemo />,
    line: "Rename a page, project or file by clicking its name.",
    hint: "Click the title and type. Enter keeps it, Escape brings the old name back.",
  },
  {
    old: "Plucked Text",
    before: <PluckedText />,
    name: "Text Selection Menu",
    after: <TextSelectionMenuDemo />,
    line: "Mark, copy or ask AI about any words on the page.",
    hint: "Select any words, press a color, or press Ask AI. Click a mark to change it.",
  },
  {
    old: "Glitch Text",
    before: <GlitchTextDemo />,
    name: "Status Pill",
    after: <StatusPillDemo />,
    line: "A live connection status for calls, chats and dashboards.",
    hint: "Switch between the four states. In Offline, press Retry.",
  },
  {
    old: "Extruded Text",
    before: <ExtrudedText className="text-6xl" text="Extruded" />,
    name: "Find in Text",
    after: <FindInTextDemo />,
    line: "Search inside a contract, an article or a long chat.",
    hint: "Type another word, such as “keys”. Enter goes to the next match.",
  },
];

function Side({
  tag,
  name,
  children,
}: {
  tag: string;
  name: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="flex items-baseline gap-2 px-5 pt-5 text-[15px] md:px-7 md:pt-6">
        <span className="text-zinc-500 dark:text-zinc-400">{tag}</span>
        <span className="font-semibold">{name}</span>
      </h3>
      <div className="flex min-h-[440px] flex-1 items-center justify-center px-4 py-8 md:px-8">
        {children}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <main className="min-h-dvh bg-white px-4 py-12 text-zinc-900 md:px-8 md:py-16 dark:bg-black dark:text-zinc-100">
      <div className="mx-auto max-w-[1320px]">
        <h1 className="font-semibold text-3xl tracking-[-0.03em] md:text-4xl">
          Texts and Backgrounds, old and new
        </h1>
        <div className="mt-10 space-y-14">
          {PAIRS.map((pair) => (
            <section aria-label={`${pair.old}, ${pair.name}`} key={pair.old}>
              <div className="grid divide-black/[0.13] overflow-clip border border-black/[0.13] max-lg:divide-y lg:grid-cols-2 lg:divide-x dark:divide-white/[0.14] dark:border-white/[0.14]">
                <Side name={pair.old} tag="Old">
                  {pair.before}
                </Side>
                <Side name={pair.name} tag="New">
                  {pair.after}
                </Side>
              </div>
              <p className="mt-3 text-[15px] text-zinc-600 dark:text-zinc-400">
                <span className="text-zinc-900 dark:text-zinc-100">
                  {pair.line}
                </span>{" "}
                {pair.hint}
              </p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
