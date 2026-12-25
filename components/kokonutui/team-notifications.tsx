"use client";

/**
 * @author: @kokonutui
 * @description: Team Notifications
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { BellOff, BellRing, Check } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, type KeyboardEvent, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * People: sorted by who, not by when. The ring around a face has one piece
 * per thing you haven't read, and loses a piece each time you read one. Mute
 * someone and their ring goes quiet without losing anything.
 */

export interface TeamNote {
  id: string;
  text: string;
  where: string;
  /** "4 min ago", "yesterday". */
  time: string;
  read?: boolean;
}

export interface TeamMember {
  name: string;
  role: string;
  image: string;
  /** Background class behind the face. */
  tint?: string;
  /** Four or fewer fit without scrolling. */
  notes: TeamNote[];
}

export interface TeamNotificationsProps
  extends Omit<ComponentProps<"section">, "children"> {
  /** Up to five people. */
  people?: TeamMember[];
  onReadChange?: (ids: string[], read: boolean) => void;
  onMuteChange?: (name: string, muted: boolean) => void;
}

const face = (name: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${name}&size=96`;

const PEOPLE: TeamMember[] = [
  {
    name: "Rosa",
    role: "Design",
    image: face("Rosa"),
    tint: "bg-emerald-200",
    notes: [
      {
        id: "r1",
        text: "Moved your card to Ready to ship",
        where: "Onboarding",
        time: "4 min ago",
      },
      {
        id: "r2",
        text: "Left two comments on the empty state",
        where: "Onboarding",
        time: "18 min ago",
      },
      {
        id: "r3",
        text: "Shared 14 icons with you",
        where: "Icon set",
        time: "1 h ago",
      },
    ],
  },
  {
    name: "Leo",
    role: "Engineering",
    image: face("Leo"),
    tint: "bg-orange-200",
    notes: [
      {
        id: "l1",
        text: "Asked for your review on the new checkout",
        where: "Payments",
        time: "26 min ago",
      },
      {
        id: "l2",
        text: "Fixed the bug you reported",
        where: "Payments",
        time: "2 h ago",
      },
    ],
  },
  {
    name: "Noor",
    role: "Support",
    image: face("Noor"),
    tint: "bg-sky-200",
    notes: [
      {
        id: "n1",
        text: "Passed you a customer who can't log in",
        where: "Inbox",
        time: "35 min ago",
      },
    ],
  },
  {
    name: "Kai",
    role: "Marketing",
    image: face("Kai"),
    tint: "bg-violet-200",
    notes: [
      {
        id: "k1",
        text: "Scheduled the launch post for Thursday, 9:00",
        where: "Launch",
        time: "3 h ago",
      },
      {
        id: "k2",
        text: "Needs one line about you for the site",
        where: "Team page",
        time: "5 h ago",
      },
      {
        id: "k3",
        text: "Added you to the podcast on 14 January",
        where: "Launch",
        time: "6 h ago",
      },
      {
        id: "k4",
        text: "Liked your draft",
        where: "Newsletter",
        time: "7 h ago",
      },
    ],
  },
  {
    name: "Jun",
    role: "Finance",
    image: face("Jun"),
    tint: "bg-rose-200",
    notes: [
      {
        id: "j1",
        text: "Approved your travel request",
        where: "Expenses",
        time: "yesterday",
        read: true,
      },
    ],
  },
];

/** Notes read here, on top of what the data says. */
const readIn = (people: TeamMember[], marks: Record<string, boolean>) =>
  new Set(
    people.flatMap((p) =>
      p.notes.filter((n) => marks[n.id] ?? n.read).map((n) => n.id)
    )
  );
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOLD = { duration: 0.32, ease: [0.32, 0.72, 0, 1] } as const;
const R = 29;
const SIZE = 64;
const GAP_DEG = 13;

export default function TeamNotifications({
  people = PEOPLE,
  onReadChange,
  onMuteChange,
  className,
  ...props
}: TeamNotificationsProps) {
  const [selected, setSelected] = useState(0);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const read = readIn(people, marks);
  const [muted, setMuted] = useState<Set<string>>(() => new Set());
  const [direction, setDirection] = useState(1);
  const person = people[selected];
  const quiet = muted.has(person.name);
  const left = (p: TeamMember) => p.notes.filter((n) => !read.has(n.id)).length;
  const total = people.reduce(
    (n, p) => n + (muted.has(p.name) ? 0 : left(p)),
    0
  );

  const pick = (i: number) => {
    if (i !== selected) {
      setDirection(i > selected ? 1 : -1);
      setSelected(i);
    }
  };
  const mark = (ids: string[], to: boolean) => {
    setMarks((all) => ({
      ...all,
      ...Object.fromEntries(ids.map((id) => [id, to])),
    }));
    onReadChange?.(ids, to);
  };
  const readAll = () =>
    mark(
      people
        .flatMap((p) => p.notes.map((n) => n.id))
        .filter((id) => !read.has(id)),
      true
    );
  const mute = () => {
    const next = new Set(muted);
    if (!next.delete(person.name)) {
      next.add(person.name);
    }
    setMuted(next);
    onMuteChange?.(person.name, !quiet);
  };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) {
      e.preventDefault();
      const next = (selected + step + people.length) % people.length;
      pick(next);
      (e.currentTarget.children[next] as HTMLElement)?.focus();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Notifications by person"
        {...props}
        className={cn(
          "w-full max-w-[424px] overflow-hidden rounded-[28px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_20px_48px_-16px_rgb(0_0_0/0.2)] dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]",
          className
        )}
      >
        <header className="flex h-[60px] items-center justify-between pr-4 pl-5">
          <h3 className="font-semibold text-[17px] tracking-[-0.015em]">
            {total === 0
              ? "You're all caught up"
              : `${total} new from your team`}
          </h3>
          {(total > 0 || people === PEOPLE) && (
            <button
              className="h-8 rounded-full px-2.5 text-[13px] text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              onClick={total === 0 ? () => setMarks({}) : readAll}
              type="button"
            >
              {total === 0 ? "Reset" : "Read all"}
            </button>
          )}
        </header>

        <div
          aria-label="People"
          className="grid px-3 pb-3"
          onKeyDown={keys}
          role="tablist"
          style={{
            gridTemplateColumns: `repeat(${Math.max(people.length, 5)}, minmax(0, 1fr))`,
          }}
        >
          {people.map((p, i) => {
            const on = i === selected;
            const count = left(p);
            return (
              <button
                aria-label={`${p.name}, ${count} unread${muted.has(p.name) ? ", muted" : ""}`}
                aria-selected={on}
                className="group flex flex-col items-center rounded-2xl py-2 outline-hidden transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400/60"
                key={p.name}
                onClick={() => pick(i)}
                role="tab"
                tabIndex={on ? 0 : -1}
                type="button"
              >
                <span className="relative flex size-16 items-center justify-center max-sm:size-[58px]">
                  <Ring muted={muted.has(p.name)} notes={p.notes} read={read} />
                  {/* biome-ignore lint/performance/noImgElement: works with any avatar host. */}
                  <img
                    alt=""
                    className={cn(
                      "size-[50px] rounded-full object-cover transition-[opacity,filter] duration-300 max-sm:size-[45px]",
                      p.tint,
                      !on && "opacity-55 group-hover:opacity-90",
                      muted.has(p.name) && "grayscale"
                    )}
                    draggable={false}
                    height={96}
                    src={p.image}
                    width={96}
                  />
                  <AnimatePresence>
                    {muted.has(p.name) && (
                      <motion.span
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute right-0 bottom-0 flex size-5 items-center justify-center rounded-full bg-zinc-700 text-white ring-2 ring-white dark:ring-zinc-900"
                        exit={{ scale: 0.7, opacity: 0 }}
                        initial={{ scale: 0.7, opacity: 0 }}
                        transition={{ duration: 0.2, ease: EASE_OUT }}
                      >
                        <BellOff aria-hidden="true" className="size-3" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span
                  className={cn(
                    "mt-1.5 text-[13px] leading-[18px] transition-colors duration-200",
                    on
                      ? "font-medium text-zinc-900 dark:text-zinc-50"
                      : "font-medium text-zinc-500 dark:text-zinc-400"
                  )}
                >
                  {p.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative h-[292px] border-zinc-100 border-t bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-800/30">
          <AnimatePresence custom={direction} initial={false} mode="popLayout">
            <motion.div
              animate={{ x: 0, opacity: 1 }}
              className="absolute inset-0 flex flex-col p-2"
              custom={direction}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              initial={{ x: direction * 24, opacity: 0 }}
              key={person.name}
              role="tabpanel"
              transition={FOLD}
            >
              <ul className="min-h-0 flex-1 overflow-y-auto">
                {person.notes.map((note) => (
                  <NoteRow
                    key={note.id}
                    note={note}
                    onToggle={() => mark([note.id], !read.has(note.id))}
                    unread={!read.has(note.id)}
                  />
                ))}
                {person.notes.length === 0 && (
                  <li className="px-3 pt-3 text-[14px] text-zinc-500 dark:text-zinc-400">
                    Nothing from {person.name} yet
                  </li>
                )}
              </ul>
              <div className="flex h-11 items-center justify-between pr-1 pl-3 text-[13.5px]">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {quiet ? "Muted. Nothing is lost" : person.role}
                </span>
                <button
                  aria-pressed={quiet}
                  className="flex h-9 items-center gap-1.5 rounded-full px-3 font-medium text-zinc-700 outline-hidden transition-colors duration-150 hover:bg-zinc-200/70 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-200 dark:hover:bg-zinc-700/60"
                  onClick={mute}
                  type="button"
                >
                  {quiet ? (
                    <BellRing aria-hidden="true" className="size-3.5" />
                  ) : (
                    <BellOff aria-hidden="true" className="size-3.5" />
                  )}
                  {quiet ? "Unmute" : `Mute ${person.name}`}
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </MotionConfig>
  );
}

function NoteRow({
  note,
  unread,
  onToggle,
}: {
  note: TeamNote;
  unread: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <button
        aria-label={`${note.text}. ${unread ? "Unread, mark as read" : "Read, mark as unread"}`}
        className="group flex h-[57px] w-full items-center gap-3 rounded-2xl px-3 text-left outline-hidden transition-colors duration-150 hover:bg-zinc-200/50 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:hover:bg-zinc-800"
        onClick={onToggle}
        type="button"
      >
        <span
          className={cn(
            "min-w-0 flex-1 transition-opacity duration-200",
            !unread && "opacity-65"
          )}
        >
          <span className="block truncate font-medium text-[14.5px] leading-5">
            {note.text}
          </span>
          <span className="block truncate text-[13px] text-zinc-600 leading-[18px] dark:text-zinc-400">
            {note.where}, {note.time}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200",
            unread
              ? "border-zinc-300 text-transparent group-hover:border-[#F0562B] group-hover:text-[#F0562B] dark:border-zinc-600"
              : "border-transparent text-zinc-400"
          )}
        >
          <Check className="size-3.5" strokeWidth={2.5} />
        </span>
      </button>
    </li>
  );
}

/** One arc per notification; a read one fades back to the track color. */
function Ring({
  notes,
  read,
  muted,
}: {
  notes: TeamNote[];
  read: Set<string>;
  muted: boolean;
}) {
  const n = notes.length;
  const sweep = 360 / n;
  const around = 2 * Math.PI * R;
  const arc = n === 1 ? around : ((sweep - GAP_DEG) / 360) * around;
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 h-full w-full -rotate-90"
      fill="none"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
    >
      {notes.map((note, i) => {
        const unread = !read.has(note.id);
        const turn = n === 1 ? 0 : i * sweep + GAP_DEG / 2;
        return (
          <g
            key={note.id}
            transform={`rotate(${turn} ${SIZE / 2} ${SIZE / 2})`}
          >
            <circle
              className="stroke-zinc-200 dark:stroke-zinc-700"
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              strokeDasharray={`${arc} ${around}`}
              strokeLinecap="round"
              strokeWidth={2.5}
            />
            <motion.circle
              animate={{
                strokeDashoffset: unread ? 0 : arc,
                opacity: unread ? 1 : 0,
              }}
              className={cn(
                "transition-[stroke] duration-300",
                muted
                  ? "stroke-zinc-400 dark:stroke-zinc-500"
                  : "stroke-[#F0562B]"
              )}
              cx={SIZE / 2}
              cy={SIZE / 2}
              initial={false}
              r={R}
              strokeDasharray={`${arc} ${around}`}
              strokeLinecap="round"
              strokeWidth={2.5}
              transition={{
                duration: 0.4,
                ease: EASE_OUT,
                opacity: { duration: 0.15, delay: unread ? 0 : 0.3 },
              }}
            />
          </g>
        );
      })}
    </svg>
  );
}
