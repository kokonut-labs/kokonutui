"use client";

/**
 * @author: @dorianbaffier
 * @description: Event Card
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Plus } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface EventGuest {
  name: string;
  /** Image URL. Without one, the first letter shows. */
  avatar?: string;
}

export interface EventCardProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  /** When and where, on one line. */
  details?: string;
  /** Guests to show, without you. The first five get a face. */
  guests?: EventGuest[];
  /** Everyone going, without you. Defaults to the number of guests. */
  count?: number;
  /** Places in total. Leave it out when there is no limit. */
  spots?: number;
  you?: EventGuest;
  /** Whether you're going. Leave it out to let the card keep track. */
  going?: boolean;
  defaultGoing?: boolean;
  onGoingChange?: (going: boolean) => void;
}

const face = (seed: string, tint: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${seed}&size=128&scale=138&translateY=6&backgroundColor=${tint}`;

const DEMO_GUESTS: EventGuest[] = [
  { name: "Theo", avatar: face("Theo", "b6e3f4") },
  { name: "Ines", avatar: face("Ines", "d6c6ef") },
  { name: "Noah", avatar: face("Noah", "c8e6c9") },
  { name: "Sofia", avatar: face("Sofia", "ffdfbf") },
  { name: "Lena", avatar: face("Lena", "f6d5b8") },
];
const DEMO_YOU: EventGuest = { name: "Yuna", avatar: face("Yuna", "ffd5dc") };

const FACES = 5;
const EASE = [0.23, 1, 0.32, 1] as const;
const SPRING = { type: "spring", duration: 0.55, bounce: 0.2 } as const;
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-zinc-900";

function Avatar({
  name,
  src,
  size,
  className,
}: {
  name: string;
  src?: string;
  size: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-center bg-cover bg-zinc-200 font-medium text-zinc-600 outline outline-1 outline-black/[0.06] -outline-offset-1",
        className
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        backgroundImage: src && `url(${JSON.stringify(src)})`,
      }}
    >
      {src ? null : name.charAt(0)}
    </span>
  );
}

const DIGITS = "0123456789".split("");

/** A whole number whose digits roll to their next value. */
function Rolling({ value }: { value: number }) {
  const text = String(value);
  return (
    <span className="relative inline-block tabular-nums leading-[round(1.25em,1px)]">
      {/* Unseen, but it sets the width and the baseline, and is what is read out. */}
      <span className="opacity-0">{value}</span>
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 flex h-[round(1.25em,1px)] overflow-hidden"
      >
        {text.split("").map((char, i) => (
          <span
            className="flex h-[calc(10*round(1.25em,1px))] flex-1 flex-col transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
            // biome-ignore lint/suspicious/noArrayIndexKey: counted from the right, so each place keeps its digit
            key={text.length - i}
            style={{ transform: `translateY(${-Number(char) * 10}%)` }}
          >
            {DIGITS.map((digit) => (
              <span
                className="h-[round(1.25em,1px)] leading-[round(1.25em,1px)]"
                key={digit}
              >
                {digit}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}

const LIST = new Intl.ListFormat("en", { type: "conjunction" });

/** Up to three names; the number beside them covers everyone else. */
function namesOf(guests: EventGuest[], going: boolean, total: number) {
  const names = guests.map((g) => g.name);
  const shown = (going ? ["You", ...names] : names).slice(0, 3);
  if (shown.length === 0) {
    return { text: "Be the first to join", more: 0 };
  }
  return {
    text: LIST.format(shown).replace(", and ", " and "),
    more: Math.max(0, total - shown.length),
  };
}

/** You, once: shared by the button and the row, so it can fly between them. */
function Me({ id, you, size }: { id: string; you: EventGuest; size: number }) {
  return (
    <motion.span
      className="block"
      layoutId={`${id}-you`}
      style={{ borderRadius: 999 }}
    >
      <Avatar name={you.name} size={size} src={you.avatar} />
    </motion.span>
  );
}

function Faces({
  id,
  you,
  going,
  guests,
}: {
  id: string;
  you: EventGuest;
  going: boolean;
  guests: EventGuest[];
}) {
  const row = [
    ...(going ? [{ key: "you", guest: you }] : []),
    ...guests.map((guest) => ({
      key: `${guest.name}-${guest.avatar}`,
      guest,
    })),
  ].slice(0, FACES);
  if (row.length === 0) {
    return null;
  }
  return (
    <div className="flex h-10">
      <AnimatePresence initial={false} mode="popLayout">
        {row.map(({ key, guest }, i) => (
          <motion.span
            animate={{ opacity: 1, scale: 1 }}
            className={cn(
              "relative rounded-full ring-[2.5px] ring-white dark:ring-zinc-900",
              i > 0 && "-ml-2.5 max-[430px]:-ml-4.5"
            )}
            exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.15 } }}
            initial={key === "you" ? false : { opacity: 0, scale: 0.6 }}
            key={key}
            layout="position"
            style={{ zIndex: 10 - i }}
          >
            {key === "you" ? (
              <Me id={id} size={40} you={you} />
            ) : (
              <Avatar name={guest.name} size={40} src={guest.avatar} />
            )}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

function Names({
  guests,
  going,
  total,
}: {
  guests: EventGuest[];
  going: boolean;
  total: number;
}) {
  const { text, more } = namesOf(guests, going, total);
  return (
    <div className="min-w-0 flex-1 text-[13.5px] leading-[1.4]">
      <span className="relative block h-[19px] overflow-hidden font-medium">
        <AnimatePresence initial={false}>
          <motion.span
            animate={{ y: 0, opacity: 1 }}
            className="absolute inset-0 truncate"
            exit={{ y: going ? -16 : 16, opacity: 0 }}
            initial={{ y: going ? 16 : -16, opacity: 0 }}
            key={going ? "you" : "them"}
            transition={{ duration: 0.3, ease: EASE }}
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
      {more > 0 && (
        <span className="flex items-baseline gap-1 whitespace-nowrap text-zinc-500 dark:text-zinc-400">
          and <Rolling value={more} /> more
        </span>
      )}
    </div>
  );
}

const JOIN = {
  open: {
    label: "I’m in",
    icon: Plus,
    look: "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white",
  },
  going: {
    label: "You’re going",
    icon: Check,
    look: "bg-emerald-100 text-emerald-900 hover:bg-emerald-200/80 dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-400/20",
  },
  full: {
    label: "Full",
    icon: null,
    look: "cursor-not-allowed bg-zinc-100 text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400",
  },
} as const;

/** Say yes and your face leaves the button and takes the front seat. */
export default function EventCard({
  title = "Slow 5K along the river",
  details = "Sunday, 7:30 · Ttukseom park",
  guests = DEMO_GUESTS,
  count = guests === DEMO_GUESTS ? 23 : guests.length,
  spots = guests === DEMO_GUESTS ? 30 : undefined,
  you = DEMO_YOU,
  going: controlled,
  defaultGoing = false,
  onGoingChange,
  className,
  ...props
}: EventCardProps) {
  const id = useId();
  const [local, setLocal] = useState(defaultGoing);
  const going = controlled ?? local;
  const total = count + (going ? 1 : 0);
  const left = Math.max(0, (spots ?? Number.POSITIVE_INFINITY) - total);
  let state: keyof typeof JOIN = left === 0 ? "full" : "open";
  if (going) {
    state = "going";
  }
  const { label, icon: Icon, look } = JOIN[state];

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        {...props}
        className={cn(
          "w-full max-w-[400px] rounded-3xl bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
      >
        <div className="px-4 pt-4 pb-5">
          <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400">
            {details}
          </p>
          <h3 className="mt-1 text-balance font-semibold text-[21px] leading-tight tracking-tight">
            {title}
          </h3>
          <div className="mt-6 flex min-h-10 items-center gap-3">
            <Faces going={going} guests={guests} id={id} you={you} />
            <Names going={going} guests={guests} total={total} />
          </div>
        </div>
        <button
          aria-pressed={going}
          className={cn(
            "relative flex h-12 w-full items-center justify-center rounded-2xl font-medium text-[15px] transition-colors duration-300",
            look,
            FOCUS
          )}
          disabled={state === "full"}
          onClick={() => {
            setLocal(!going);
            onGoingChange?.(!going);
          }}
          type="button"
        >
          <span className="absolute left-2 flex size-8 items-center justify-center">
            {state === "open" && <Me id={id} size={32} you={you} />}
          </span>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2"
              exit={{ opacity: 0, y: going ? -10 : 10 }}
              initial={{ opacity: 0, y: going ? 10 : -10 }}
              key={state}
              transition={{ duration: 0.22, ease: EASE }}
            >
              {Icon && <Icon aria-hidden className="size-[18px]" />}
              {label}
            </motion.span>
          </AnimatePresence>
          {Number.isFinite(left) && state !== "full" && (
            <span className="absolute right-4 flex items-baseline gap-1 text-[13px] opacity-75">
              <Rolling value={left} /> left
            </span>
          )}
        </button>
      </div>
    </MotionConfig>
  );
}
