"use client";

import { Heart } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE, Face, FOCUS, Rolling } from "./lib";

interface Note {
  id: string;
  name: string;
  ago: string;
  text: string;
  likes: number;
  liked?: boolean;
  replies?: Note[];
}

const START: Note[] = [
  {
    id: "a",
    name: "Ines",
    ago: "3h",
    text: "Stay in Mangwon. It’s one stop from Hongdae, half as loud, and the market does lunch for the price of a coffee.",
    likes: 24,
    replies: [
      {
        id: "a1",
        name: "Jun",
        ago: "2h",
        text: "Seconding Mangwon. Rent a bike by the river and you’re in Yeouido in twenty minutes.",
        likes: 9,
        replies: [
          {
            id: "a1a",
            name: "Lena",
            ago: "1h",
            text: "Is that doable with a kid on the back?",
            likes: 1,
          },
          {
            id: "a1b",
            name: "Jun",
            ago: "48m",
            text: "Yes, it’s flat the whole way and there’s a separate lane.",
            likes: 6,
          },
        ],
      },
      {
        id: "a2",
        name: "Noah",
        ago: "1h",
        text: "Only downside is the last train. Check line 6 before you book dinner.",
        likes: 4,
      },
    ],
  },
  {
    id: "b",
    name: "Priya",
    ago: "2h",
    text: "For a first trip I’d still say Jongno. You can walk to the palaces before the buses arrive.",
    likes: 11,
  },
];

const count = (n: Note): number =>
  (n.replies ?? []).reduce((sum, r) => sum + 1 + count(r), 0);
const names = (n: Note): string[] =>
  (n.replies ?? []).flatMap((r) => [r.name, ...names(r)]);

function add(list: Note[], to: string, note: Note): Note[] {
  return list.map((n) =>
    n.id === to
      ? { ...n, replies: [...(n.replies ?? []), note] }
      : { ...n, replies: n.replies && add(n.replies, to, note) }
  );
}

function Composer({
  to,
  onSend,
  onClose,
}: {
  to: string;
  onSend: (text: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if (text.trim()) {
      onSend(text.trim());
    }
  };
  return (
    <form
      className="rounded-2xl bg-zinc-100 p-1.5 dark:bg-white/[0.06]"
      onSubmit={send}
    >
      <label className="sr-only" htmlFor={id}>
        Reply to {to}
      </label>
      <textarea
        className="field-sizing-content block max-h-40 min-h-10 w-full resize-none bg-transparent px-2.5 py-2 text-[16px] leading-snug outline-none placeholder:text-zinc-500 sm:text-[14.5px] dark:placeholder:text-zinc-400"
        id={id}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            onClose();
          } else if (
            e.key === "Enter" &&
            !e.shiftKey &&
            !e.nativeEvent.isComposing
          ) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={`Reply to ${to}`}
        ref={field}
        rows={1}
        value={text}
      />
      <div className="flex justify-end gap-1">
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
        <button
          className={cn(
            "h-8 rounded-full bg-zinc-900 px-3.5 font-medium text-[13px] text-white transition-colors hover:bg-zinc-700 disabled:bg-zinc-300 disabled:text-zinc-500 dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400 dark:hover:bg-white",
            FOCUS
          )}
          disabled={!text.trim()}
          type="submit"
        >
          Reply
        </button>
      </div>
    </form>
  );
}

