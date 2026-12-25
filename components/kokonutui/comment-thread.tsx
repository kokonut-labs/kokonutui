"use client";

/**
 * @author: @dorianbaffier
 * @description: Comment Thread
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Heart } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  createContext,
  type FormEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface CommentAuthor {
  name: string;
  /** Image URL. Without one, the first letter shows. */
  avatar?: string;
}

export interface ThreadComment extends CommentAuthor {
  id: string;
  text: string;
  /** How long ago, already formatted, such as "3h". */
  time: string;
  /** Includes yours when `liked` is set. */
  likes?: number;
  liked?: boolean;
  replies?: ThreadComment[];
}

export interface CommentThreadProps
  extends Omit<ComponentProps<"section">, "children" | "title"> {
  title?: string;
  /**
   * New replies and likes show at once. When you pass a new list, it takes
   * over from them, so send back your saved comments when they change.
   */
  comments?: ThreadComment[];
  you?: CommentAuthor;
  /** `parentId` is `null` for a comment that isn't a reply. */
  onComment?: (text: string, parentId: string | null) => void;
  onLikeChange?: (commentId: string, liked: boolean) => void;
}

const face = (seed: string, tint: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${seed}&size=128&scale=138&translateY=6&backgroundColor=${tint}`;
const DEMO_COMMENTS: ThreadComment[] = [
  {
    id: "mangwon",
    name: "Ines",
    avatar: face("Ines", "d6c6ef"),
    time: "3h",
    text: "Stay in Mangwon. It’s one stop from Hongdae, half as loud, and the market does lunch for the price of a coffee.",
    likes: 24,
    replies: [
      {
        id: "bike",
        name: "Jun",
        avatar: face("Jun", "d1d4f9"),
        time: "2h",
        text: "Seconding Mangwon. Rent a bike by the river and you’re in Yeouido in twenty minutes.",
        likes: 9,
        replies: [
          {
            id: "kid",
            name: "Lena",
            avatar: face("Lena", "f6d5b8"),
            time: "1h",
            text: "Is that doable with a kid on the back?",
            likes: 1,
          },
          {
            id: "flat",
            name: "Jun",
            avatar: face("Jun", "d1d4f9"),
            time: "48m",
            text: "Yes, it’s flat the whole way and there’s a separate lane.",
            likes: 6,
          },
        ],
      },
      {
        id: "train",
        name: "Noah",
        avatar: face("Noah", "c8e6c9"),
        time: "1h",
        text: "Only downside is the last train. Check line 6 before you book dinner.",
        likes: 4,
      },
    ],
  },
  {
    id: "jongno",
    name: "Priya",
    avatar: face("Priya", "b6e3f4"),
    time: "2h",
    text: "For a first trip I’d still say Jongno. You can walk to the palaces before the buses arrive.",
    likes: 11,
  },
];
const DEMO_YOU: CommentAuthor = {
  name: "Yuna",
  avatar: face("Yuna", "ffd5dc"),
};

/** Replies below this level line up instead of moving further right. */
const MAX_DEPTH = 3;
const EASE = [0.23, 1, 0.32, 1] as const;
const TEXT_BUTTON =
  "h-8 rounded-full px-2 font-medium transition-colors hover:text-zinc-900 dark:hover:text-zinc-100";
/** The elbow from a parent's line into a face, 29px to its left. */
const ELBOW =
  "absolute -top-3 -left-[29px] h-[26px] w-[19px] rounded-bl-[12px] border-[color:var(--thread)] border-b-2 border-l-2 transition-colors duration-150";
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-zinc-900";

const countOf = (comment: ThreadComment): number =>
  (comment.replies ?? []).reduce((sum, r) => sum + 1 + countOf(r), 0);

const authorsOf = (comment: ThreadComment): CommentAuthor[] =>
  (comment.replies ?? []).flatMap((r) => [r, ...authorsOf(r)]);

const flat = (comment: ThreadComment): ThreadComment[] => [
  { ...comment, replies: undefined },
  ...(comment.replies ?? []).flatMap(flat),
];

/** Your new replies put in their place, and nothing nested past the limit. */
function arrange(
  list: ThreadComment[],
  added: Record<string, ThreadComment[]>,
  depth = 0
): ThreadComment[] {
  const full = list.map((c) => ({
    ...c,
    replies: arrange(
      [...(c.replies ?? []), ...(added[c.id] ?? [])],
      added,
      depth + 1
    ),
  }));
  return depth === MAX_DEPTH ? full.flatMap(flat) : full;
}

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
interface Thread {
  you: CommentAuthor;
  likes: Record<string, boolean>;
  toggleLike: (comment: ThreadComment) => void;
  /** The comment being answered. */
  target: string | null;
  setTarget: (id: string | null) => void;
  submit: (text: string, parentId: string | null) => void;
}

const ThreadContext = createContext<Thread | null>(null);

function useThread() {
  const thread = useContext(ThreadContext);
  if (!thread) {
    throw new Error("Comments must be rendered inside CommentThread");
  }
  return thread;
}

function Composer({
  label,
  action,
  onSend,
  onClose,
}: {
  label: string;
  action: string;
  onSend: (text: string) => void;
  /** Set for a reply: it takes focus, and can be cancelled. */
  onClose?: () => void;
}) {
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const reply = Boolean(onClose);
  const open = reply || text !== "";

  useEffect(() => {
    if (reply) {
      field.current?.focus({ preventScroll: true });
    }
  }, [reply]);

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    const value = text.trim();
    if (value) {
      onSend(value);
      setText("");
    }
  };

  return (
    <form
      className="rounded-[20px] bg-zinc-100 p-1.5 transition-shadow focus-within:shadow-[inset_0_0_0_1px_var(--color-zinc-300)] dark:bg-white/[0.06] dark:focus-within:shadow-[inset_0_0_0_1px_var(--color-zinc-600)]"
      onSubmit={send}
    >
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <textarea
        className="field-sizing-content block max-h-40 min-h-10 w-full resize-none bg-transparent px-2.5 py-2 text-[16px] leading-snug outline-none placeholder:text-zinc-500 sm:text-[14.5px] dark:placeholder:text-zinc-400"
        id={id}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            onClose?.();
          } else if (
            e.key === "Enter" &&
            !e.shiftKey &&
            !e.nativeEvent.isComposing
          ) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={label}
        ref={field}
        rows={1}
        value={text}
      />
      {open && (
        <div className="flex justify-end gap-1">
          {onClose && (
            <button
              className={cn(
                "h-8 rounded-full px-3 font-medium text-[13px] text-zinc-600 transition-colors hover:bg-black/[0.05] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100",
                FOCUS
              )}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
          )}
          <button
            className={cn(
              "h-8 rounded-full bg-zinc-900 px-3.5 font-medium text-[13px] text-white transition-colors hover:bg-zinc-700 disabled:bg-zinc-300 disabled:text-zinc-500 dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400 dark:hover:bg-white",
              FOCUS
            )}
            disabled={!text.trim()}
            type="submit"
          >
            {action}
          </button>
        </div>
      )}
    </form>
  );
}

function LikeButton({ comment }: { comment: ThreadComment }) {
  const { likes, toggleLike } = useThread();
  const before = Boolean(comment.liked);
  const liked = likes[comment.id] ?? before;
  const total = (comment.likes ?? 0) + Number(liked) - Number(before);
  return (
    <button
      aria-label={`Like ${comment.name}’s comment, ${total}`}
      aria-pressed={liked}
      className={cn(
        TEXT_BUTTON,
        "flex items-center gap-1.5",
        liked &&
          "text-rose-600 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-400",
        FOCUS
      )}
      onClick={() => toggleLike(comment)}
      type="button"
    >
      <motion.span
        animate={{ rotate: liked ? [0, -14, 0] : 0 }}
        initial={false}
        transition={{ duration: 0.35, ease: EASE }}
      >
        <Heart
          aria-hidden
          className={cn("size-3.5", liked && "fill-current")}
        />
      </motion.span>
      <Rolling value={total} />
    </button>
  );
}

/** The faces a folded branch leaves behind. */
function Folded({
  comment,
  onOpen,
}: {
  comment: ThreadComment;
  onOpen: () => void;
}) {
  const total = countOf(comment);
  const people = [
    ...new Map(authorsOf(comment).map((a) => [a.name, a])).values(),
  ].slice(0, 3);
  return (
    <motion.button
      animate={{ opacity: 1, x: 0 }}
      className={cn(
        TEXT_BUTTON,
        "ml-1 flex items-center gap-2 pr-2.5 pl-1",
        FOCUS
      )}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      initial={{ opacity: 0, x: -6 }}
      onClick={onOpen}
      transition={{ duration: 0.25, delay: 0.08, ease: EASE }}
      type="button"
    >
      <span className="flex">
        {people.map((person, i) => (
          <motion.span
            animate={{ y: 0, opacity: 1 }}
            className={cn(
              "rounded-full ring-2 ring-white dark:ring-zinc-900",
              i > 0 && "-ml-1.5"
            )}
            initial={{ y: 14, opacity: 0 }}
            key={person.name}
            transition={{ delay: 0.06 + i * 0.04, duration: 0.3, ease: EASE }}
          >
            <Avatar name={person.name} size={20} src={person.avatar} />
          </motion.span>
        ))}
      </span>
      {total} {total === 1 ? "reply" : "replies"}
    </motion.button>
  );
}

/** From under the face down to where the first elbow picks the line up. */
function Stem({
  label,
  face: size,
  onFold,
  onHot,
}: {
  label: string;
  face: number;
  onFold: () => void;
  onHot: (hot: boolean) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const button = ref.current;
    const row = button?.parentElement;
    const list = row?.querySelector("ul");
    if (!(button && row && list)) {
      return;
    }
    const read = () =>
      setHeight(
        list.getBoundingClientRect().top - button.getBoundingClientRect().top
      );
    read();
    const observer = new ResizeObserver(read);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  return (
    <button
      aria-label={label}
      className="absolute bottom-6 w-6 -translate-x-1/2 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
      onClick={onFold}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHot(true)}
      onPointerLeave={() => onHot(false)}
      ref={ref}
      style={{ left: size / 2, top: size + 4 }}
      type="button"
    >
      <span
        className="absolute top-0 left-1/2 w-0.5 -translate-x-1/2 rounded-t-full bg-[var(--thread)] transition-colors duration-150"
        style={{ height }}
      />
    </button>
  );
}

function Comment({
  comment,
  depth = 0,
  lines,
}: {
  comment: ThreadComment;
  depth?: number;
  /** The parent's line, running past or into this comment. */
  lines?: ReactNode;
}) {
  const { you, target, setTarget, submit } = useThread();
  const [folded, setFolded] = useState(false);
  const [hot, setHot] = useState(false);
  const replies = comment.replies ?? [];
  const total = countOf(comment);
  const replying = target === comment.id;
  const branch = total > 0 || replying;
  const open = branch && !folded;
  const size = depth === 0 ? 32 : 26;

  return (
    <li className="relative">
      {lines}
      {/* The stem and its elbows share one colour, so pointing lights them all. */}
      <div
        className="relative flex gap-3"
        style={
          {
            "--thread": hot ? "var(--thread-hot)" : "var(--thread-rest)",
          } as CSSProperties
        }
      >
        <Avatar name={comment.name} size={size} src={comment.avatar} />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-2 text-[13.5px] leading-5">
            <span className="truncate font-semibold">{comment.name}</span>
            <span className="shrink-0 text-[12.5px] text-zinc-500 dark:text-zinc-400">
              {comment.time}
            </span>
          </p>
          <p className="mt-0.5 whitespace-pre-line text-pretty break-words text-[14.5px] text-zinc-700 leading-[1.5] dark:text-zinc-300">
            {comment.text}
          </p>
          <div className="mt-1 -ml-2 flex items-center text-[12.5px] text-zinc-500 dark:text-zinc-400">
            <LikeButton comment={comment} />
            <button
              className={cn(TEXT_BUTTON, FOCUS)}
              onClick={() => {
                setFolded(false);
                setTarget(replying ? null : comment.id);
              }}
              type="button"
            >
              Reply
            </button>
            <AnimatePresence initial={false}>
              {folded && branch && (
                <Folded comment={comment} onOpen={() => setFolded(false)} />
              )}
            </AnimatePresence>
          </div>

          <div
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
            )}
            inert={!open}
            // Back under the face, with room for the 2px line and focus rings.
            style={{ marginLeft: -(size / 2 + 12) }}
          >
            <div className="-ml-1 overflow-hidden pl-1">
              <ul className="space-y-3 pt-3 pl-7">
                {replies.map((reply, i) => (
                  <Comment
                    comment={reply}
                    depth={depth + 1}
                    key={reply.id}
                    lines={
                      <>
                        <span aria-hidden className={ELBOW} />
                        {(i < replies.length - 1 || replying) && (
                          <span
                            aria-hidden
                            className="absolute -top-3 -bottom-3 -left-[29px] border-[color:var(--thread)] border-l-2 transition-colors duration-150"
                          />
                        )}
                      </>
                    }
                  />
                ))}
                <AnimatePresence initial={false}>
                  {replying && (
                    <motion.li
                      animate={{ opacity: 1, y: 0 }}
                      className="relative flex gap-3"
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      initial={{ opacity: 0, y: -6 }}
                      key="composer"
                      transition={{ duration: 0.25, ease: EASE }}
                    >
                      <span aria-hidden className={ELBOW} />
                      <Avatar name={you.name} size={26} src={you.avatar} />
                      <div className="min-w-0 flex-1">
                        <Composer
                          action="Reply"
                          label={`Reply to ${comment.name}`}
                          onClose={() => setTarget(null)}
                          onSend={(text) => submit(text, comment.id)}
                        />
                      </div>
                    </motion.li>
                  )}
                </AnimatePresence>
              </ul>
            </div>
          </div>
        </div>
        {open && (
          <Stem
            face={size}
            label={`Hide replies to ${comment.name}`}
            onFold={() => {
              setTarget(null);
              setHot(false);
              setFolded(total > 0);
            }}
            onHot={setHot}
          />
        )}
      </div>
    </li>
  );
}

/** Replies hang from one drawn line; press the line to fold the branch. */
export default function CommentThread({
  title = "Where to stay in Seoul?",
  comments = DEMO_COMMENTS,
  you = DEMO_YOU,
  onComment,
  onLikeChange,
  className,
  ...props
}: CommentThreadProps) {
  const [source, setSource] = useState(comments);
  const [added, setAdded] = useState<Record<string, ThreadComment[]>>({});
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [target, setTarget] = useState<string | null>(null);
  if (source !== comments) {
    setSource(comments);
    setAdded({});
    setLikes({});
  }

  const list = useMemo(
    () => arrange([...comments, ...(added[""] ?? [])], added),
    [comments, added]
  );
  const total = list.reduce((sum, c) => sum + 1 + countOf(c), 0);

  const thread: Thread = {
    you,
    likes,
    toggleLike: (comment) => {
      const next = !(likes[comment.id] ?? comment.liked ?? false);
      setLikes((all) => ({ ...all, [comment.id]: next }));
      onLikeChange?.(comment.id, next);
    },
    target,
    setTarget,
    submit: (text, parentId) => {
      const key = parentId ?? "";
      const comment: ThreadComment = {
        ...you,
        id: `new-${key}-${Date.now()}`,
        text,
        time: "now",
      };
      setAdded((all) => ({ ...all, [key]: [...(all[key] ?? []), comment] }));
      setTarget(null);
      onComment?.(text, parentId);
    },
  };

  return (
    <ThreadContext.Provider value={thread}>
      <MotionConfig reducedMotion="user">
        <section
          {...props}
          className={cn(
            "w-full max-w-xl rounded-3xl bg-white p-5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] [--thread-hot:var(--color-zinc-900)] [--thread-rest:var(--color-zinc-200)] sm:p-6 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)] dark:[--thread-hot:var(--color-zinc-200)] dark:[--thread-rest:var(--color-zinc-700)]",
            className
          )}
        >
          <h3 className="flex flex-wrap items-baseline gap-x-2 font-semibold text-[17px] tracking-tight">
            {title}
            <span className="font-normal text-[14px] text-zinc-500 dark:text-zinc-400">
              <Rolling value={total} /> {total === 1 ? "comment" : "comments"}
            </span>
          </h3>
          <ul className="mt-5 space-y-5">
            {list.map((comment) => (
              <Comment comment={comment} key={comment.id} />
            ))}
          </ul>
          <div className="mt-5 flex gap-3">
            <Avatar
              className="mt-2.5"
              name={you.name}
              size={32}
              src={you.avatar}
            />
            <div className="min-w-0 flex-1">
              <Composer
                action="Comment"
                label="Add a comment"
                onSend={(text) => thread.submit(text, null)}
              />
            </div>
          </div>
        </section>
      </MotionConfig>
    </ThreadContext.Provider>
  );
}
