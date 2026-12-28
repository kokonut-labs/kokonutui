import { LockIcon } from "lucide-react";
import Image from "next/image";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  LINE,
  META,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { PRO_LANDING_URL } from "@/lib/pro-peeks";
import { cn } from "@/lib/utils";
import dark from "./meeting-recording-dark.webp";
import light from "./meeting-recording-light.webp";

const PRO_RED = "text-[#FF2D55]";
const FEATURES = [
  "Every speaker has a lane, so you see who talked and when",
  "Decisions sit on the timeline; press one to hear it",
  "Drag across the voices to cut a clip",
];

/** What the docs page would show: a still of the Pro page, no Pro code. */
export function MeetingRecordingPeek() {
  const fade =
    "h-auto w-full [mask-image:linear-gradient(#000_55%,transparent_92%)]";
  return (
    <figure className={cn("w-full border", LINE, CELL)}>
      <div
        className={cn(
          "flex h-10 items-center justify-between gap-4 border-b px-3.5",
          LINE
        )}
      >
        <span
          className={cn(
            MONO,
            "truncate text-[12px] text-black/55 dark:text-white/50"
          )}
        >
          npx shadcn@latest add @kokonutui-pro/meeting-recording
        </span>
        <span
          className={cn(
            MONO,
            "inline-flex shrink-0 items-center gap-1.5 text-[11.5px]",
            PRO_RED
          )}
        >
          <LockIcon aria-hidden className="size-3" />
          PRO
        </span>
      </div>
      <div className="relative p-2 md:p-4">
        <Image
          alt="Meeting Recording: four speakers on a timeline, above the transcript"
          className={cn("dark:hidden", fade)}
          sizes="(min-width: 1024px) 640px, 100vw"
          src={light}
        />
        <Image
          alt=""
          className={cn("hidden dark:block", fade)}
          sizes="(min-width: 1024px) 640px, 100vw"
          src={dark}
        />
        <span
          className={cn(
            MONO,
            "absolute bottom-[12%] left-1/2 inline-flex h-7 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 text-[11.5px] text-black/65 ring-1 ring-black/[0.08] dark:bg-[#1a1a1a] dark:text-white/65 dark:ring-white/[0.12]"
          )}
        >
          <LockIcon aria-hidden className="size-3" />
          Unlock with Pro
        </span>
      </div>
      <div className={cn("border-t px-3.5 pt-3 pb-1.5", LINE)}>
        <p className={META}>In Pro</p>
        <ul className="pt-1.5">
          {FEATURES.map((line) => (
            <li
              className={cn(
                "border-b py-2 text-[13.5px] leading-snug last:border-b-0",
                LINE,
                SOFT
              )}
              key={line}
            >
              {line}
            </li>
          ))}
        </ul>
      </div>
      <a
        className={cn(
          "flex h-10 items-center justify-between border-t px-3.5 font-medium text-[13px] hover:bg-[#FF2D55]/[0.06]",
          LINE,
          PRO_RED,
          EASE_COLORS,
          FOCUS_INSET
        )}
        href={PRO_LANDING_URL}
        rel="noopener"
        target="_blank"
      >
        Get Kokonut UI Pro
        <span className={cn(MONO, "text-[11px]")}>PRO</span>
      </a>
    </figure>
  );
}
