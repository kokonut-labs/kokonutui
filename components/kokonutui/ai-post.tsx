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

import { ArrowUp, Check, LoaderCircle } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** Where a target is: waiting for its time, going out, live or refused. */
export type PostTargetStatus = "scheduled" | "posting" | "posted" | "failed";

export interface PostTarget {
  /** "x", "bluesky" and "linkedin" get their marks and limits; any other name gets its initial. */
  platform: string;
  /** The account it posts as, e.g. "@quillmoor". */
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

export interface AIPostProps extends Omit<ComponentProps<"div">, "children"> {
  /** The user's message, drawn as a bubble. Only the demo draws one by default. */
  prompt?: string;
  /** What the assistant says above the card. */
  message?: string;
  /** Said under the card once every target is live. */
  done?: string;
  /** A short name for the post, above the card. */
  label?: string;
  /** The text that goes out. */
  caption?: string;
  /** The photo that goes out with it, drawn small next to the text. */
  photo?: PostPhoto;
  /**
   * One row per account. Pass them to drive the card from your scheduler;
   * leave them out for the demo.
   */
  targets?: PostTarget[];
  /** Shows Post now while any target is still scheduled. */
  onPostNow?: () => void;
  /** Shows Edit while any target is still scheduled, for an editor of yours. */
  onEdit?: () => void;
  /**
   * Shows Edit too, but changes the text right here. Called with the new text
   * for the accounts that are still waiting.
   */
  onCaptionChange?: (caption: string) => void;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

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
  prompt: "Post the launch to X, Bluesky and LinkedIn. LinkedIn at 9 tomorrow.",
  message: "Sending X and Bluesky now. LinkedIn goes out at 9:00 tomorrow.",
  done: "All three are live.",
  label: "Launch post",
  caption:
    "Quillmoor 2.0 is out. Offline sync, a faster editor, and dark mode that finally matches your OS. Free for everyone today.",
  photo: {
    src: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=192&h=192&q=80&auto=format&fit=crop",
    alt: "Snowy peaks above a sea of clouds at sunrise",
  },
};

const DEMO_TARGETS: PostTarget[] = [
  { platform: "x", account: "@quillmoor", status: "posting" },
  { platform: "bluesky", account: "quillmoor.dev", status: "posting" },
  {
    platform: "linkedin",
    account: "Quillmoor",
    status: "scheduled",
    when: "Tomorrow 9:00",
  },
];

/** When each demo row lands, in ms from the step that started it. */
const DEMO_STEP_MS = [900, 1500];
const DEMO_POSTED_AT = "8:02";

/**
 * The demo's rows: the first two go live one after the other, and Post now
 * sends the scheduled one.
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
    setTargets((rows) =>
      rows.map((row) =>
        row.status === "scheduled"
          ? { ...row, status: "posting", when: undefined }
          : row
      )
    );
    clearTimeout(sending.current);
    sending.current = setTimeout(
      () =>
        setTargets((rows) =>
          rows.map((row) =>
            row.status === "posting"
              ? { ...row, status: "posted", when: "just now" }
              : row
          )
        ),
      DEMO_STEP_MS[0]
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

/** The length as each network counts it, so a post that fits isn't marked over. */
function lengthOn(platform: string, caption: string) {
  if (platform !== "x" && platform !== "bluesky") {
    return caption.length;
  }
  // One emoji is one character, however many it's stored as.
  const split = (text: string) => [
    ...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text),
  ];
  if (platform === "bluesky") {
    return split(caption).length;
  }
  const links = caption.match(LINK)?.length ?? 0;
  return split(caption.replace(LINK, "")).reduce((sum, { segment }) => {
    const code = segment.codePointAt(0) ?? 0;
    const single = X_SINGLE.some(([a, b]) => code >= a && code <= b);
    return sum + (single ? 1 : 2);
  }, links * X_LINK);
}

/** The one line of state above the text: how many are live. */
function summarize(targets: PostTarget[]) {
  const live = targets.filter((t) => t.status === "posted").length;
  if (targets.some((t) => t.status === "failed")) {
    return { status: "failed" as const, text: "Needs a look" };
  }
  if (targets.length === 0) {
    return { status: undefined, text: "No accounts yet" };
  }
  if (live === targets.length) {
    return { status: "posted" as const, text: "All live" };
  }
  if (live === 0 && targets.every((t) => t.status === "scheduled")) {
    return { status: "scheduled" as const, text: "Scheduled" };
  }
  return { status: undefined, text: `${live} of ${targets.length} live` };
}

