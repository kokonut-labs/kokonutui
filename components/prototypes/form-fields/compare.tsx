"use client";

import { RotateCcw } from "lucide-react";
import { type ComponentType, useState } from "react";
import { ThemeToggle } from "@/lib/theme-toggle";
import ColorA from "./color-a";
import ColorB from "./color-b";
import ColorC from "./color-c";
import OtpA from "./otp-a";
import OtpB from "./otp-b";
import OtpC from "./otp-c";
import PasswordA from "./password-a";
import PasswordB from "./password-b";
import PasswordC from "./password-c";
import PhoneA from "./phone-a";
import PhoneB from "./phone-b";
import PhoneC from "./phone-c";
import TagA from "./tag-a";
import TagB from "./tag-b";
import TagC from "./tag-c";

interface Direction {
  name: string;
  idea: string;
  Component: ComponentType;
}

const GROUPS: { slug: string; title: string; directions: Direction[] }[] = [
  {
    slug: "otp",
    title: "OTP Input",
    directions: [
      {
        name: "Combination lock",
        idea: "Each digit rolls its own drum. The right code opens the shackle.",
        Component: OtpA,
      },
      {
        name: "From Messages",
        idea: "Tap the code you just received and its digits fly into the slots.",
        Component: OtpB,
      },
      {
        name: "Riding tile",
        idea: "No boxes. One tile moves ahead of you, then reads the code back.",
        Component: OtpC,
      },
    ],
  },
  {
    slug: "password",
    title: "Password Input",
    directions: [
      {
        name: "Watchful eye",
        idea: "The eye is shut while the password is hidden. Open it and it follows your caret. One hint at a time underneath.",
        Component: PasswordA,
      },
      {
        name: "Slide to check",
        idea: "Slide over the dots and only the letters under your finger open up, so nobody reads it over your shoulder.",
        Component: PasswordB,
      },
      {
        name: "Letter by letter",
        idea: "The repeat row links each letter to the one above, so a typo shows where it is. When both match, the rows become one.",
        Component: PasswordC,
      },
    ],
  },
  {
    slug: "phone",
    title: "Phone Input",
    directions: [
      {
        name: "Flying flag",
        idea: "Type or paste a number with its code and the right flag catches the wind. The country list opens inside the field.",
        Component: PhoneA,
      },
      {
        name: "Dot map",
        idea: "The dialling code flies the map to its country and tells you what time it is there before you call.",
        Component: PhoneB,
      },
      {
        name: "One-row sign-in",
        idea: "Send, and the number moves up while the same field opens into six slots for the code.",
        Component: PhoneC,
      },
    ],
  },
  {
    slug: "tag",
    title: "Tag Input",
    directions: [
      {
        name: "Outline to ink",
        idea: "Text is already a tag while you write it, in outline. Enter fills it in, Backspace melts the last one back to text.",
        Component: TagA,
      },
      {
        name: "Folding guest list",
        idea: "Invite by email. Leave the field and everyone folds into a stack of faces and one sentence.",
        Component: TagB,
      },
      {
        name: "Five slots",
        idea: "Tap a topic and it flies to the next free slot, landing as a tile. Tap the tile to send it home.",
        Component: TagC,
      },
    ],
  },
  {
    slug: "color",
    title: "Color Picker",
    directions: [
      {
        name: "Called by name",
        idea: "The picker people expect, with the color on top under its own name. The handle lifts above your finger while you drag.",
        Component: ColorA,
      },
      {
        name: "Brand scale",
        idea: "One color in, eleven shades out. Slide along them, turn the hue, and copy the set for Tailwind.",
        Component: ColorB,
      },
      {
        name: "From a photo",
        idea: "Five pins find the colors in a photo. Drag one and a loupe shows the exact pixel under it.",
        Component: ColorC,
      },
    ],
  },
];

function Stage({
  letter,
  direction,
}: {
  letter: string;
  direction: Direction;
}) {
  const [round, setRound] = useState(0);
  const { Component } = direction;
  return (
    <section className="flex min-w-0 flex-col bg-white dark:bg-black">
      <header className="flex items-start justify-between gap-4 p-5">
        <div>
          <h3 className="font-medium text-black text-sm dark:text-white">
            {letter}. {direction.name}
          </h3>
          <p className="mt-1 text-pretty text-[13px] text-black/60 leading-snug dark:text-white/60">
            {direction.idea}
          </p>
        </div>
        <button
          aria-label={`Reset ${direction.name}`}
          className="relative rounded-md p-1.5 text-black/50 outline-none after:absolute after:-inset-2 hover:text-black focus-visible:ring-2 focus-visible:ring-black/30 dark:text-white/50 dark:focus-visible:ring-white/40 dark:hover:text-white"
          onClick={() => setRound(round + 1)}
          type="button"
        >
          <RotateCcw aria-hidden className="size-3.5" />
        </button>
      </header>
      <div
        className="flex min-h-[460px] flex-1 items-center justify-center px-4 pt-2 pb-10"
        data-stage={letter}
      >
        <Component key={round} />
      </div>
    </section>
  );
}

export default function Compare() {
  return (
    <main className="min-h-dvh bg-white dark:bg-black">
      <nav className="sticky top-0 z-50 flex items-center gap-5 overflow-x-auto border-black/[0.13] border-b bg-white px-5 py-3 text-sm dark:border-white/[0.14] dark:bg-black">
        {GROUPS.map((group) => (
          <a
            className="whitespace-nowrap text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white"
            href={`#${group.slug}`}
            key={group.slug}
          >
            {group.title}
          </a>
        ))}
        <span className="ml-auto">
          <ThemeToggle />
        </span>
      </nav>
      {GROUPS.map((group) => (
        <div className="scroll-mt-14" id={group.slug} key={group.slug}>
          <h2 className="px-5 pt-14 pb-6 font-medium text-3xl text-black tracking-tight dark:text-white">
            {group.title}
          </h2>
          <div className="grid gap-px border-black/[0.13] border-y bg-black/[0.13] xl:grid-cols-3 dark:border-white/[0.14] dark:bg-white/[0.14]">
            {group.directions.map((direction, i) => (
              <Stage
                direction={direction}
                key={direction.name}
                letter={"ABC"[i]}
              />
            ))}
          </div>
        </div>
      ))}
    </main>
  );
}
