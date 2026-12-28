"use client";

/**
 * @author: @kokonutui
 * @description: AI Post
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  BarChart2,
  Bookmark,
  Check,
  Globe,
  Heart,
  type LucideIcon,
  MessageCircle,
  MessageSquareText,
  MoreHorizontal,
  Repeat2,
  Send,
  Share,
  ThumbsUp,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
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

/** Where a target is: waiting for its time, going out, live or refused. */
export type PostTargetStatus = "scheduled" | "posting" | "posted" | "failed";

export interface PostTarget {
  /** "x", "bluesky" and "linkedin" are drawn like the real thing; any other name gets a plain post. */
  platform: string;
  /** The account it posts as, e.g. "@northwind". */
  account: string;
  status: PostTargetStatus;
  /** The time, as shown: when it goes out if scheduled, when it went out if posted. */
  when?: string;
  /** The live post, for a View link once posted. */
  url?: string;
  /** Why it failed, in the platform's own words if you have them. */
  error?: string;
  /** Characters allowed. Defaults to the platform's limit when known. */
  limit?: number;
}

export interface PostPhoto {
  src: string;
  alt: string;
}

export interface PostAuthor {
  name: string;
  /** A square picture. The name's first letter when omitted. */
  avatar?: string;
}

export interface AIPostProps extends Omit<ComponentProps<"div">, "children"> {
  /** The user's message, drawn as a bubble. Only the demo draws one by default. */
  prompt?: string;
  /** What the assistant says above the card. */
  message?: string;
  /** Said under the card once every target is live. */
  done?: string;
  /** A short name for the post, read out with the list of accounts. */
  label?: string;
  /** The text that goes out. */
  caption?: string;
  /** The picture that goes out with it. */
  photo?: PostPhoto;
  /** Who posts. Defaults to each target's account. */
  author?: PostAuthor;
  /**
   * One tab per account. Pass them to drive the card from your scheduler;
   * leave them out for the demo.
   */
  targets?: PostTarget[];
  /** Shows Post now while any target is still scheduled. */
  onPostNow?: () => void;
  /** Shows Edit while any target is still scheduled. */
  onEdit?: () => void;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const LIMITS: Record<string, number> = {
  x: 280,
  bluesky: 300,
  linkedin: 3000,
};

const NAMES: Record<string, string> = {
  x: "X",
  bluesky: "Bluesky",
  linkedin: "LinkedIn",
};

const DEMO = {
  prompt:
    "Post the winter roast to X, Bluesky and LinkedIn. LinkedIn at 9 tomorrow.",
  message: "Sending X and Bluesky now. LinkedIn goes out at 9:00 tomorrow.",
  done: "All three are live.",
  label: "Winter roast",
  caption:
    "The winter roast is here. Cherry, dark sugar and a long finish, from one farm in Huila.\n\nRoasted on Mondays, at your door by Thursday. northwind.coffee",
  author: { name: "Northwind Coffee" },
  photo: {
    src: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=900&q=80&auto=format&fit=crop",
    alt: "Three cups of coffee on a wooden table with plants",
  },
};

const DEMO_TARGETS: PostTarget[] = [
  { platform: "x", account: "@northwind", status: "posting" },
  { platform: "bluesky", account: "@northwind.coffee", status: "posting" },
  {
    platform: "linkedin",
    account: "4,210 followers",
    status: "scheduled",
    when: "Tomorrow 9:00",
  },
];

/** When each demo post lands, in ms. */
const DEMO_STEP_MS = [1900, 3900];
const DEMO_SEND_MS = 1400;
const DEMO_POSTED_AT = "8:02";

/**
 * The demo's accounts: the first two go live one after the other, and Post
 * now sends the scheduled one.
 */
function useDemoTargets(enabled: boolean) {
  const [targets, setTargets] = useState(DEMO_TARGETS);
  const sending = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(sending.current), []);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const timers = DEMO_STEP_MS.map((ms, i) =>
      setTimeout(
        () =>
          setTargets((rows) =>
            rows.map((row, j) =>
              j === i ? { ...row, status: "posted", when: DEMO_POSTED_AT } : row
            )
          ),
        ms
      )
    );
    return () => {
      for (const t of timers) {
        clearTimeout(t);
      }
    };
  }, [enabled]);

  const postNow = () => {
    const move = (
      from: PostTargetStatus,
      to: PostTargetStatus,
      when?: string
    ) =>
      setTargets((rows) =>
        rows.map((row) =>
          row.status === from ? { ...row, status: to, when } : row
        )
      );
    move("scheduled", "posting");
    clearTimeout(sending.current);
    sending.current = setTimeout(
      () => move("posting", "posted", "just now"),
      DEMO_SEND_MS
    );
  };

  return { targets, postNow };
}

