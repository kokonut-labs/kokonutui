import type { Metadata } from "next";
import type { ReactNode } from "react";
import AccountCard from "@/components/kokonutui/account-card";
import ContactSheet from "@/components/kokonutui/contact-sheet";
import LiquidGauge from "@/components/kokonutui/liquid-gauge";
import PhotoStraighten from "@/components/kokonutui/photo-straighten";
import { INK, LINE, META, SOFT } from "@/components/landing/home/styles";
import { ProPeek } from "@/components/mdx/pro-peek";
import { cn } from "@/lib/utils";
import LinkPreviewCard from "./link-preview-card";
import MasonryGallery from "./masonry-gallery";
import { MeetingRecordingPeek } from "./meeting-recording-peek";
import PhotoFilters from "./photo-filters";
import { ThemeSwitch } from "./theme-switch";
import WeatherCard from "./weather-card";

export const metadata: Metadata = {
  title: "Cards and Media: before and after",
  robots: { index: false, follow: false },
};

interface Side {
  name: string;
  note: string;
  part: ReactNode;
}

const PAIRS: { before: Side; after: Side }[] = [
  {
    before: {
      name: "Account Card",
      note: "Made for Postrippl. Few other apps need it.",
      part: <AccountCard />,
    },
    after: {
      name: "Link Preview Card",
      note: "Press × then pick a link, or paste your own. The arrows fold the picture away.",
      part: <LinkPreviewCard />,
    },
  },
  {
    before: {
      name: "Contact Sheet",
      note: "Only speaks to photographers.",
      part: <ContactSheet />,
    },
    after: {
      name: "Masonry Gallery",
      note: "Pick a filter, then press a photo: it takes two columns and the others make room.",
      part: <MasonryGallery />,
    },
  },
  {
    before: {
      name: "Liquid Gauge",
      note: "The liquid cuts through its own number.",
      part: <LiquidGauge />,
    },
    after: {
      name: "Weather Card",
      note: "Drag across it to run through the day. It rains around 4 PM.",
      part: <WeatherCard />,
    },
  },
  {
    before: {
      name: "Photo Straighten",
      note: "One small step of a photo editor.",
      part: <PhotoStraighten />,
    },
    after: {
      name: "Photo Filters",
      note: "Swipe across the photo, hold it to see the original, drag the bar for strength.",
      part: <PhotoFilters />,
    },
  },
  {
    before: {
      name: "Audio Player Card (Pro preview)",
      note: "January adds a free Audio Player that plays real sound.",
      part: (
        <div className="-my-6 w-full">
          <ProPeek name="audio-player-card" />
        </div>
      ),
    },
    after: {
      name: "Meeting Recording (Pro preview)",
      note: "Already built for the January Pro release. This is a picture of it.",
      part: <MeetingRecordingPeek />,
    },
  },
];

function Half({ side, label }: { side: Side; label: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <p className={META}>{label}</p>
      <h2 className={cn("mt-1 font-semibold text-[19px] tracking-tight", INK)}>
        {side.name}
      </h2>
      <p className={cn("mt-1 text-[14px] leading-snug lg:min-h-10", SOFT)}>
        {side.note}
      </p>
      <div className="flex flex-1 items-start justify-center pt-8">
        {side.part}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <main className="min-h-dvh bg-white dark:bg-black">
      <div className="mx-auto max-w-[1440px] px-4 py-10 md:px-8">
        <header className="flex items-center justify-between gap-4 pb-8">
          <h1
            className={cn(
              "font-semibold text-[26px] leading-tight tracking-tight",
              INK
            )}
          >
            Cards and Media: before and after
          </h1>
          <ThemeSwitch />
        </header>
        {PAIRS.map(({ before, after }) => (
          <section
            aria-label={`${before.name} to ${after.name}`}
            className={cn(
              "grid gap-x-12 gap-y-14 border-t py-10 lg:grid-cols-2",
              LINE
            )}
            key={before.name}
          >
            <Half label="Now" side={before} />
            <Half label="Proposal" side={after} />
          </section>
        ))}
      </div>
    </main>
  );
}
