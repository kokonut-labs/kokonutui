import type { Metadata } from "next";
import type { ReactNode } from "react";
import NowActivity from "@/components/kokonutui/apple-activity-card";
import NowWidgetGrid from "@/components/kokonutui/bento-grid";
import NowMomentumRail from "@/components/kokonutui/carousel-cards";
import NowClipTrimmer from "@/components/kokonutui/clip-trimmer";
import NowCurrencyTransfer from "@/components/kokonutui/currency-transfer";
import NowNotificationStack from "@/components/kokonutui/notification-stack";
import NowNowPlaying from "@/components/kokonutui/now-playing";
import NowSyncedTranscript from "@/components/kokonutui/synced-transcript";
import { INK, LINE, META, SOFT } from "@/components/landing/home/styles";
import { ProPeek } from "@/components/mdx/pro-peek";
import { cn } from "@/lib/utils";
import Activity from "./apple-activity-card";
import WidgetGrid from "./bento-grid";
import MomentumRail from "./carousel-cards";
import ClipTrimmer from "./clip-trimmer";
import CurrencyTransfer from "./currency-transfer";
import NotificationStack from "./notification-stack";
import NowPlaying from "./now-playing";
import { OnboardingPeek } from "./onboarding-peek";
import SyncedTranscript from "./synced-transcript";
import { ThemeSwitch } from "./theme-switch";

export const metadata: Metadata = {
  title: "Cards and Media: current and improved",
  robots: { index: false, follow: false },
};

interface Pair {
  name: string;
  /** What changed, in one line. */
  changed: string;
  now: ReactNode;
  improved: ReactNode;
  /** Too wide for half the page: one above the other. */
  wide?: boolean;
}

const PAIRS: Pair[] = [
  {
    name: "Widget Grid",
    changed:
      "The six widgets are redrawn, each with its own color, faces and a fuller chart. Moving and resizing is the same.",
    now: <NowWidgetGrid />,
    improved: <WidgetGrid />,
    wide: true,
  },
  {
    name: "Onboarding Checklist (Pro preview)",
    changed:
      "The faded picture is now a preview you can press: each press finishes a step. It's a recording, the code stays in Pro.",
    now: (
      <div className="-my-6 w-full">
        <ProPeek name="onboarding-checklist" />
      </div>
    ),
    improved: <OnboardingPeek />,
  },
  {
    name: "Momentum Rail",
    changed:
      "Real photos in place of the grey drawings, and the row goes around, so there are cards on both sides from the start.",
    now: <NowMomentumRail />,
    improved: <MomentumRail />,
    wide: true,
  },
  {
    name: "Notification Stack",
    changed:
      "Faces, and one action on each card: Reply opens a field, Pay, Join and Accept confirm, then the card leaves.",
    now: <NowNotificationStack />,
    improved: <NotificationStack />,
  },
  {
    name: "Now Playing",
    changed:
      "It plays real music now, with your own cover on the record. Hold the record to stop the sound, spin it to seek.",
    now: <NowNowPlaying />,
    improved: <NowPlaying />,
  },
  {
    name: "Clip Trimmer",
    changed:
      "It trims a real video: frames read from the file, the exact frame while you drag, and sound with a mute button.",
    now: <NowClipTrimmer />,
    improved: <ClipTrimmer />,
  },
  {
    name: "Synced Transcript",
    changed:
      "It follows a real audio file, word by word, and the speakers have faces. Press a word to jump there.",
    now: <NowSyncedTranscript />,
    improved: <SyncedTranscript />,
  },
  {
    name: "Currency Transfer",
    changed:
      "The money is a coin: it flips from one flag to the other when it converts, then crosses over to the recipient.",
    now: <NowCurrencyTransfer />,
    improved: <CurrencyTransfer />,
  },
  {
    name: "Apple Activity Card",
    changed:
      "A real card with goals for any app and normal-size numbers. The week is in small rings: press a day to see it.",
    now: <NowActivity />,
    improved: <Activity />,
  },
];

function Side({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <p className={META}>{label}</p>
      <div className="flex flex-1 items-start justify-center pt-5">
        {children}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <main className="min-h-dvh overflow-x-clip bg-white dark:bg-black">
      <div className="mx-auto max-w-[1440px] px-4 py-10 md:px-8">
        <header className="flex items-center justify-between gap-4 pb-8">
          <h1
            className={cn(
              "font-semibold text-[26px] leading-tight tracking-tight",
              INK
            )}
          >
            Cards and Media: current and improved
          </h1>
          <ThemeSwitch />
        </header>
        {PAIRS.map((pair, i) => {
          const letter = String.fromCharCode(65 + i);
          return (
            <section
              aria-label={pair.name}
              className={cn("border-t py-10", LINE)}
              id={letter.toLowerCase()}
              key={pair.name}
            >
              <h2
                className={cn("font-semibold text-[19px] tracking-tight", INK)}
              >
                {letter}. {pair.name}
              </h2>
              <p
                className={cn("mt-1 max-w-3xl text-[14px] leading-snug", SOFT)}
              >
                {pair.changed}
              </p>
              <div
                className={cn(
                  "mt-8 grid gap-x-12 gap-y-14",
                  !pair.wide && "lg:grid-cols-2"
                )}
              >
                <Side label="Now">{pair.now}</Side>
                <Side label="Improved">{pair.improved}</Side>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