const LINK = /https?:\/\/\S+/g;
/** Characters X counts as one; the rest, such as emoji or Chinese, are two. */
const X_SINGLE = [
  [0, 4351],
  [8192, 8205],
  [8208, 8223],
  [8242, 8247],
];
/** X shortens every link to this many characters. */
const X_LINK = 23;

/** One emoji is one character, however many it's stored as. */
const characters = (text: string) =>
  Array.from(
    new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text),
    ({ segment }) => segment
  );

const weightOnX = (character: string) => {
  const code = character.codePointAt(0) ?? 0;
  return X_SINGLE.some(([a, b]) => code >= a && code <= b) ? 1 : 2;
};

/** The length as each network counts it, so a post that fits isn't marked over. */
function lengthOn(platform: string, caption: string) {
  if (platform === "bluesky") {
    return characters(caption).length;
  }
  if (platform !== "x") {
    return caption.length;
  }
  const links = caption.match(LINK)?.length ?? 0;
  return characters(caption.replace(LINK, "")).reduce(
    (sum, character) => sum + weightOnX(character),
    links * X_LINK
  );
}

const limitOf = (target: PostTarget) =>
  target.limit ?? LIMITS[target.platform] ?? Number.POSITIVE_INFINITY;

/** The caption, cut where the network stops counting. */
function splitAtLimit(target: PostTarget, caption: string) {
  const over = lengthOn(target.platform, caption) - limitOf(target);
  if (over <= 0) {
    return [caption, ""];
  }
  const all = characters(caption);
  let left = over;
  let keep = all.length;
  while (left > 0 && keep > 0) {
    keep--;
    left -= target.platform === "x" ? weightOnX(all[keep]) : 1;
  }
  return [all.slice(0, keep).join(""), all.slice(keep).join("")];
}

const keyOf = (target: PostTarget) => `${target.platform}:${target.account}`;
const nameOf = ({ platform }: PostTarget) => NAMES[platform] ?? platform;

/** Said to screen readers as posts go out. */
function summarize(targets: PostTarget[]) {
  const failed = targets.find((t) => t.status === "failed");
  if (failed) {
    return `${nameOf(failed)} failed. ${failed.error ?? ""}`;
  }
  const live = targets.filter((t) => t.status === "posted").length;
  return `${live} of ${targets.length} live`;
}

/** The chat text around the card: the demo's only when it's the demo. */
function shownText(props: AIPostProps, isDemo: boolean) {
  const demo: Partial<typeof DEMO> = isDemo ? DEMO : {};
  return {
    prompt: props.prompt ?? demo.prompt,
    message: props.message ?? demo.message,
    done: props.done ?? demo.done,
    label: props.label ?? demo.label ?? "Post",
    caption: props.caption ?? demo.caption ?? "",
    photo: props.photo ?? demo.photo,
    author: props.author ?? demo.author,
  };
}

/** The account to look at: one that failed, else the one going out. */
function useFollow(targets: PostTarget[]) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const next =
    targets.find((t) => t.status === "failed") ??
    targets.find((t) => t.status === "posting") ??
    targets.find((t) => t.status === "scheduled");
  const nextKey = next ? keyOf(next) : null;

  // Stays on a post for a beat after it lands, so its check is seen.
  useEffect(() => {
    if (held || !nextKey) {
      return;
    }
    const timer = setTimeout(
      () => setChosen(nextKey),
      chosen === null ? 0 : 850
    );
    return () => clearTimeout(timer);
  }, [held, nextKey, chosen]);

  const active =
    targets.find((t) => keyOf(t) === chosen) ?? next ?? targets.at(0);
  return {
    active,
    // Once someone picks a tab, the card stops moving on its own.
    pick: (key: string) => {
      setHeld(true);
      setChosen(key);
    },
  };
}

