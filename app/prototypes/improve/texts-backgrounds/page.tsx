import type { Metadata } from "next";
import type { ReactNode } from "react";
import DotFieldNow from "@/components/kokonutui/dot-field";
import DrapeNow from "@/components/kokonutui/drape-background";
import DynamicTextNow from "@/components/kokonutui/dynamic-text";
import HalftoneNow from "@/components/kokonutui/halftone-background";
import RainGlassNow from "@/components/kokonutui/rain-glass-background";
import ShadowTextNow from "@/components/kokonutui/shadow-text";
import ShapeHeroNow from "@/components/kokonutui/shape-hero";
import TypeWriterNow from "@/components/kokonutui/type-writer";
import {
  DynamicTextImproved,
  TypingTextImproved,
  WindImproved,
  WindNow,
} from "./demos";
import DotField from "./dot-field";
import DrapeBackground from "./drape-background";
import HalftoneBackground from "./halftone-background";
import RainGlassBackground from "./rain-glass-background";
import ShadowText from "./shadow-text";
import ShapeHero from "./shape-hero";

export const metadata: Metadata = {
  title: "Texts and Backgrounds: current and improved",
  robots: { index: false, follow: false },
};

interface Pair {
  letter: string;
  name: string;
  /** What changed, in one line. */
  line: string;
  now: ReactNode;
  improved: ReactNode;
}

const PAIRS: Pair[] = [
  {
    letter: "A",
    name: "Dot Field",
    line: "The dots shrink away around the words, so the text sits on clean paper. Swipes and clicks work as before.",
    now: <DotFieldNow />,
    improved: <DotField />,
  },
  {
    letter: "B",
    name: "Shape Hero",
    line: "Five colors instead of one, and the pills name components that exist, most of them from the January release.",
    now: <ShapeHeroNow as="h2" />,
    improved: <ShapeHero as="h2" />,
  },
  {
    letter: "C",
    name: "Dynamic Text",
    line: "Same letters, now at work in a full headline with a color of its own. Only the demo changes.",
    now: (
      <div className="p-6 text-center">
        <DynamicTextNow className="font-semibold text-5xl text-zinc-900 tracking-tight dark:text-zinc-100" />
      </div>
    ),
    improved: <DynamicTextImproved />,
  },
  {
    letter: "D",
    name: "Halftone Background",
    line: "Prints a real photo and drops its plain backdrop, on colored paper. Try your own photo with the button.",
    now: <HalftoneNow />,
    improved: <HalftoneBackground />,
  },
  {
    letter: "E",
    name: "Wind",
    line: "The wind goes around the words instead of through them. The cursor and the gust on click are the same.",
    now: <WindNow />,
    improved: <WindImproved />,
  },
  {
    letter: "F",
    name: "Typing Text",
    line: "The site's font instead of a code font, and it finishes a real headline. It still makes typos and fixes them.",
    now: <TypeWriterNow deleteMode="select" typos={0.06} />,
    improved: <TypingTextImproved />,
  },
  {
    letter: "G",
    name: "Rain Glass Background",
    line: "Thicker fog and fewer drops behind the words, and each run of water is one line, even on a slow computer.",
    now: <RainGlassNow />,
    improved: <RainGlassBackground />,
  },
  {
    letter: "H",
    name: "Drape Background",
    line: "A red theater curtain instead of a grey one, in light and dark. A new color prop takes any color.",
    now: <DrapeNow />,
    improved: <DrapeBackground />,
  },
  {
    letter: "I",
    name: "Shadow Text",
    line: "The sun goes down once and leaves long evening shadows. The pointer still works as a lamp.",
    now: <ShadowTextNow className="rounded-none" />,
    improved: <ShadowText className="rounded-none" />,
  },
];

function Side({ tag, children }: { tag: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="border-black/[0.13] border-b px-5 py-3 font-medium text-[15px] dark:border-white/[0.14]">
        {tag}
      </h3>
      <div className="flex min-h-[460px] flex-1 items-center justify-center *:flex-1">
        {children}
      </div>
    </div>
  );
}

export default function ImproveTextsBackgroundsPage() {
  return (
    <main className="min-h-dvh bg-white px-4 py-12 text-zinc-900 md:px-6 md:py-16 dark:bg-black dark:text-zinc-100">
      <div className="mx-auto max-w-[1760px]">
        <h1 className="font-semibold text-3xl tracking-[-0.03em] md:text-4xl">
          Texts and Backgrounds, current and improved
        </h1>
        <div className="mt-10 space-y-16">
          {PAIRS.map((pair) => (
            <section aria-labelledby={`pair-${pair.letter}`} key={pair.letter}>
              <h2
                className="font-semibold text-xl tracking-[-0.02em]"
                id={`pair-${pair.letter}`}
              >
                {pair.letter}. {pair.name}
              </h2>
              <p className="mt-1 mb-4 max-w-3xl text-[15px] text-zinc-600 dark:text-zinc-400">
                {pair.line}
              </p>
              <div className="grid divide-black/[0.13] overflow-clip border border-black/[0.13] max-lg:divide-y lg:grid-cols-2 lg:divide-x dark:divide-white/[0.14] dark:border-white/[0.14]">
                <Side tag="Current">{pair.now}</Side>
                <Side tag="Improved">{pair.improved}</Side>
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