/** The chat text around the card: the demo's only when it's the demo. */
function shownText(
  text: Pick<AIPostProps, "prompt" | "message" | "done" | "label" | "caption">,
  isDemo: boolean
) {
  const pick = (value: string | undefined, demo: string) =>
    value ?? (isDemo ? demo : undefined);
  return {
    prompt: pick(text.prompt, DEMO.prompt),
    message: pick(text.message, DEMO.message),
    done: pick(text.done, DEMO.done),
    label: pick(text.label, DEMO.label) ?? "Post",
    caption: pick(text.caption, DEMO.caption) ?? "",
  };
}

const CARD =
  "rounded-[14px] border border-black/10 bg-white dark:border-[#353533] dark:bg-[#262624]";
const MUTED = "text-[13px] text-neutral-500 leading-5 dark:text-neutral-400";
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#3ba6f1] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#262624]";
const TEXT =
  "whitespace-pre-line break-words text-[14px] text-neutral-950 leading-[1.45] dark:text-neutral-50 [@media(pointer:coarse)]:text-base";

/** The post itself: its photo, how far it got, and the text. */
function Post({
  label,
  targets,
  photo,
  caption,
  draft,
  onDraft,
  onSave,
  onCancel,
}: {
  label: string;
  targets: PostTarget[];
  photo?: PostPhoto;
  caption: string;
  /** The text being changed, or null when it isn't. */
  draft: string | null;
  onDraft: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const { status, text } = summarize(targets);
  return (
    <div className="flex gap-3 p-4">
      {photo ? (
        // biome-ignore lint/performance/noImgElement: a plain img works in any framework
        <img
          alt={photo.alt}
          className="size-12 shrink-0 rounded-lg bg-neutral-100 object-cover dark:bg-white/10"
          height={48}
          src={photo.src}
          width={48}
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <p className={cn("flex items-center justify-between gap-3", MUTED)}>
          <span className="truncate" title={label}>
            {label}
          </span>
          <Rolling name={text}>
            {status === "posted" ? <PostedIcon /> : null}
            <span
              className={cn(
                "tabular-nums",
                status === "failed" && STATUS_INK.failed,
                status === "scheduled" && STATUS_INK.scheduled
              )}
            >
              {text}
            </span>
          </Rolling>
        </p>
        {draft === null ? (
          caption && (
            <p className={cn("mt-0.5 line-clamp-4", TEXT)} title={caption}>
              {caption}
            </p>
          )
        ) : (
          // The hidden copy sets the height, so the box grows with the text.
          <div className="relative mt-0.5">
            <p aria-hidden="true" className={cn("invisible", TEXT)}>
              {`${draft}\u200b`}
            </p>
            <textarea
              aria-label="Text of the post"
              className={cn(
                "absolute inset-0 size-full resize-none overflow-hidden bg-transparent caret-[#3ba6f1] outline-none",
                TEXT
              )}
              onChange={(event) => onDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  onCancel();
                } else if (
                  event.key === "Enter" &&
                  (event.metaKey || event.ctrlKey)
                ) {
                  onSave();
                }
              }}
              ref={focusEnd}
              value={draft}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/** Puts the caret at the end of the text as the box appears. */
function focusEnd(box: HTMLTextAreaElement | null) {
  box?.focus();
  box?.setSelectionRange(box.value.length, box.value.length);
}

/** A few words that roll up into the next ones. */
function Rolling({ name, children }: { name: string; children: ReactNode }) {
  return (
    <span className="relative flex h-5 shrink-0 items-center overflow-hidden">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          className="flex items-center gap-1.5 whitespace-nowrap"
          exit={{ y: -10, opacity: 0, filter: "blur(2px)" }}
          initial={{ y: 10, opacity: 0, filter: "blur(2px)" }}
          key={name}
          transition={{ duration: 0.3, ease: EASE_OUT }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The quiet choice, then the main one with its icon in a blue circle. */
function Actions({
  note,
  quiet,
  quietRef,
  main,
}: {
  note?: string;
  quiet?: { label: string; run: () => void };
  quietRef: RefObject<HTMLButtonElement | null>;
  main?: { label: string; icon: ReactNode; run: () => void };
}) {
  return (
    <motion.div
      animate={{ height: "auto", opacity: 1 }}
      className="overflow-hidden"
      exit={{ height: 0, opacity: 0 }}
      initial={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      <div className="flex items-center justify-end gap-2 px-4 pt-1 pb-4">
        <span className={cn("min-w-0 flex-1 truncate max-sm:hidden", MUTED)}>
          {note}
        </span>
        {quiet ? (
          <button
            className={cn(
              "h-9 rounded-full border border-black/10 px-4 font-medium text-[14px] text-neutral-950 transition-colors duration-150 hover:bg-neutral-950/5 active:bg-neutral-950/10 dark:border-white/15 dark:text-neutral-50 dark:active:bg-white/10 dark:hover:bg-white/[0.07]",
              FOCUS
            )}
            onClick={quiet.run}
            ref={quietRef}
            type="button"
          >
            {quiet.label}
          </button>
        ) : null}
        {main ? (
          <button
            className={cn(
              "flex h-9 items-center gap-2 rounded-full bg-neutral-950 pr-4 pl-1 font-medium text-[14px] text-white transition-colors duration-150 hover:bg-neutral-800 active:bg-neutral-700 dark:bg-neutral-50 dark:text-neutral-950 dark:active:bg-neutral-300 dark:hover:bg-neutral-200",
              FOCUS
            )}
            onClick={main.run}
            type="button"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-[#3ba6f1] text-white [&>svg]:size-4">
              {main.icon}
            </span>
            {main.label}
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}

/** Who a change still reaches, in words. */
function waitingFor(targets: PostTarget[]) {
  const names = targets
    .filter((t) => t.status === "scheduled")
    .map((t) => NAMES[t.platform] ?? t.platform);
  return names.length === 1
    ? `Changes ${names[0]} only`
    : "Changes what's left";
}

const keyOf = ({ platform, account }: PostTarget) => `${platform}:${account}`;

/** The text of the post, and the copy being changed while Edit is open. */
function useCaption(
  sent: string,
  {
    isDemo,
    rows,
    onChange,
  }: {
    isDemo: boolean;
    rows: PostTarget[];
    onChange?: (text: string) => void;
  }
) {
  const [draft, setDraft] = useState<string | null>(null);
  // The demo keeps its own changes. An app passes the new text back in.
  const [saved, setSaved] = useState<{ text: string; keys: string[] }>();
  const caption = (isDemo ? saved?.text : undefined) ?? sent;
  const waiting = rows.filter((row) => row.status === "scheduled").map(keyOf);

  // It went out while the text was open: there is nothing left to change.
  if (draft !== null && waiting.length === 0) {
    setDraft(null);
  }

  const save = () => {
    const next = draft?.trim();
    if (next) {
      setSaved({ text: next, keys: waiting });
      onChange?.(next);
    }
    setDraft(null);
  };
  const open = isDemo || onChange ? () => setDraft(caption) : undefined;
  /** The text an account gets: one already live keeps what it was sent. */
  const textFor = (row: PostTarget) => {
    if (row.status === "scheduled") {
      return draft ?? caption;
    }
    return saved?.keys.includes(keyOf(row)) ? caption : sent;
  };
  return { caption, draft, setDraft, save, open, textFor };
}

export default function AIPost({
  prompt,
  message,
  done,
  label,
  caption,
  photo,
  targets,
  onPostNow,
  onEdit,
  onCaptionChange,
  className,
  ...props
}: AIPostProps) {
  const isDemo = targets === undefined;
  const demo = useDemoTargets(isDemo);
  const rows = targets ?? demo.targets;
  const text = shownText({ prompt, message, done, label, caption }, isDemo);
  const postNow = onPostNow ?? (isDemo ? demo.postNow : undefined);
  const waiting = rows.some((t) => t.status === "scheduled");
  const allLive = rows.length > 0 && rows.every((t) => t.status === "posted");
  const words = useCaption(text.caption, {
    isDemo,
    rows,
    onChange: onCaptionChange,
  });
  const edit = onEdit ?? words.open;
  const quietRef = useRef<HTMLButtonElement>(null);
  // Back to the button that opened it, which is still there.
  const close = (run: () => void) => () => {
    quietRef.current?.focus();
    run();
  };
  const cancel = close(() => words.setDraft(null));
  const save = close(words.save);

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={allLive ? "live" : "pending"}
        {...props}
        className={cn("flex w-full max-w-md flex-col gap-4", className)}
      >
        {text.prompt ? (
          <p className="max-w-[85%] self-end text-pretty rounded-[20px] bg-neutral-100 px-4 py-2.5 text-[15px] text-neutral-950 leading-snug dark:bg-[#30302e] dark:text-neutral-50">
            {text.prompt}
          </p>
        ) : null}
        {text.message ? (
          <p className="text-pretty text-[15px] text-neutral-950 leading-7 dark:text-neutral-50">
            {text.message}
          </p>
        ) : null}

        <div className={CARD}>
          <Post
            caption={words.caption}
            draft={words.draft}
            label={text.label}
            onCancel={cancel}
            onDraft={words.setDraft}
            onSave={save}
            photo={photo ?? (isDemo ? DEMO.photo : undefined)}
            targets={rows}
          />

          <ul className="mx-4 border-black/10 border-t py-2 dark:border-[#3a3a38]">
            {rows.map((target) => (
              <TargetRow
                caption={words.textFor(target)}
                key={keyOf(target)}
                target={target}
              />
            ))}
          </ul>

          <AnimatePresence initial={false}>
            {waiting && (postNow || edit) ? (
              <Actions
                quietRef={quietRef}
                {...(words.draft === null
                  ? {
                      quiet: edit && { label: "Edit", run: edit },
                      main: postNow && {
                        label: "Post now",
                        icon: <ArrowUp aria-hidden="true" strokeWidth={2.5} />,
                        run: postNow,
                      },
                    }
                  : {
                      note: waitingFor(rows),
                      quiet: { label: "Cancel", run: cancel },
                      main: {
                        label: "Save",
                        icon: <Check aria-hidden="true" strokeWidth={2.5} />,
                        run: save,
                      },
                    })}
              />
            ) : null}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {allLive && text.done ? (
            <motion.p
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              className="text-pretty text-[15px] text-neutral-950 leading-7 dark:text-neutral-50"
              initial={{ opacity: 0, filter: "blur(4px)", y: 4 }}
              transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.3 }}
            >
              {text.done}
            </motion.p>
          ) : null}
        </AnimatePresence>
        <p aria-live="polite" className="sr-only">
          {summarize(rows).text}
        </p>
      </div>
    </MotionConfig>
  );
}

const STATUS_INK = {
  scheduled: "text-[#0a6aa8] dark:text-[#3ba6f1]",
  failed: "text-red-600 dark:text-red-400",
};

function PostedIcon() {
  return (
    <span className="flex size-4 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-400 dark:text-neutral-950">
      <Check aria-hidden="true" className="size-2.5" strokeWidth={3.5} />
    </span>
  );
}

/** One account: its mark, the character count, and where the post is. */
function TargetRow({
  target,
  caption,
}: {
  target: PostTarget;
  caption: string;
}) {
  const limit = target.limit ?? LIMITS[target.platform];
  const captionLength = lengthOn(target.platform, caption);
  const over = limit !== undefined && captionLength > limit;
  const name = NAMES[target.platform] ?? target.platform;

  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        <span className="flex size-5 shrink-0 items-center justify-center text-neutral-950 dark:text-neutral-50">
          <PlatformMark platform={target.platform} />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className="block truncate text-[14px] text-neutral-950 capitalize leading-5 dark:text-neutral-50"
            title={name}
          >
            {name}
          </span>
          <span className={cn("flex", MUTED)}>
            <span className="truncate" title={target.account}>
              {target.account}
            </span>
            {limit === undefined ? null : (
              <span
                className={cn(
                  "shrink-0 whitespace-pre tabular-nums",
                  // On a phone the account comes first, unless the text is too long.
                  !over && "max-sm:hidden"
                )}
              >
                {" · "}
                <span className={cn(over && STATUS_INK.failed)}>
                  {captionLength.toLocaleString("en-US")} /{" "}
                  {limit.toLocaleString("en-US")}
                </span>
              </span>
            )}
          </span>
        </span>
        <span className={MUTED}>
          <Rolling name={target.status}>
            <Status target={target} />
          </Rolling>
        </span>
        {target.status === "posted" && target.url ? (
          <a
            className={cn(
              "shrink-0 rounded-sm font-medium text-[#0a6aa8] text-[13px] hover:opacity-80 dark:text-[#3ba6f1]",
              FOCUS
            )}
            href={target.url}
            rel="noopener"
            target="_blank"
          >
            View
          </a>
        ) : null}
      </div>
      {target.status === "failed" && target.error ? (
        <p className="mt-1 pl-8 text-[13px] text-red-600 leading-snug dark:text-red-400">
          {target.error}
        </p>
      ) : null}
    </li>
  );
}

function Status({ target }: { target: PostTarget }): ReactNode {
  switch (target.status) {
    case "scheduled":
      return (
        <span className={cn("tabular-nums", STATUS_INK.scheduled)}>
          {target.when ?? "Scheduled"}
        </span>
      );
    case "posting":
      return (
        <>
          <LoaderCircle
            aria-hidden="true"
            className="size-3.5 animate-spin motion-reduce:animate-none"
          />
          <span>Posting</span>
        </>
      );
    case "posted":
      return (
        <>
          <PostedIcon />
          <span className="tabular-nums">
            {target.when ? `Posted ${target.when}` : "Posted"}
          </span>
        </>
      );
    default:
      return <span className={STATUS_INK.failed}>Failed</span>;
  }
}

/** Each network in its own colour. X takes the ink of the row. */
function PlatformMark({ platform }: { platform: string }) {
  switch (platform) {
    case "x":
      return (
        <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24">
          <path
            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
            fill="currentColor"
          />
        </svg>
      );
    case "bluesky":
      return (
        <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24">
          <path
            d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z"
            fill="#1185FE"
          />
        </svg>
      );
    case "linkedin":
      return (
        <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24">
          <path
            d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.064 2.064 0 1 1 0-4.128 2.064 2.064 0 0 1 0 4.128zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
            fill="#0A66C2"
          />
        </svg>
      );
    default:
      return (
        <span className="font-semibold text-[14px] uppercase">
          {platform.slice(0, 1)}
        </span>
      );
  }
}