export default function AIPost(allProps: AIPostProps) {
  const {
    prompt: _prompt,
    message: _message,
    done: _done,
    label: _label,
    caption: _caption,
    photo: _photo,
    author: _author,
    targets,
    onPostNow,
    onEdit,
    className,
    ...props
  } = allProps;
  const isDemo = targets === undefined;
  const demo = useDemoTargets(isDemo);
  const accounts = targets ?? demo.targets;
  const text = shownText(allProps, isDemo);
  const postNow = onPostNow ?? (isDemo ? demo.postNow : undefined);
  const { active, pick } = useFollow(accounts);
  const uid = useId();
  const waiting = accounts.some((t) => t.status === "scheduled");
  const allLive =
    accounts.length > 0 && accounts.every((t) => t.status === "posted");

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={allLive ? "live" : "pending"}
        {...props}
        className={cn("flex w-full max-w-[440px] flex-col gap-4", className)}
      >
        {text.prompt ? (
          <p className="max-w-[85%] self-end text-pretty rounded-[20px] rounded-br-md bg-zinc-100 px-4 py-2.5 text-[15px] text-zinc-900 leading-6 dark:bg-white/[0.08] dark:text-zinc-100">
            {text.prompt}
          </p>
        ) : null}
        {/* The closing words take the opening ones' place, so nothing moves. */}
        <p className="grid text-pretty text-[15px] text-zinc-800 leading-6 dark:text-zinc-200">
          <span aria-hidden="true" className="invisible [grid-area:1/1]">
            {text.message}
          </span>
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              animate={{ opacity: 1, filter: "blur(0px)" }}
              className="[grid-area:1/1]"
              exit={{ opacity: 0, filter: "blur(4px)" }}
              initial={{ opacity: 0, filter: "blur(4px)" }}
              key={allLive && text.done ? "done" : "message"}
              transition={{ duration: 0.25, ease: EASE_OUT }}
            >
              {allLive && text.done ? text.done : text.message}
            </motion.span>
          </AnimatePresence>
        </p>

        <div className="rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]">
          <Tabs
            active={active}
            label={text.label}
            onPick={pick}
            targets={accounts}
            uid={uid}
          />
          {active ? (
            <>
              <div
                aria-label={`How it looks on ${nameOf(active)}`}
                className={cn(
                  "mt-2 grid rounded-[20px] text-zinc-900 dark:text-zinc-100",
                  FOCUS
                )}
                id={`${uid}-post`}
                role="tabpanel"
                // biome-ignore lint/a11y/noNoninteractiveTabindex: a tab panel with nothing to focus inside takes focus itself
                tabIndex={0}
              >
                {/* Every account's post, unseen, so the card is always as
                    tall as the tallest one. */}
                {accounts.map((target) => (
                  <Post
                    author={text.author}
                    caption={text.caption}
                    key={keyOf(target)}
                    photo={text.photo}
                    sizer
                    target={target}
                  />
                ))}
                <Post
                  author={text.author}
                  caption={text.caption}
                  photo={text.photo}
                  target={active}
                />
              </div>
              <Footer
                caption={text.caption}
                onEdit={waiting ? onEdit : undefined}
                onPostNow={postNow}
                target={active}
                waiting={waiting}
              />
            </>
          ) : (
            <p className="px-4 py-10 text-center text-[14px] text-zinc-500 dark:text-zinc-400">
              No accounts yet
            </p>
          )}
        </div>
        <p aria-live="polite" className="sr-only">
          {summarize(accounts)}
        </p>
      </div>
    </MotionConfig>
  );
}

