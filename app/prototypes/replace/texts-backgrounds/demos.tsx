"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import EditableTitle from "./editable-title";
import FindInText from "./find-in-text";
import TextSelectionMenu from "./selection-menu";
import StatusPill, { type Status } from "./status-pill";

/** A Notionists face by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string, tint: string) =>
  `url(https://api.dicebear.com/9.x/notionists/png?seed=${name}&size=128&scale=138&translateY=6&backgroundColor=${tint})`;

export function EditableTitleDemo() {
  const [name, setName] = useState("Summer in Lisbon");
  return (
    <div className="w-full max-w-[460px]">
      {/* The same name in the tab, to show it follows every letter. */}
      <div className="flex items-end pl-5 text-[13px]">
        <span className="relative z-10 max-w-[210px] truncate rounded-t-[14px] bg-white px-4 pt-2.5 pb-2 font-medium text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08)] [clip-path:inset(-2px_-2px_0_-2px)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]">
          {name || "Untitled"}
        </span>
        <span className="truncate px-4 pt-2.5 pb-2 text-zinc-500 dark:text-zinc-400">
          Packing list
        </span>
        <span className="hidden truncate px-4 pt-2.5 pb-2 text-zinc-500 sm:block dark:text-zinc-400">
          Budget
        </span>
      </div>
      <div className="rounded-[24px] bg-white px-7 pt-8 pb-9 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-24px_rgb(0_0_0/0.25)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]">
        <EditableTitle
          className="font-semibold text-[34px] text-zinc-900 leading-[1.12] tracking-[-0.03em] dark:text-zinc-50"
          onDraftChange={setName}
          onValueChange={setName}
        />
        <p className="mt-3 text-[15px] text-zinc-600 leading-[1.6] dark:text-zinc-400">
          Nine days in June. Sofia books the flat in Alfama, Theo finds the
          sardines, and nobody brings a laptop.
        </p>
      </div>
    </div>
  );
}

const ANSWERS: Record<string, string> = {
  "Say it simply":
    "Our blood carries oxygen with iron, and iron turns red. An octopus uses copper, and copper turns blue.",
  "Is this true?":
    "Yes. The copper protein is called hemocyanin. It works better than ours in cold water with little oxygen.",
};

export function TextSelectionMenuDemo() {
  return (
    <TextSelectionMenu
      className="w-full max-w-[460px] pt-20 text-zinc-800 dark:text-zinc-200"
      defaultMarks={[{ text: "prefers to crawl", color: "green" }]}
      defaultSelection="its blood is blue"
      onAsk={(question) =>
        new Promise((resolve) => {
          setTimeout(
            () =>
              resolve(
                ANSWERS[question] ??
                  "This is a demo, so there is no model behind it. Pass your own onAsk and the answer shows up here."
              ),
            900
          );
        })
      }
    >
      <h3 className="font-semibold text-[26px] text-zinc-900 leading-[1.15] tracking-[-0.025em] dark:text-zinc-50">
        Three hearts
      </h3>
      <p className="mt-3 text-pretty text-[17px] leading-[1.65]">
        An octopus has three hearts, and its blood is blue. Two hearts feed the
        gills and one feeds the rest of the body. That last one stops when the
        animal swims, which is why an octopus prefers to crawl.
      </p>
      <p className="mt-3 text-pretty text-[17px] leading-[1.65]">
        Most of its nerve cells are in its arms, so each arm can taste, touch
        and decide a little on its own.
      </p>
    </TextSelectionMenu>
  );
}

const STATUSES: { status: Status; name: string; detail?: string }[] = [
  { status: "connecting", name: "Connecting" },
  { status: "online", name: "Online", detail: "24 ms" },
  { status: "degraded", name: "Unstable", detail: "480 ms" },
  { status: "offline", name: "Offline" },
];
const THEO: Status[] = ["online", "degraded", "online", "connecting"];

