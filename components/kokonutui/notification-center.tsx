"use client";

/**
 * @author: @kokonutui
 * @description: Notification Center
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  Bell,
  Check,
  ChevronDown,
  CreditCard,
  type LucideIcon,
} from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimate,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Threads: twelve pings about one page are one row, with the faces of
 * everyone in it. Open the row to read them all, answer invites in place,
 * and watch new ones slide in under a bell that swings when it matters.
 */

export interface NotificationPerson {
  name: string;
  image: string;
  /** Background class behind the face. */
  tint?: string;
}

export interface NotificationReply {
  who: NotificationPerson;
  text: string;
  time: string;
}

export interface NotificationThread {
  id: string;
  /** Everyone in it, most recent first. */
  people?: NotificationPerson[];
  /** Name to show when it comes from a company or a system, with an icon. */
  from?: string;
  icon?: LucideIcon;
  /** "commented on", "invited you to". */
  what: string;
  subject: string;
  time: string;
  unread: boolean;
  /** Listed under Mentions. */
  mention?: boolean;
  /** Read in place when the row opens. */
  replies?: NotificationReply[];
  /** Adds Join and Decline. */
  invite?: boolean;
}

export interface NotificationCenterProps
  extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Newest first. Add one at the top and it slides in, and the bell swings.
   * Leave it out to see the demo.
   */
  threads?: NotificationThread[];
  defaultOpen?: boolean;
  onRead?: (ids: string[]) => void;
  onAnswer?: (id: string, answer: "joined" | "declined") => void;
}