function Item({
  note,
  depth,
  last,
  replyTo,
  setReplyTo,
  onAdd,
}: {
  note: Note;
  depth: number;
  last: boolean;
  replyTo: string | null;
  setReplyTo: (id: string | null) => void;
  onAdd: (to: string, text: string) => void;
}) {
  const [folded, setFolded] = useState(false);
  const [liked, setLiked] = useState(Boolean(note.liked));
  const [hot, setHot] = useState(false);
  const total = count(note);
  const replying = replyTo === note.id;
  const branch = total > 0 || replying;
  const face = depth === 0 ? 32 : 26;
  const people = [...new Set(names(note))].slice(0, 3);

  return (
    <li className="relative flex gap-3">
      {/* The elbow from the parent's line into this face. */}
      {depth > 0 && (
        <>
          <span
            aria-hidden
            className={cn(
              "absolute -top-3 h-[26px] w-[19px] rounded-bl-[12px] border-b-2 border-l-2 transition-colors duration-150",
              "border-[color:var(--thread)]"
            )}
            style={{ left: -29 }}
          />
          {!last && (
            <span
              aria-hidden
              className="absolute -top-3 -bottom-3 border-[color:var(--thread)] border-l-2 transition-colors duration-150"
              style={{ left: -29 }}
            />
          )}
        </>
      )}
      <div
        className="flex shrink-0 flex-col items-center"
        style={{ width: face }}
      >
        <Face name={note.name} size={face} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2 text-[13.5px] leading-5">
          <span className="font-semibold">{note.name}</span>
          <span className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
            {note.ago}
          </span>
        </p>
        <p className="mt-0.5 text-pretty text-[14.5px] text-zinc-700 leading-[1.5] dark:text-zinc-300">
          {note.text}
        </p>
        <div className="mt-1 -ml-2 flex items-center text-[12.5px] text-zinc-500 dark:text-zinc-400">
          <button
            aria-label={`Like ${note.name}’s comment`}
            aria-pressed={liked}
            className={cn(
              "relative flex h-8 items-center gap-1.5 rounded-full px-2 font-medium transition-colors hover:text-zinc-900 dark:hover:text-zinc-100",
              liked &&
                "text-rose-600 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-400",
              FOCUS
            )}
            onClick={() => setLiked((v) => !v)}
            type="button"
          >
            <motion.span
              animate={{ rotate: liked ? [0, -14, 0] : 0 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <Heart
                aria-hidden
                className={cn("size-3.5", liked && "fill-current")}
              />
            </motion.span>
            <Rolling value={note.likes + (liked ? 1 : 0)} />
          </button>
          <button
            className={cn(
              "h-8 rounded-full px-2 font-medium transition-colors hover:text-zinc-900 dark:hover:text-zinc-100",
              FOCUS
            )}
            onClick={() => {
              setFolded(false);
              setReplyTo(replying ? null : note.id);
            }}
            type="button"
          >
            Reply
          </button>
          <AnimatePresence initial={false}>
            {folded && (
              <motion.button
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "ml-1 flex h-8 items-center gap-2 rounded-full pr-2.5 pl-1 font-medium transition-colors hover:text-zinc-900 dark:hover:text-zinc-100",
                  FOCUS
                )}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                initial={{ opacity: 0, x: -6 }}
                onClick={() => setFolded(false)}
                transition={{ duration: 0.25, delay: 0.08, ease: EASE }}
                type="button"
              >
                <span className="flex">
                  {people.map((p, i) => (
                    <motion.span
                      animate={{ y: 0, opacity: 1 }}
                      className={cn(
                        "rounded-full ring-2 ring-white dark:ring-zinc-900",
                        i > 0 && "-ml-1.5"
                      )}
                      initial={{ y: 14, opacity: 0 }}
                      key={p}
                      transition={{
                        delay: 0.06 + i * 0.04,
                        duration: 0.3,
                        ease: EASE,
                      }}
                    >
                      <Face name={p} size={20} />
                    </motion.span>
                  ))}
                </span>
                {total} {total === 1 ? "reply" : "replies"}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            branch && !folded ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
          )}
          inert={!branch || folded}
          // The branch and its elbows share one colour, so hovering lights all of it.
          style={
            {
              "--thread": hot ? "var(--thread-hot)" : "var(--thread-rest)",
              marginLeft: -(face / 2 + 12),
              paddingLeft: 0,
            } as never
          }
        >
          <div
            className="overflow-hidden"
            style={{ marginLeft: -4, paddingLeft: 4 }}
          >
            <ul className="space-y-3 pt-3" style={{ paddingLeft: 28 }}>
              {note.replies?.map((r, i) => (
                <Item
                  depth={depth + 1}
                  key={r.id}
                  last={i === (note.replies?.length ?? 0) - 1 && !replying}
                  note={r}
                  onAdd={onAdd}
                  replyTo={replyTo}
                  setReplyTo={setReplyTo}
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
                    <span
                      aria-hidden
                      className="absolute -top-3 h-[26px] w-[19px] rounded-bl-[12px] border-[color:var(--thread)] border-b-2 border-l-2"
                      style={{ left: -29 }}
                    />
                    <Face name="Yuna" size={26} />
                    <div className="min-w-0 flex-1">
                      <Composer
                        onClose={() => setReplyTo(null)}
                        onSend={(text) => onAdd(note.id, text)}
                        to={note.name}
                      />
                    </div>
                  </motion.li>
                )}
              </AnimatePresence>
            </ul>
          </div>
        </div>
      </div>
      {/* The line itself: hover to see the branch, click to fold it. */}
      {branch && !folded && (
        <>
          <button
            aria-label={`Hide ${total} replies to ${note.name}`}
            className="group absolute bottom-6 w-6 -translate-x-1/2 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
            onClick={() => {
              setReplyTo(null);
              setHot(false);
              setFolded(true);
            }}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHot(true)}
            onPointerLeave={() => setHot(false)}
            style={{ left: face / 2, top: face + 4 }}
            type="button"
          >
            <Stem hot={hot} />
          </button>
        </>
      )}
    </li>
  );
}

