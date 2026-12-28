import type { Metadata } from "next";
import type { ReactNode } from "react";
import AIInputSearch from "@/components/kokonutui/ai-input-search";
import AISources from "@/components/kokonutui/ai-sources";
import AITextLoading from "@/components/kokonutui/ai-text-loading";
import AIUpload from "@/components/kokonutui/ai-upload";
import AIVoice from "@/components/kokonutui/ai-voice";
import { ProPeek } from "@/components/mdx/pro-peek";
import AIDictation from "./ai-dictation";
import AIPhotoDrop from "./ai-photo-drop";
import AIProductPicks from "./ai-product-picks";
import AISearch from "./ai-search";
import AIThinkingMark from "./ai-thinking-mark";
import { Replay } from "./replay";
import voiceModeDark from "./voice-mode-dark.webp";
import voiceModeLight from "./voice-mode-light.webp";

export const metadata: Metadata = {
  title: "AI chat: old and new",
  robots: { index: false, follow: false },
};

interface Pair {
  before: string;
  after: string;
  /** What the new one does that the old one can't. */
  why: string;
  /** Something to try. */
  hint: string;
  old: ReactNode;
  next: ReactNode;
  /** Shown as a recording, so there is nothing to play again. */
  recorded?: boolean;
}

const PAIRS: Pair[] = [
  {
    before: "AI Voice",
    after: "AI Dictation",
    why: "Speech becomes a message you can send. The ums go, and “Tuesday, no, Wednesday” turns into Wednesday.",
    hint: "When it’s done, press “See what I said”.",
    old: <AIVoice />,
    next: <AIDictation />,
  },
  {
    before: "AI Input Search",
    after: "AI Search",
    why: "The question becomes the title and the answer writes itself under it, with photos and numbered sources.",
    hint: "Point at a source to see what it backs, then press a follow-up.",
    old: <AIInputSearch />,
    next: <AISearch />,
  },
  {
    before: "AI Text Loading",
    after: "AI Thinking Mark",
    why: "One line that redraws itself, so people can tell listening from searching from writing.",
    hint: "Press the five states in any order.",
    old: <AITextLoading />,
    next: <AIThinkingMark />,
  },
  {
    before: "AI Sources",
    after: "AI Product Picks",
    why: "A shopping answer you can act on. Sources already live in AI Citations.",
    hint: "Sort by delivery, then press a chair.",
    old: <AISources />,
    next: <AIProductPicks />,
  },
  {
    before: "AI Upload",
    after: "AI Photo Drop",
    why: "Photos land where you let them go, develop as they upload, and fly into the message.",
    hint: "Press the pile, drag to reorder, then send. Your own files work too.",
    old: <AIUpload />,
    next: <AIPhotoDrop />,
  },
  {
    before: "Image Generation Card (Pro preview)",
    after: "AI Voice Mode (Pro preview)",
    why: "The free AI Image Generator does more than the card this preview sells, so it should show a Pro part with no free twin.",
    hint: "This is a recording. The live one is in Pro.",
    recorded: true,
    old: (
      <div className="w-full min-w-0">
        <ProPeek name="image-generation-card" />
      </div>
    ),
    next: (
      <>
        {/* biome-ignore lint/performance/noImgElement: next/image would stop the animation */}
        <img
          alt="AI Voice Mode: a voice conversation with live words"
          className="w-full max-w-[460px] rounded-[32px] shadow-[0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:hidden"
          height={voiceModeLight.height}
          src={voiceModeLight.src}
          width={voiceModeLight.width}
        />
        {/* biome-ignore lint/performance/noImgElement: next/image would stop the animation */}
        <img
          alt="AI Voice Mode: a voice conversation with live words"
          className="hidden w-full max-w-[460px] rounded-[32px] dark:block"
          height={voiceModeDark.height}
          src={voiceModeDark.src}
          width={voiceModeDark.width}
        />
      </>
    ),
  },
];

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-12 text-zinc-900 sm:px-8 sm:py-16 dark:text-zinc-100">
      <h1 className="font-semibold text-[32px] leading-[38px] tracking-[-0.025em]">
        AI chat, old and new
      </h1>
      <p className="mt-3 max-w-[60ch] text-pretty text-[16px] text-zinc-600 leading-7 dark:text-zinc-400">
        Six free site components and what would take their place. Everything on
        this page runs, except the two Pro previews.
      </p>

      <div className="mt-14 flex flex-col gap-20">
        {PAIRS.map((pair) => (
          <section key={pair.after}>
            <p className="text-[15px] text-zinc-500 dark:text-zinc-400">
              {pair.before}, replaced by
            </p>
            <h2 className="mt-1 font-semibold text-[24px] leading-8 tracking-[-0.02em]">
              {pair.after}
            </h2>
            <p className="mt-2 max-w-[68ch] text-pretty text-[15px] text-zinc-600 leading-6 dark:text-zinc-400">
              {pair.why}
            </p>
            <div className="mt-6 grid gap-3 lg:grid-cols-2">
              <Stage name={pair.before} side="Old">
                {pair.old}
              </Stage>
              <Stage hint={pair.hint} name={pair.after} side="New">
                {pair.recorded ? pair.next : <Replay>{pair.next}</Replay>}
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
  side: "Old" | "New";
  name: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <figure className="relative flex min-w-0 flex-col rounded-[32px] bg-zinc-50 p-3 pt-16 sm:p-8 sm:pt-16 dark:bg-white/[0.03]">
      <figcaption className="absolute top-5 left-5 max-w-[70%] truncate text-[14px]">
        <span className="font-medium">{side}</span>
        <span className="text-zinc-500 dark:text-zinc-400"> {name}</span>
      </figcaption>
      <div className="flex min-h-[320px] flex-1 items-center justify-center">
        {children}
      </div>
      {hint && (
        <p className="mt-6 px-2 pb-2 text-center text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
          {hint}
        </p>
      )}
    </figure>
  );
}