const face = (name: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${name}&size=96`;

const person = (name: string, tint: string): NotificationPerson => ({
  name,
  image: face(name),
  tint,
});
const MAYA = person("Maya", "bg-orange-200");
const THEO = person("Theo", "bg-sky-200");
const ROSA = person("Rosa", "bg-emerald-200");
const INES = person("Ines", "bg-violet-200");
const JUN = person("Jun", "bg-rose-200");
const ADA = person("Ada", "bg-teal-200");

const THREADS: NotificationThread[] = [
  {
    id: "home",
    people: [MAYA, THEO, ROSA],
    what: "commented on",
    subject: "Homepage, third draft",
    time: "12 min",
    unread: true,
    mention: true,
    replies: [
      { who: MAYA, text: "@you is the new headline final?", time: "12 min" },
      {
        who: THEO,
        text: "Photo on the left reads better to me.",
        time: "31 min",
      },
      { who: ROSA, text: "Copy is approved from my side.", time: "1 h" },
    ],
  },
  {
    id: "invite",
    people: [INES],
    what: "invited you to",
    subject: "Spring campaign",
    time: "40 min",
    unread: true,
    invite: true,
  },
  {
    id: "invoice",
    from: "Acme Studio",
    icon: CreditCard,
    what: "paid invoice 2041,",
    subject: "$1,280",
    time: "3 h",
    unread: true,
  },
  {
    id: "brief",
    people: [JUN],
    what: "shared",
    subject: "Photo brief for March",
    time: "Yesterday",
    unread: false,
  },
];

const ARRIVES: NotificationThread = {
  id: "ada",
  people: [ADA],
  what: "mentioned you in",
  subject: "Launch checklist",
  time: "Now",
  unread: true,
  mention: true,
};

const TABS = ["All", "Unread", "Mentions"] as const;
type Tab = (typeof TABS)[number];
type Answer = "joined" | "declined";
const EMPTY: Record<Tab, [title: string, body: string]> = {
  All: ["Nothing yet", "New ones will show up here."],
  Unread: ["Nothing unread", "Older ones are still under All."],
  Mentions: ["No mentions", "You'll see it here when someone names you."],
};
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOLD = { duration: 0.32, ease: [0.32, 0.72, 0, 1] } as const;

const names = ({ people = [], from = "" }: NotificationThread) => {
  if (from || people.length === 0) {
    return from;
  }
  if (people.length === 1) {
    return people[0].name;
  }
  return `${people[0].name} and ${people.length - 1} other${people.length > 2 ? "s" : ""}`;
};

export default function NotificationCenter({
  threads: given,
  defaultOpen = true,
  onRead,
  onAnswer,
  className,
  onKeyDown,
  ...props
}: NotificationCenterProps) {
  const [demo, setDemo] = useState(THREADS);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const [open, setOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<Tab>("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [scope, swing] = useAnimate<SVGSVGElement>();
  const still = useReducedMotion();
  const bell = useRef<HTMLButtonElement>(null);
  const uid = useId();
  const threads = (given ?? demo).map((t) => ({
    ...t,
    unread: t.unread && !seen.has(t.id),
  }));
  const waiting = threads.filter((t) => t.unread);
  const unread = waiting.length;

  const playing = given === undefined;
  useEffect(() => {
    if (!playing) {
      return;
    }
    const id = window.setTimeout(() => setDemo([ARRIVES, ...THREADS]), 2600);
    return () => window.clearTimeout(id);
  }, [playing]);

  // A new thread at the top swings the bell.
  const newest = threads[0]?.id;
  const known = useRef(newest);
  useEffect(() => {
    if (known.current === newest) {
      return;
    }
    known.current = newest;
    if (scope.current && !still) {
      swing(
        scope.current,
        { rotate: [0, 16, -13, 9, -5, 2, 0] },
        { duration: 0.9, ease: "easeOut" }
      );
    }
  }, [newest, scope, still, swing]);

  const read = (ids: string[]) => {
    const fresh = waiting.map((t) => t.id).filter((id) => ids.includes(id));
    if (fresh.length > 0) {
      setSeen((all) => new Set([...all, ...fresh]));
      onRead?.(fresh);
    }
  };

  const list = threads.filter(
    (t) => tab === "All" || (tab === "Unread" ? t.unread : t.mention)
  );
  const tabKeys = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) {
      const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length];
      setTab(next);
      (
        e.currentTarget.querySelector(`[data-tab=${next}]`) as HTMLElement
      )?.focus();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: Escape closes the panel from anywhere inside. */}
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: same. */}
      <div
        {...props}
        className={cn(
          "flex w-full max-w-[400px] flex-col items-end gap-2.5 text-zinc-900 dark:text-zinc-50",
          className
        )}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.key === "Escape" && open) {
            setOpen(false);
            bell.current?.focus();
          }
        }}
      >
        <button
          aria-expanded={open}
          aria-label={`Notifications, ${unread} unread`}
          className="relative flex size-11 items-center justify-center rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.06)] outline-hidden transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)] dark:focus-visible:ring-offset-zinc-950 dark:hover:bg-zinc-800"
          onClick={() => setOpen((o) => !o)}
          ref={bell}
          type="button"
        >
          <Bell
            aria-hidden="true"
            className="size-5"
            ref={scope}
            style={{ transformOrigin: "50% 10%" }}
          />
          <AnimatePresence>
            {unread > 0 && (
              <motion.span
                animate={{ scale: 1, opacity: 1 }}
                className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center overflow-hidden rounded-full bg-[#E5322D] px-1 font-semibold text-[12px] text-white tabular-nums ring-2 ring-white dark:ring-zinc-950"
                exit={{ scale: 0.6, opacity: 0 }}
                initial={{ scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -12, opacity: 0 }}
                    initial={{ y: 12, opacity: 0 }}
                    key={unread}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                  >
                    {unread}
                  </motion.span>
                </AnimatePresence>
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <AnimatePresence>
          {open && (
            <motion.section
              animate={{ opacity: 1, scale: 1, y: 0 }}
              aria-label="Notifications"
              className="w-full origin-[calc(100%-22px)_0] overflow-hidden rounded-[24px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_20px_48px_-16px_rgb(0_0_0/0.2)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]"
              exit={{
                opacity: 0,
                scale: 0.97,
                y: -4,
                transition: { duration: 0.14 },
              }}
              initial={{ opacity: 0, scale: 0.96, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
            >
              <header className="flex h-14 items-center justify-between pr-2.5 pl-5">
                <h3 className="font-semibold text-[17px] tracking-[-0.015em]">
                  Notifications
                </h3>
                <button
                  className="flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[13px] text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:pointer-events-none disabled:text-zinc-400 dark:text-zinc-400 dark:disabled:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  disabled={unread === 0}
                  onClick={() => read(waiting.map((t) => t.id))}
                  type="button"
                >
                  <Check aria-hidden="true" className="size-3.5" />
                  {unread ? "Mark all read" : "All read"}
                </button>
              </header>
              <div
                aria-label="Filter"
                className="mx-3 flex rounded-full bg-zinc-100 p-1 dark:bg-zinc-800"
                onKeyDown={tabKeys}
                role="tablist"
              >
                {TABS.map((name) => (
                  <button
                    aria-selected={tab === name}
                    className="relative h-8 flex-1 rounded-full font-medium text-[13px] text-zinc-600 outline-hidden transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 aria-selected:text-zinc-900 dark:text-zinc-400 dark:aria-selected:text-white"
                    data-tab={name}
                    key={name}
                    onClick={() => setTab(name)}
                    role="tab"
                    tabIndex={tab === name ? 0 : -1}
                    type="button"
                  >
                    {tab === name && (
                      <motion.span
                        className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-zinc-600"
                        layoutId={`${uid}-tab`}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                      />
                    )}
                    <span className="relative">{name}</span>
                  </button>
                ))}
              </div>
              <ul className="p-2">
                <AnimatePresence initial={false}>
                  {list.map((t, i) => (
                    <motion.li
                      animate={{ height: "auto", opacity: 1 }}
                      className="overflow-hidden"
                      exit={{ height: 0, opacity: 0 }}
                      initial={{ height: 0, opacity: 0 }}
                      key={t.id}
                      transition={FOLD}
                    >
                      <Row
                        answer={answers[t.id]}
                        expanded={expanded === t.id}
                        index={i}
                        onAnswer={(a) => {
                          setAnswers((all) => ({ ...all, [t.id]: a }));
                          read([t.id]);
                          onAnswer?.(t.id, a);
                        }}
                        onToggle={() => {
                          setExpanded((e) => (e === t.id ? null : t.id));
                          read([t.id]);
                        }}
                        thread={t}
                      />
                    </motion.li>
                  ))}
                </AnimatePresence>
                {list.length === 0 && (
                  <motion.li
                    animate={{ opacity: 1 }}
                    className="px-4 py-12 text-center"
                    initial={{ opacity: 0 }}
                    transition={{ duration: 0.25, delay: 0.15 }}
                  >
                    <p className="font-medium text-[14.5px]">{EMPTY[tab][0]}</p>
                    <p className="mt-1 text-[13.5px] text-zinc-500 dark:text-zinc-400">
                      {EMPTY[tab][1]}
                    </p>
                  </motion.li>
                )}
              </ul>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

function Row({
  thread,
  expanded,
  answer,
  index,
  onToggle,
  onAnswer,
}: {
  thread: NotificationThread;
  expanded: boolean;
  answer?: Answer;
  index: number;
  onToggle: () => void;
  onAnswer: (answer: Answer) => void;
}) {
  const more = Boolean(thread.replies);
  return (
    <div
      className={cn(
        "rounded-2xl transition-colors duration-200",
        expanded && "bg-zinc-50 dark:bg-zinc-800/60"
      )}
    >
      <button
        aria-expanded={more ? expanded : undefined}
        className="relative flex w-full items-start gap-3 rounded-2xl py-3 pr-3 pl-3 text-left outline-hidden transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400/60 focus-visible:ring-inset dark:hover:bg-zinc-800/60"
        onClick={onToggle}
        type="button"
      >
        <Faces icon={thread.icon} people={thread.people ?? []} />
        <span className="min-w-0 flex-1 pt-px">
          <span className="block text-[14px] text-zinc-600 leading-5 dark:text-zinc-300">
            <span className="font-semibold text-zinc-900 dark:text-zinc-50">
              {names(thread)}
            </span>{" "}
            {thread.what}{" "}
            <span className="font-medium text-zinc-900 dark:text-zinc-50">
              {thread.subject}
            </span>
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
            {thread.time}
            {more && (
              <>
                , {thread.replies?.length}{" "}
                {thread.replies?.length === 1 ? "comment" : "comments"}
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "size-3.5 transition-transform duration-300",
                    expanded && "rotate-180"
                  )}
                />
              </>
            )}
          </span>
        </span>
        <span className="flex h-5 w-2 shrink-0 items-center">
          <motion.span
            animate={{
              scale: thread.unread ? 1 : 0,
              opacity: thread.unread ? 1 : 0,
            }}
            className="size-2 rounded-full bg-[#E5322D]"
            initial={false}
            transition={{
              duration: 0.25,
              delay: thread.unread ? 0 : index * 0.05,
              ease: EASE_OUT,
            }}
          />
          {thread.unread && <span className="sr-only">Unread</span>}
        </span>
      </button>
      {thread.invite && (
        <div className="relative -mt-1 h-11 pr-3 pl-[64px]">
          <AnimatePresence initial={false} mode="popLayout">
            {answer ? (
              <motion.p
                animate={{ opacity: 1, y: 0 }}
                className="flex h-8 items-center gap-1.5 text-[13.5px] text-zinc-600 dark:text-zinc-300"
                initial={{ opacity: 0, y: 5 }}
                key="answer"
                transition={{ duration: 0.25, ease: EASE_OUT }}
              >
                {answer === "joined" && (
                  <Check
                    aria-hidden="true"
                    className="size-4 text-emerald-600 dark:text-emerald-400"
                  />
                )}
                {answer === "joined" ? "You're in" : "Declined"}
              </motion.p>
            ) : (
              <motion.div
                className="flex gap-1.5"
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                key="ask"
              >
                <SmallButton onClick={() => onAnswer("joined")} primary>
                  Join
                </SmallButton>
                <SmallButton onClick={() => onAnswer("declined")}>
                  Decline
                </SmallButton>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      <AnimatePresence initial={false}>
        {expanded && thread.replies && (
          <motion.ul
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={FOLD}
          >
            {thread.replies.map((r) => (
              <li
                className="flex gap-2.5 py-1.5 pr-4 pl-[64px] last:pb-4"
                key={`${r.who.name}-${r.time}`}
              >
                <Face person={r.who} size="size-6" />
                <span className="min-w-0 flex-1 text-[13.5px] leading-5">
                  <span className="font-medium">{r.who.name}</span>
                  <span className="ml-1.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">
                    {r.time}
                  </span>
                  <span className="block text-zinc-600 dark:text-zinc-300">
                    {r.text}
                  </span>
                </span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function Face({
  person: { image, tint },
  size,
  className,
}: {
  person: NotificationPerson;
  size: string;
  className?: string;
}) {
  return (
    // biome-ignore lint/performance/noImgElement: works with any avatar host.
    <img
      alt=""
      className={cn(
        "shrink-0 rounded-full object-cover",
        size,
        tint,
        className
      )}
      draggable={false}
      height={96}
      src={image}
      width={96}
    />
  );
}

function Faces({
  people,
  icon,
}: {
  people: NotificationPerson[];
  icon?: LucideIcon;
}) {
  if (icon || people.length === 0) {
    const Icon = icon ?? Bell;
    return (
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
        <Icon aria-hidden="true" className="size-[18px]" />
      </span>
    );
  }
  if (people.length === 1) {
    return <Face person={people[0]} size="size-10" />;
  }
  return (
    <span className="relative size-10 shrink-0">
      <Face
        className="absolute top-0 right-0"
        person={people[1]}
        size="size-[27px]"
      />
      <Face
        className="absolute bottom-0 left-0 ring-2 ring-white dark:ring-zinc-900"
        person={people[0]}
        size="size-[27px]"
      />
    </span>
  );
}

function SmallButton({
  primary,
  onClick,
  children,
}: {
  primary?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      className={cn(
        "relative h-8 rounded-full px-3.5 font-medium text-[13px] outline-hidden transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:ring-2 focus-visible:ring-zinc-400",
        primary
          ? "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
      )}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
