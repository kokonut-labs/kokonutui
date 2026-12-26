"use client";

/**
 * @author: @dorianbaffier
 * @description: Avatar Group
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type AvatarStatus = "editing" | "viewing" | "away";

export interface AvatarPerson {
  name: string;
  /** Tells two people with the same name apart. */
  id?: string;
  /** Image URL. Without one, the first letter shows. */
  avatar?: string;
  /** What they're doing, shown under the name. */
  activity?: string;
  status?: AvatarStatus;
}

export interface AvatarGroupProps
  extends Omit<ComponentProps<"div">, "children"> {
  people?: AvatarPerson[];
  /** Faces in the closed stack. */
  max?: number;
  /** Follows the number, as in "4 here now". */
  label?: string;
  /** The edge the open list lines up with. */
  align?: "start" | "end";
}

const face = (seed: string, tint: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${seed}&size=128&scale=138&translateY=6&backgroundColor=${tint}`;

const DEMO_PEOPLE: AvatarPerson[] = [
  {
    name: "Ines",
    avatar: face("Ines", "d6c6ef"),
    activity: "Editing the budget",
    status: "editing",
  },
  {
    name: "Theo",
    avatar: face("Theo", "b6e3f4"),
    activity: "Editing the guest list",
    status: "editing",
  },
  {
    name: "Sofia",
    avatar: face("Sofia", "ffdfbf"),
    activity: "Reading page 2",
  },
  {
    name: "Noah",
    avatar: face("Noah", "c8e6c9"),
    activity: "Reading the cover",
  },
  {
    name: "Lena",
    avatar: face("Lena", "f6d5b8"),
    activity: "Away for 12 min",
    status: "away",
  },
];

const EASE = [0.23, 1, 0.32, 1] as const;
const SPRING = { type: "spring", duration: 0.5, bounce: 0.12 } as const;
const SURFACE =
  "bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]";
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-zinc-900";
const DOT: Record<AvatarStatus, string> = {
  editing: "bg-emerald-500",
  viewing: "bg-sky-500",
  away: "bg-zinc-400 dark:bg-zinc-500",
};

const keyOf = (person: AvatarPerson) => person.id ?? person.name;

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

/** The stack is the list, folded. Open it and every face walks to its row. */
export default function AvatarGroup({
  people = DEMO_PEOPLE,
  max = 4,
  label = "here now",
  align = "end",
  className,
  ref,
  ...props
}: AvatarGroupProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  // People who stepped away go last, so the stack shows who's really here.
  const present = people.filter((p) => p.status !== "away");
  const sorted = [...present, ...people.filter((p) => p.status === "away")];

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        requestAnimationFrame(() => trigger.current?.focus());
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const portrait = (person: AvatarPerson, size: number) => (
    <motion.span
      className="relative block shrink-0"
      layoutId={`${id}-${keyOf(person)}`}
      style={{ borderRadius: 999 }}
    >
      <Avatar
        className={cn(
          "transition-[filter,opacity] duration-300",
          person.status === "away" && "opacity-55 grayscale"
        )}
        name={person.name}
        size={size}
        src={person.avatar}
      />
    </motion.span>
  );

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        {...props}
        className={cn(
          "relative h-11 w-fit shrink-0",
          open && "z-10",
          className
        )}
        ref={root}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {open ? (
            <motion.div
              aria-label={`${present.length} ${label}`}
              className={cn(
                SURFACE,
                "absolute top-0 w-[264px] overflow-hidden",
                align === "end" ? "right-0" : "left-0"
              )}
              key="list"
              layoutId={`${id}-shell`}
              role="dialog"
              style={{ borderRadius: 24 }}
            >
              <motion.div
                animate={{ opacity: 1 }}
                className="flex h-12 items-center justify-between pr-1.5 pl-4"
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                layout="position"
                transition={{ duration: 0.2, delay: 0.08 }}
              >
                <p className="flex items-baseline gap-1.5 font-semibold text-[14px]">
                  <Rolling value={present.length} /> {label}
                </p>
                <button
                  aria-label="Close"
                  autoFocus
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100",
                    FOCUS,
                    "focus-visible:ring-inset focus-visible:ring-offset-0"
                  )}
                  onClick={close}
                  type="button"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </motion.div>
              <ul className="max-h-[308px] overflow-y-auto overscroll-contain px-2 pb-2 [scrollbar-width:thin]">
                {sorted.map((person, i) => {
                  const status = person.status ?? "viewing";
                  return (
                    <motion.li
                      className="flex h-[50px] items-center gap-3 rounded-2xl px-2 transition-colors hover:bg-zinc-100/80 dark:hover:bg-white/[0.05]"
                      key={keyOf(person)}
                      layout="position"
                    >
                      {portrait(person, 34)}
                      <motion.span
                        animate={{ opacity: 1, x: 0 }}
                        className="flex min-w-0 flex-1 items-center justify-between gap-3"
                        initial={{ opacity: 0, x: -8 }}
                        transition={{
                          delay: 0.08 + Math.min(i, 6) * 0.03,
                          duration: 0.3,
                          ease: EASE,
                        }}
                      >
                        <span className="min-w-0 text-[14px] leading-[1.35]">
                          <span className="block truncate font-medium">
                            {person.name}
                          </span>
                          {person.activity && (
                            <span className="block truncate text-[12.5px] text-zinc-500 dark:text-zinc-400">
                              {person.activity}
                            </span>
                          )}
                        </span>
                        <span
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            DOT[status]
                          )}
                        >
                          <span className="sr-only">{status}</span>
                        </span>
                      </motion.span>
                    </motion.li>
                  );
                })}
              </ul>
            </motion.div>
          ) : (
            <motion.button
              aria-haspopup="dialog"
              aria-label={`${present.length} ${label}. Show who`}
              className={cn(
                SURFACE,
                "flex h-11 items-center gap-2 pr-3.5 pl-1.5",
                FOCUS
              )}
              key="stack"
              layoutId={`${id}-shell`}
              onClick={() => setOpen(true)}
              ref={trigger}
              style={{ borderRadius: 22 }}
              type="button"
            >
              <span className="flex">
                <AnimatePresence initial={false}>
                  {sorted.slice(0, max).map((person, i) => (
                    <motion.span
                      animate={{ opacity: 1, scale: 1 }}
                      className={cn(
                        "relative rounded-full ring-2 ring-white dark:ring-zinc-900",
                        i > 0 && "-ml-2"
                      )}
                      initial={{ opacity: 0, scale: 0.5 }}
                      key={keyOf(person)}
                      layout="position"
                      style={{ zIndex: max + 1 - i }}
                    >
                      {portrait(person, 32)}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </span>
              <motion.span
                className="font-semibold text-[13.5px]"
                layout="position"
              >
                <Rolling value={present.length} />
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