export function StatusPillDemo() {
  const [status, setStatus] = useState<Status>("online");
  const [theo, setTheo] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const id = setInterval(() => setTheo((i) => (i + 1) % THEO.length), 3600);
    return () => {
      clearInterval(id);
      clearTimeout(timer.current);
    };
  }, []);
  const pick = (next: Status) => {
    clearTimeout(timer.current);
    setStatus(next);
  };
  const retry = () => {
    pick("connecting");
    timer.current = setTimeout(() => setStatus("online"), 1900);
  };
  const people: {
    name: string;
    tint: string;
    status: Status;
    detail?: string;
  }[] = [
    { name: "Maya", tint: "ffdfbf", status: "online", detail: "31 ms" },
    {
      name: "Theo",
      tint: "b6e3f4",
      status: THEO[theo],
      detail: { online: "58 ms", degraded: "610 ms" }[THEO[theo] as string],
    },
  ];

  return (
    <div className="flex w-full max-w-[400px] flex-col items-center gap-7">
      <StatusPill
        detail={STATUSES.find((item) => item.status === status)?.detail}
        onRetry={retry}
        size="lg"
        status={status}
      />
      <fieldset className="flex rounded-full bg-zinc-100 p-1 dark:bg-white/[0.07]">
        <legend className="sr-only">Your connection</legend>
        {STATUSES.map((item) => (
          <button
            aria-pressed={status === item.status}
            className={cn(
              "h-9 rounded-full px-3 text-[13px] outline-none transition-[background-color,color] duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900 sm:px-4 dark:focus-visible:ring-zinc-100",
              status === item.status
                ? "bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_3px_rgb(0_0_0/0.08)] dark:bg-zinc-700 dark:text-white"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            )}
            key={item.status}
            onClick={() => pick(item.status)}
            type="button"
          >
            {item.name}
          </button>
        ))}
      </fieldset>
      <ul className="w-full rounded-[24px] bg-white px-4 py-1.5 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-24px_rgb(0_0_0/0.25)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]">
        {people.map((person) => (
          <li
            className="flex h-16 items-center gap-3 border-black/[0.07] border-b text-[15px] text-zinc-900 last:border-0 dark:border-white/10 dark:text-zinc-100"
            key={person.name}
          >
            <span
              aria-hidden
              className="size-10 rounded-full bg-center bg-cover bg-zinc-200 outline outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
              style={{ backgroundImage: face(person.name, person.tint) }}
            />
            <span className="flex-1 font-medium">{person.name}</span>
            <StatusPill
              detail={person.detail}
              size="sm"
              status={person.status}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

const LEASE: { title: string; text: string }[] = [
  {
    title: "1. The flat",
    text: "Two rooms on the third floor, with a balcony that faces the bakery. The deposit covers the flat and everything on the list you both signed.",
  },
  {
    title: "2. Rent",
    text: "Rent is $1,450 a month, due on the 1st. After the 5th, a late fee of $40 is added. Late rent is never taken from the deposit.",
  },
  {
    title: "3. Deposit",
    text: "You pay a deposit of $1,450 before you get the keys. It comes back within 14 days of moving out, by bank transfer.",
  },
  {
    title: "4. Repairs",
    text: "Tell us within two days when something breaks. We pay for normal wear. Broken windows and lost keys can be taken from the deposit, with a receipt.",
  },
  {
    title: "5. Pets",
    text: "One cat or one small dog is welcome. There is no extra deposit for a pet, but the piano upstairs does make some dogs sing.",
  },
  {
    title: "6. Moving out",
    text: "Give us 30 days of notice in writing. We walk through the flat together, and you leave with a signed copy of what was agreed.",
  },
];

export function FindInTextDemo() {
  return (
    <FindInText defaultQuery="deposit" label="Rental agreement">
      {LEASE.map((part) => (
        <div className="mb-5 last:mb-0" key={part.title}>
          <h3 className="font-semibold text-[15px]">{part.title}</h3>
          <p className="mt-1 text-pretty text-[15px] text-zinc-700 leading-[1.65] dark:text-zinc-300">
            {part.text}
          </p>
        </div>
      ))}
    </FindInText>
  );
}
