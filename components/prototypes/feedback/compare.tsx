"use client";

import { type ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { BannerUnfoldDemo } from "./banner-a";
import { BannerLaunchWeekDemo } from "./banner-b";
import { BannerFlyByDemo } from "./banner-c";
import { NotificationThreadsDemo } from "./notif-a";
import { NotificationCatchUpDemo } from "./notif-b";
import { NotificationPeopleDemo } from "./notif-c";
import { ProgressStagesDemo } from "./progress-a";
import { ProgressSpeedDemo } from "./progress-b";
import { ProgressFilmDemo } from "./progress-c";
import { SkeletonLoaderDemo } from "./skeleton-a";
import { SkeletonRowsDemo } from "./skeleton-b";
import { SkeletonPixelsDemo } from "./skeleton-c";
import { TourSpotlightDemo } from "./tour-a";
import { TourGuideDemo } from "./tour-b";
import { TourLabelsDemo } from "./tour-c";

interface Direction {
  name: string;
  idea: string;
  wins: string;
  costs: string;
  demo: ReactNode;
}

interface Piece {
  id: string;
  name: string;
  room: string;
  directions: Direction[];
}

const PIECES: Piece[] = [
  {
    id: "skeleton",
    name: "Skeleton Loader",
    room: "min-h-[600px]",
    directions: [
      {
        name: "Traced",
        idea: "Wrap your real content and the bones are measured from it. When data lands, each bone slides to its real line, then wipes away.",
        wins: "No skeleton markup to write or keep in sync",
        costs: "Needs sample data to measure before the first load",
        demo: <SkeletonLoaderDemo />,
      },
      {
        name: "One by one",
        idea: "What is known shows at once, only the unknown part is a bone. Rows load on their own, say when they are slow, and retry in place.",
        wins: "Covers slow and failed, which most skeletons forget",
        costs: "Quieter, and made for lists",
        demo: <SkeletonRowsDemo />,
      },
      {
        name: "Pixels",
        idea: "48 colors stand in for each photo, so the page has its real colors early. Photos then develop square by square.",
        wins: "The most striking one, great for galleries and shops",
        costs: "Needs a small color string per photo from your server",
        demo: <SkeletonPixelsDemo />,
      },
    ],
  },
  {
    id: "progress",
    name: "Progress Bar",
    room: "min-h-[480px]",
    directions: [
      {
        name: "Stages",
        idea: "One bar for a job with several steps, each as wide as the time it takes. Finished, the bar grows into the button you were waiting for.",
        wins: "Fits almost any app, closest to what people search for",
        costs: "The ending needs a clear next action",
        demo: <ProgressStagesDemo />,
      },
      {
        name: "Speed",
        idea: "Each tick stands as tall as the download was fast. Point at any tick to read its speed. Watch the bad patch in the middle.",
        wins: "Tells you why it is slow, not only how far it is",
        costs: "Only makes sense when there is a rate to show",
        demo: <ProgressSpeedDemo />,
      },
      {
        name: "Filmstrip",
        idea: "A video export shown as the video. Frames get their color as they render, then the strip becomes the scrubber.",
        wins: "Beautiful, and useful after it is done",
        costs: "Only for media",
        demo: <ProgressFilmDemo />,
      },
    ],
  },
  {
    id: "banner",
    name: "Announcement Bar",
    room: "min-h-[560px]",
    directions: [
      {
        name: "Unfolds",
        idea: "One line that unrolls into the news itself, with a drawing of the feature. Dismissed, it folds into a small New in the header.",
        wins: "Explains the feature without leaving the page",
        costs: "The drawing is something you make per launch",
        demo: <BannerUnfoldDemo />,
      },
      {
        name: "Launch week",
        idea: "Five days in one bar. The open day slides wide, today leads, and the next one counts down behind a lock.",
        wins: "Brings people back tomorrow",
        costs: "One occasion, a week long",
        demo: <BannerLaunchWeekDemo />,
      },
      {
        name: "Fly-by",
        idea: "A small plane tows the message in and holds it. Dismiss it and the plane takes the banner away.",
        wins: "People will remember it and share it",
        costs: "Playful, so not for every brand",
        demo: <BannerFlyByDemo />,
      },
    ],
  },
  {
    id: "tour",
    name: "Product Tour",
    room: "min-h-[600px]",
    directions: [
      {
        name: "Spotlight",
        idea: "One light moves from control to control, takes the shape of each and stretches on the way. Arrow keys work.",
        wins: "What people expect from a product tour, done well",
        costs: "The most familiar of the three",
        demo: <TourSpotlightDemo />,
      },
      {
        name: "Show, then do",
        idea: "A second cursor shows the move, then waits for you to do it. No Next button. Follow it: add a habit, name it, tick it.",
        wins: "People finish having already used the product",
        costs: "Each step needs a real action to listen for",
        demo: <TourGuideDemo />,
      },
      {
        name: "Labels",
        idea: "Nothing to click through. Press the help button, or hold ?, and a line is drawn from every control to a short note.",
        wins: "Useful on day one and on day ninety",
        costs: "Explains one toolbar, not a whole flow",
        demo: <TourLabelsDemo />,
      },
    ],
  },
  {
    id: "notifications",
    name: "Notification Center",
    room: "min-h-[640px]",
    directions: [
      {
        name: "Threads",
        idea: "Many pings about one page are one row. Open it to read them, answer an invite in place, and see a new one arrive.",
        wins: "Drops into any app header",
        costs: "The most familiar of the three",
        demo: <NotificationThreadsDemo />,
      },
      {
        name: "Catch up",
        idea: "One thing at a time, with enough around it to decide on the spot. Settle it or keep it for later.",
        wins: "Turns a list you avoid into a minute of work",
        costs: "No overview until the end",
        demo: <NotificationCatchUpDemo />,
      },
      {
        name: "People",
        idea: "Sorted by who, not by when. The ring has one piece per unread item and loses one each time you read.",
        wins: "Fresh, and very good for small teams",
        costs: "Needs a home for messages that come from no one",
        demo: <NotificationPeopleDemo />,
      },
    ],
  },
];

const LETTERS = ["A", "B", "C"];

export function Compare({ themeToggle }: { themeToggle?: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F4F4F5] pb-24 text-zinc-900 dark:bg-[#0C0C0E] dark:text-zinc-50">
      <nav className="sticky top-0 z-40 flex h-14 items-center gap-1 overflow-x-auto bg-[#F4F4F5]/95 px-4 sm:justify-center dark:bg-[#0C0C0E]/95">
        {PIECES.map((p) => (
          <a
            className="shrink-0 rounded-full px-3 py-2 font-medium text-[13.5px] text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-200/70 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            href={`#${p.id}`}
            key={p.id}
          >
            {p.name}
          </a>
        ))}
        {themeToggle}
      </nav>
      {PIECES.map((p) => (
        <Section key={p.id} piece={p} />
      ))}
    </div>
  );
}

function Section({ piece }: { piece: Piece }) {
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const now = piece.directions[index];
  // A shared link such as #tour-b opens that direction.
  useEffect(() => {
    const read = () => {
      const [id, letter] = window.location.hash.slice(1).split("-");
      if (id === piece.id && letter) {
        setIndex(Math.max(["a", "b", "c"].indexOf(letter), 0));
      }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [piece.id]);
  return (
    <section
      className="mx-auto max-w-[1040px] scroll-mt-16 px-3 pt-8 sm:px-6"
      id={piece.id}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-1">
        <h2 className="font-semibold text-[26px] leading-8 tracking-[-0.025em]">
          {piece.name}
        </h2>
        <div className="flex items-center gap-1">
          {piece.directions.map((d, i) => (
            <button
              aria-pressed={i === index}
              className={cn(
                "h-9 rounded-full px-3 font-medium text-[13.5px] outline-hidden transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400",
                i === index
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
              )}
              data-pick={`${piece.id}-${LETTERS[i].toLowerCase()}`}
              key={d.name}
              onClick={() => {
                setIndex(i);
                setRun((n) => n + 1);
              }}
              type="button"
            >
              {LETTERS[i]}
              <span className="max-sm:sr-only">, {d.name}</span>
            </button>
          ))}
          <button
            className="h-9 rounded-full px-3 font-medium text-[13.5px] text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-800"
            onClick={() => setRun((n) => n + 1)}
            type="button"
          >
            Replay
          </button>
        </div>
      </div>
      <div
        className={cn(
          "mt-4 flex items-center justify-center rounded-[28px] bg-white px-3 py-10 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] sm:px-10 dark:bg-[#141416] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
          piece.room
        )}
        data-stage={piece.id}
      >
        <div className="flex w-full justify-center" key={`${index}-${run}`}>
          {now.demo}
        </div>
      </div>
      <div className="mt-4 grid gap-x-10 gap-y-1.5 px-1 text-[14.5px] leading-[22px] sm:grid-cols-[1.4fr_1fr]">
        <p className="max-w-[62ch]">
          <span className="font-semibold">
            {LETTERS[index]}, {now.name}.
          </span>{" "}
          {now.idea}
        </p>
        <p className="text-zinc-600 dark:text-zinc-400">
          Good: {now.wins}.
          <br />
          Catch: {now.costs}.
        </p>
      </div>
    </section>
  );
}