/** One tab per account: its mark, and where its post is. */
function Tabs({
  targets,
  active,
  label,
  uid,
  onPick,
}: {
  targets: PostTarget[];
  active: PostTarget | undefined;
  label: string;
  uid: string;
  onPick: (key: string) => void;
}) {
  const list = useRef<HTMLDivElement>(null);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!(step && active)) {
      return;
    }
    event.preventDefault();
    const at = targets.indexOf(active) + step;
    const next = (at + targets.length) % targets.length;
    onPick(keyOf(targets[next]));
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[next]?.focus();
  };

  return (
    <div
      aria-label={label}
      className="flex gap-1 overflow-x-auto rounded-[20px] bg-zinc-100 p-1 [scrollbar-width:none] dark:bg-white/[0.06]"
      onKeyDown={onKeyDown}
      ref={list}
      role="tablist"
    >
      {targets.map((target) => {
        const on = target === active;
        return (
          <button
            aria-controls={`${uid}-post`}
            aria-label={`${nameOf(target)}, ${statusText(target)}`}
            aria-selected={on}
            className={cn(
              "relative h-12 min-w-[84px] flex-1 rounded-2xl px-1 transition-colors duration-150",
              "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-inset dark:focus-visible:ring-white/70",
              on
                ? "text-zinc-900 dark:text-zinc-50"
                : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            )}
            key={keyOf(target)}
            onClick={() => onPick(keyOf(target))}
            role="tab"
            tabIndex={on ? 0 : -1}
            type="button"
          >
            {on ? (
              <motion.span
                className="absolute inset-0 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_3px_rgb(0_0_0/0.1)] dark:bg-zinc-700/80 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]"
                layoutId={`${uid}-tab`}
                style={{ borderRadius: 16 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.12 }}
              />
            ) : null}
            <span className="relative flex flex-col items-center gap-1">
              <PlatformMark platform={target.platform} />
              <span className="relative grid h-4 w-full justify-items-center overflow-hidden text-[12px] leading-4">
                <AnimatePresence initial={false}>
                  <motion.span
                    animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                    className="flex min-w-0 items-center gap-1 whitespace-nowrap tabular-nums [grid-area:1/1]"
                    exit={{ y: -10, opacity: 0, filter: "blur(2px)" }}
                    initial={{ y: 10, opacity: 0, filter: "blur(2px)" }}
                    key={target.status}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                  >
                    <Status target={target} />
                  </motion.span>
                </AnimatePresence>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const statusText = ({ status, when }: PostTarget) =>
  ({
    scheduled: when ?? "Scheduled",
    posting: "Posting",
    posted: when ? `Live ${when}` : "Live",
    failed: "Failed",
  })[status];

function Status({ target }: { target: PostTarget }) {
  const { status } = target;
  return (
    <>
      {status === "posted" ? (
        <svg
          aria-hidden="true"
          className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400"
          fill="none"
          viewBox="0 0 12 12"
        >
          <motion.path
            animate={{ pathLength: 1 }}
            d="M2 6.4 4.8 9.2 10 3.2"
            initial={{ pathLength: 0 }}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.75"
            transition={{ duration: 0.35, ease: EASE_OUT, delay: 0.15 }}
          />
        </svg>
      ) : null}
      <span
        className={cn(
          "truncate",
          status === "failed" && "font-medium text-red-600 dark:text-red-400",
          status === "posting" && "ai-post-wait"
        )}
      >
        {statusText(target)}
      </span>
      <style href="ai-post" precedence="default">{`
        .ai-post-wait { animation: ai-post-wait 1.4s ease-in-out infinite; }
        @keyframes ai-post-wait { 50% { opacity: 0.45; } }
        @media (prefers-reduced-motion: reduce) {
          .ai-post-wait { animation: none; }
        }
      `}</style>
    </>
  );
}

/** How each network lays a post out. */
interface Look {
  /** Text and photo sit to the right of the picture instead of under it. */
  indented: boolean;
  photo: { radius: number; className: string };
  actions: LucideIcon[];
}

const LOOKS: Record<string, Look> = {
  x: {
    indented: true,
    photo: { radius: 16, className: "aspect-[7/5]" },
    actions: [MessageCircle, Repeat2, Heart, BarChart2, Bookmark],
  },
  bluesky: {
    indented: true,
    photo: { radius: 12, className: "aspect-[7/5]" },
    actions: [MessageSquareText, Repeat2, Heart, Share, MoreHorizontal],
  },
  linkedin: {
    indented: false,
    photo: { radius: 0, className: "-mx-4 aspect-[2/1]" },
    actions: [ThumbsUp, MessageSquareText, Repeat2, Send],
  },
};
const PLAIN: Look = {
  indented: false,
  photo: { radius: 16, className: "aspect-[16/9]" },
  actions: [],
};
const LINKEDIN_LABELS = ["Like", "Comment", "Repost", "Send"];

interface PostProps {
  target: PostTarget;
  caption: string;
  photo?: PostPhoto;
  author?: PostAuthor;
  /** Takes up its room without being seen or read. */
  sizer?: boolean;
}

/** The post as the network will draw it. */
function Post({ target, caption, photo, author, sizer }: PostProps) {
  const look = LOOKS[target.platform] ?? PLAIN;
  const name = author?.name ?? target.account;
  const words = (
    <Caption caption={caption} clamp={!look.indented} target={target} />
  );

  return (
    <div
      aria-hidden={sizer}
      className={cn(
        "flex min-w-0 flex-col self-start px-4 pt-3 [grid-area:1/1]",
        sizer && "invisible"
      )}
    >
      <div className="flex gap-3">
        <Avatar author={author} name={name} square={!look.indented} />
        <div className="min-w-0 flex-1">
          <Fade id={target.platform} still={sizer}>
            <Byline name={name} target={target} />
            {look.indented ? words : null}
          </Fade>
        </div>
      </div>
      {look.indented ? null : (
        <Fade id={target.platform} still={sizer}>
          {words}
        </Fade>
      )}
      {photo ? (
        <div className={cn("mt-3", look.indented && "pl-[52px]")}>
          {sizer ? (
            <div className={look.photo.className} />
          ) : (
            // One photo throughout: it changes shape from network to network.
            <motion.div
              className={cn(
                "relative overflow-hidden bg-zinc-100 dark:bg-zinc-800",
                look.photo.className
              )}
              layout
              style={{ borderRadius: look.photo.radius }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.08 }}
            >
              {/* biome-ignore lint/performance/noImgElement: works in any React project */}
              <motion.img
                alt={photo.alt}
                className="absolute inset-0 size-full object-cover"
                height={506}
                layout
                src={photo.src}
                transition={{ type: "spring", duration: 0.5, bounce: 0.08 }}
                width={900}
              />
            </motion.div>
          )}
        </div>
      ) : null}
      <Fade id={target.platform} still={sizer}>
        <ActionRow look={look} target={target} />
      </Fade>
    </div>
  );
}

/** Its words change with the network, in place. */
function Fade({
  id,
  still,
  children,
}: {
  id: string;
  still?: boolean;
  children: ReactNode;
}) {
  if (still) {
    return children;
  }
  return (
    <motion.div
      animate={{ opacity: 1, filter: "blur(0px)" }}
      initial={{ opacity: 0, filter: "blur(3px)" }}
      key={id}
      transition={{ duration: 0.28, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}

function Avatar({
  author,
  name,
  square,
}: {
  author?: PostAuthor;
  name: string;
  square: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center overflow-hidden bg-[#22372b] bg-center bg-cover font-semibold text-[#f0ead9] text-[17px] transition-[border-radius] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
        // LinkedIn draws company pages as squares.
        square ? "rounded-[6px]" : "rounded-[20px]"
      )}
      style={
        author?.avatar
          ? { backgroundImage: `url("${author.avatar}")` }
          : undefined
      }
    >
      {author?.avatar ? null : name.replace("@", "").slice(0, 1).toUpperCase()}
    </span>
  );
}

function Byline({ name, target }: { name: string; target: PostTarget }) {
  if (target.platform === "linkedin") {
    return (
      <div className="flex h-10 flex-col justify-center">
        <p className="truncate font-semibold text-[14px] leading-[18px]">
          {name}
        </p>
        <p className="flex items-center gap-1 text-[12px] text-zinc-500 leading-4 dark:text-zinc-400">
          <span className="truncate">{target.account}</span> · Now ·
          <Globe aria-hidden="true" className="size-3 shrink-0" />
        </p>
      </div>
    );
  }
  return (
    <p className="flex gap-1 text-[15px] leading-5">
      <span className="min-w-0 truncate font-semibold">{name}</span>
      {name === target.account ? null : (
        <span className="min-w-10 shrink-[5] truncate text-zinc-500 dark:text-zinc-400">
          {target.account}
        </span>
      )}
      <span className="shrink-0 text-zinc-500 dark:text-zinc-400">· now</span>
    </p>
  );
}

const WEB = /((?:https?:\/\/)?(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?|#\w+)/gi;

/** The words, with links in the network's blue and what won't fit marked. */
function Caption({
  caption,
  target,
  clamp,
}: {
  caption: string;
  target: PostTarget;
  clamp: boolean;
}) {
  const [fits, over] = splitAtLimit(target, caption);
  return (
    <p
      className={cn(
        "whitespace-pre-line text-pretty break-words",
        clamp ? "mt-3 text-[14px] leading-5" : "mt-0.5 text-[15px] leading-5"
      )}
    >
      {fits.split(WEB).map((part, i) =>
        i % 2 ? (
          <span
            className="text-[#0a66c2] dark:text-[#71b7fb]"
            // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one text, in order
            key={i}
          >
            {part}
          </span>
        ) : (
          part
        )
      )}
      {over ? (
        <mark className="rounded-[3px] bg-red-100 text-red-800 dark:bg-red-500/25 dark:text-red-200">
          {over}
        </mark>
      ) : null}
    </p>
  );
}

function ActionRow({ look, target }: { look: Look; target: PostTarget }) {
  if (look.actions.length === 0) {
    return null;
  }
  const labelled = target.platform === "linkedin";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-11 items-center justify-between text-zinc-500 dark:text-zinc-400",
        look.indented ? "pl-[52px]" : "px-1"
      )}
    >
      {look.actions.map((Icon, i) => (
        <span
          className="flex items-center gap-1.5 font-medium text-[12.5px]"
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed row of icons
          key={i}
        >
          <Icon className="size-4" strokeWidth={1.75} />
          {labelled ? LINKEDIN_LABELS[i] : null}
        </span>
      ))}
    </div>
  );
}

/** How much room is left on this network, and what can still be done. */
function Footer({
  target,
  caption,
  waiting,
  onEdit,
  onPostNow,
}: {
  target: PostTarget;
  caption: string;
  waiting: boolean;
  onEdit?: () => void;
  onPostNow?: () => void;
}) {
  const limit = limitOf(target);
  const length = lengthOn(target.platform, caption);
  const over = length - limit;
  const failed = target.status === "failed";
  let note = `${length.toLocaleString("en-US")} characters`;
  if (over > 0) {
    note = `${over.toLocaleString("en-US")} too many for ${nameOf(target)}`;
  } else if (Number.isFinite(limit)) {
    note = `${length.toLocaleString("en-US")} of ${limit.toLocaleString("en-US")} characters`;
  }

  return (
    <div className="mt-1 flex min-h-[52px] items-center gap-2 border-black/[0.06] border-t pt-2 pr-1 pb-0.5 pl-4 dark:border-white/[0.08]">
      <p
        className={cn(
          "min-w-0 flex-1 text-pretty text-[13px] tabular-nums leading-[18px]",
          failed || over > 0
            ? "text-red-600 dark:text-red-400"
            : "text-zinc-500 dark:text-zinc-400"
        )}
      >
        {failed && target.error ? target.error : note}
      </p>
      {target.status === "posted" && target.url ? (
        <a
          className={cn(
            "flex h-9 items-center rounded-full px-3 font-medium text-[13px] text-zinc-900 transition-colors duration-150 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-white/[0.08]",
            FOCUS
          )}
          href={target.url}
          rel="noopener"
          target="_blank"
        >
          View
        </a>
      ) : null}
      {onEdit ? (
        <button
          className={cn(
            "h-9 rounded-full px-3 font-medium text-[13px] text-zinc-700 transition-colors duration-150 hover:bg-zinc-100 active:bg-zinc-200 dark:text-zinc-200 dark:active:bg-white/[0.12] dark:hover:bg-white/[0.08]",
            FOCUS
          )}
          onClick={onEdit}
          type="button"
        >
          Edit
        </button>
      ) : null}
      {onPostNow ? <PostNow onPostNow={onPostNow} waiting={waiting} /> : null}
    </div>
  );
}

/** Keeps its place once there is nothing left to send, so focus isn't lost. */
function PostNow({
  waiting,
  onPostNow,
}: {
  waiting: boolean;
  onPostNow: () => void;
}) {
  return (
    <button
      aria-disabled={!waiting}
      className={cn(
        "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 font-medium text-[13px] transition-colors duration-200",
        waiting
          ? "bg-zinc-900 text-white hover:bg-zinc-700 active:bg-zinc-600 dark:bg-white dark:text-zinc-900 dark:active:bg-zinc-300 dark:hover:bg-zinc-200"
          : "cursor-default bg-zinc-100 text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400",
        FOCUS
      )}
      onClick={() => {
        if (waiting) {
          onPostNow();
        }
      }}
      type="button"
    >
      {waiting ? null : (
        <Check aria-hidden="true" className="size-3.5" strokeWidth={2.25} />
      )}
      {waiting ? "Post now" : "Sent"}
    </button>
  );
}

/** Single-color marks, so they take the tab's ink in both themes. */
function PlatformMark({ platform }: { platform: string }) {
  switch (platform) {
    case "x":
      return (
        <svg aria-hidden="true" className="size-3.5" viewBox="0 0 24 24">
          <path
            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
            fill="currentColor"
          />
        </svg>
      );
    case "bluesky":
      return (
        <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24">
          <path
            d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z"
            fill="currentColor"
          />
        </svg>
      );
    case "linkedin":
      return (
        <svg aria-hidden="true" className="size-3.5" viewBox="0 0 24 24">
          <path
            d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.064 2.064 0 1 1 0-4.128 2.064 2.064 0 0 1 0 4.128zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
            fill="currentColor"
          />
        </svg>
      );
    default:
      return (
        <span className="font-semibold text-[12px] uppercase">
          {platform.slice(0, 1)}
        </span>
      );
  }
}
