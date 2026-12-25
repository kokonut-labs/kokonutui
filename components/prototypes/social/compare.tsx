"use client";

import { type ComponentType, useState } from "react";
import { cn } from "@/lib/utils";
import AudioArticle from "./audio-a";
import AudioVoiceNote from "./audio-b";
import AudioBook from "./audio-c";
import AvatarsFan from "./avatars-a";
import AvatarsPresence from "./avatars-b";
import AvatarsJoin from "./avatars-c";
import CommentsBranches from "./comments-a";
import CommentsMargin from "./comments-b";
import CommentsResolve from "./comments-c";
import ReactionsRow from "./reactions-a";
import ReactionsTapback from "./reactions-b";
import ReactionsLive from "./reactions-c";
import VideoDock from "./video-a";
import VideoChapters from "./video-b";
import VideoFilmstrip from "./video-c";

interface Option {
  name: string;
  Part: ComponentType;
  what: string;
  best: string;
  cost: string;
}

const SETS: { id: string; title: string; options: Option[] }[] = [
  {
    id: "video",
    title: "Video Player",
    options: [
      {
        name: "Dock",
        Part: VideoDock,
        what: "A play pill opens into the controls, then thins to a line while you watch. Hover the line for the real frame at that second.",
        best: "Any page with one video on it",
        cost: "The closest to a player people already know",
      },
      {
        name: "Chapters",
        Part: VideoChapters,
        what: "The chapter list is the timeline. Each row fills as it plays, and you can drag inside a row.",
        best: "Courses, tutorials, product tours",
        cost: "Needs chapters and more width",
      },
      {
        name: "Filmstrip",
        Part: VideoFilmstrip,
        what: "Pull or flick the film under a fixed needle, like the photo roll on a phone.",
        best: "Clips and footage where the exact frame matters",
        cost: "Slow for jumping far in a long video",
      },
    ],
  },
  {
    id: "audio",
    title: "Audio Player",
    options: [
      {
        name: "Listen to article",
        Part: AudioArticle,
        what: "The play button rides down the margin beside the sentence being read. Drag it to any line.",
        best: "Blogs, news, docs",
        cost: "Needs the time of each sentence",
      },
      {
        name: "Voice note",
        Part: AudioVoiceNote,
        what: "The bars rise under your finger like a lens, and the length turns into a speed button while it plays.",
        best: "Chat and support inboxes",
        cost: "Built for short clips only",
      },
      {
        name: "Audiobook",
        Part: AudioBook,
        what: "A ruler you flick under a needle. Jump by accident and a button takes you back to where you were.",
        best: "Long audio: books, podcasts, lessons",
        cost: "The biggest of the three",
      },
    ],
  },
  {
    id: "comments",
    title: "Comment Thread",
    options: [
      {
        name: "Branches",
        Part: CommentsBranches,
        what: "Replies hang from one drawn line. Hover the line to see the branch, press it to fold it into faces.",
        best: "Forums, blogs, communities",
        cost: "Gets narrow after three levels on a phone",
      },
      {
        name: "Margin",
        Part: CommentsMargin,
        what: "Comments sit level with the words they are about. Select any words to start a new one.",
        best: "Docs, contracts, editors",
        cost: "On phones the comments move under the text",
      },
      {
        name: "Resolve",
        Part: CommentsResolve,
        what: "One short conversation that shuts into a single line when it’s settled.",
        best: "Tasks, design review, orders",
        cost: "No nested replies",
      },
    ],
  },
  {
    id: "reactions",
    title: "Emoji Reactions",
    options: [
      {
        name: "Row",
        Part: ReactionsRow,
        what: "The add button opens into the picker and your pick drops into the row. One label slides along to say who reacted.",
        best: "Comments, feeds, team chat",
        cost: "The most familiar pattern",
      },
      {
        name: "Tapback",
        Part: ReactionsTapback,
        what: "Hold a message to lift it out of the chat, then stick a reaction on its corner.",
        best: "Direct messages and phones",
        cost: "The hold has to be discovered, so there’s a button on hover",
      },
      {
        name: "Live",
        Part: ReactionsLive,
        what: "Tap to send one up, hold and they keep coming. Keys warm up with what the room is sending.",
        best: "Streams, webinars, calls",
        cost: "Only makes sense when people watch together",
      },
    ],
  },
  {
    id: "avatars",
    title: "Avatar Group",
    options: [
      {
        name: "Fan",
        Part: AvatarsFan,
        what: "Point at the stack and it opens. One name follows you along it, and +4 deals out the rest.",
        best: "Anywhere you list people",
        cost: "Names need a pointer or a tap",
      },
      {
        name: "Who’s here",
        Part: AvatarsPresence,
        what: "Open the stack and every face walks to its row in the list. Someone new arrives after a few seconds.",
        best: "Shared docs, boards, dashboards",
        cost: "Needs live data to be worth it",
      },
      {
        name: "Join",
        Part: AvatarsJoin,
        what: "Say yes and your face leaves the button and takes the front seat.",
        best: "Events, groups, waitlists",
        cost: "More of a card than a group on its own",
      },
    ],
  },
];

function Direction({ id, title, options }: (typeof SETS)[number]) {
  const [at, setAt] = useState(0);
  const option = options[at];
  const Part = option.Part;
  return (
    <section
      className="scroll-mt-24 border-zinc-200 border-t py-10 dark:border-zinc-800"
      id={id}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h2 className="font-semibold text-2xl tracking-tight">{title}</h2>
        <div
          aria-label={`${title} directions`}
          className="flex gap-1 rounded-full bg-zinc-100 p-1 dark:bg-zinc-900"
          role="tablist"
        >
          {options.map((o, i) => (
            <button
              aria-selected={i === at}
              className={cn(
                "h-9 rounded-full px-3.5 font-medium text-[13.5px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100",
                i === at
                  ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-zinc-700 dark:text-white"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              )}
              data-pick={`${id}-${"abc"[i]}`}
              key={o.name}
              onClick={() => setAt(i)}
              role="tab"
              type="button"
            >
              {"ABC"[i]} <span className="max-sm:hidden">{o.name}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 max-w-2xl text-pretty text-[15px] text-zinc-600 leading-relaxed dark:text-zinc-400">
        <span className="font-medium text-zinc-900 sm:hidden dark:text-zinc-100">
          {option.name}.{" "}
        </span>
        {option.what}
      </p>
      <div
        className="mt-6 flex min-h-[460px] items-center justify-center py-10"
        data-stage={id}
        key={at}
      >
        <Part />
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-1 text-[14px]">
        <div className="flex gap-2">
          <dt className="text-zinc-500 dark:text-zinc-400">Best for</dt>
          <dd>{option.best}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-zinc-500 dark:text-zinc-400">Trade-off</dt>
          <dd>{option.cost}</dd>
        </div>
      </dl>
    </section>
  );
}

export function Compare() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-28 pb-24 text-zinc-900 sm:px-8 dark:text-zinc-100">
      <h1 className="text-balance font-semibold text-4xl tracking-tight">
        Five social and media components
      </h1>
      <p className="mt-3 mb-10 max-w-2xl text-pretty text-[16px] text-zinc-600 leading-relaxed dark:text-zinc-400">
        Three directions each. Flip between them, play with them, and pick one
        letter per component.
      </p>
      {SETS.map((s) => (
        <Direction key={s.id} {...s} />
      ))}
    </div>
  );
}