/** From under the face down to where the first elbow picks the line up. */
function Stem({ hot }: { hot: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const button = ref.current?.parentElement;
    const row = button?.parentElement;
    const list = row?.querySelector("ul");
    if (!(button && list)) {
      return;
    }
    const read = () =>
      setHeight(
        list.getBoundingClientRect().top - button.getBoundingClientRect().top
      );
    read();
    const ro = new ResizeObserver(read);
    ro.observe(row as Element);
    return () => ro.disconnect();
  }, []);
  return (
    <span
      className="absolute top-0 left-1/2 w-0.5 -translate-x-1/2 rounded-t-full transition-colors duration-150"
      ref={ref}
      style={{
        height,
        background: hot ? "var(--thread-hot)" : "var(--thread-rest)",
      }}
    />
  );
}

/** Replies hang from one drawn line; press the line to fold the branch. */
export default function CommentsBranches() {
  const [notes, setNotes] = useState(START);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const onAdd = (to: string, text: string) => {
    setNotes((list) =>
      add(list, to, {
        id: crypto.randomUUID(),
        name: "Yuna",
        ago: "now",
        text,
        likes: 0,
      })
    );
    setReplyTo(null);
  };
  const total = notes.reduce((sum, n) => sum + 1 + count(n), 0);
  return (
    <MotionConfig reducedMotion="user">
      <section
        className={cn(
          CARD,
          "w-full max-w-xl p-5 [--thread-hot:var(--color-zinc-900)] [--thread-rest:var(--color-zinc-200)] sm:p-6 dark:[--thread-hot:var(--color-zinc-200)] dark:[--thread-rest:var(--color-zinc-700)]"
        )}
      >
        <h3 className="flex items-baseline gap-2 font-semibold text-[17px] tracking-tight">
          Where to stay in Seoul?
          <span className="font-normal text-[14px] text-zinc-500 dark:text-zinc-400">
            <Rolling value={total} /> comments
          </span>
        </h3>
        <ul className="mt-5 space-y-5">
          {notes.map((n, i) => (
            <Item
              depth={0}
              key={n.id}
              last={i === notes.length - 1}
              note={n}
              onAdd={onAdd}
              replyTo={replyTo}
              setReplyTo={setReplyTo}
            />
          ))}
        </ul>
      </section>
    </MotionConfig>
  );
}
