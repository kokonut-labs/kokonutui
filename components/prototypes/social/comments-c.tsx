"use client";

import { ArrowUp, Check } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, Face, FOCUS } from "./lib";

interface Note {
  id: string;
  name: string;
  ago: string;
  text: string;
}

const START: Note[] = [
  {
    id: "1",
    name: "Theo",
    ago: "Tue",
    text: "The blue on the cover prints almost purple. Can we try the 2935?",
  },
  {
    id: "2",
    name: "Sofia",
    ago: "Tue",
    text: "Tried it on both papers. 2935 holds up on the matte one, the gloss still shifts.",
  },
  {
    id: "3",
    name: "Theo",
    ago: "9:12",
    text: "Matte then. Send me one sheet and I’ll sign it off.",
  },
];

const SPRING = { type: "spring", duration: 0.55, bounce: 0.1 } as const;

/** Resolve shuts the whole conversation into a single line, like a drawer. */
export default function CommentsResolve() {
  const [notes, setNotes] = useState(START);
  const [text, setText] = useState("");
  const [resolved, setResolved] = useState(false);
  const [typing, setTyping] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const answered = useRef(false);
  const people = [...new Set(notes.map((n) => n.name))];

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    const value = text.trim();
    if (!value) {
      return;
    }
    setNotes((n) => [
      ...n,
      { id: crypto.randomUUID(), name: "Yuna", ago: "now", text: value },
    ]);
    setText("");
    if (!answered.current) {
      answered.current = true;
      setTimeout(() => setTyping(true), 900);
    }
  };

  useEffect(() => {
    if (!typing || resolved) {
      return;
    }
    const id = setTimeout(() => {
      setTyping(false);
      setNotes((n) => [
        ...n,
        {
          id: "auto",
          name: "Sofia",
          ago: "now",
          text: "On its way, it’ll be on your desk by four.",
        },
      ]);
    }, 2200);
    return () => clearTimeout(id);
  }, [typing, resolved]);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div className="w-full max-w-[420px]">
        <motion.section
          className={cn(CARD, "overflow-hidden")}
          layout
          style={{ borderRadius: resolved ? 28 : 24 }}
        >
          <motion.header
            className="flex h-14 items-center gap-3 pr-2 pl-4"
            layout="position"
          >
            <div className="flex">
              {people.map((p, i) => (
                <motion.span
                  className={cn(
                    "rounded-full ring-2 ring-white dark:ring-zinc-900",
                    i > 0 && "-ml-2"
                  )}
                  key={p}
                  layout="position"
                >
                  <Face name={p} size={26} />
                </motion.span>
              ))}
            </div>
            <div className="relative h-5 min-w-0 flex-1 text-[14px]">
              <AnimatePresence initial={false}>
                <motion.p
                  animate={{ y: 0, opacity: 1 }}
                  className="absolute inset-0 truncate font-medium leading-5"
                  exit={{ y: resolved ? -14 : 14, opacity: 0 }}
                  initial={{ y: resolved ? 14 : -14, opacity: 0 }}
                  key={resolved ? "done" : "open"}
                  transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                >
                  {resolved ? (
                    <>
                      Resolved{" "}
                      <span className="font-normal text-zinc-500 dark:text-zinc-400">
                        · {notes.length} comments
                      </span>
                    </>
                  ) : (
                    "Cover, second proof"
                  )}
                </motion.p>
              </AnimatePresence>
            </div>
            <button
              aria-pressed={resolved}
              className={cn(
                "flex h-10 items-center gap-1.5 rounded-full px-3.5 font-medium text-[13px] transition-colors duration-200",
                resolved
                  ? "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/[0.07]"
                  : "bg-zinc-100 hover:bg-emerald-100 hover:text-emerald-800 dark:bg-white/[0.07] dark:hover:bg-emerald-400/15 dark:hover:text-emerald-300",
                FOCUS
              )}
              onClick={() => setResolved((r) => !r)}
              type="button"
            >
              {!resolved && <Check aria-hidden className="size-4" />}
              {resolved ? "Reopen" : "Resolve"}
            </button>
          </motion.header>

          <AnimatePresence initial={false} mode="popLayout">
            {!resolved && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -24, transition: { duration: 0.2 } }}
                initial={{ opacity: 0, y: -16 }}
                key="body"
                layout="position"
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              >
                <ul className="space-y-4 px-4 pt-2 pb-4">
                  <AnimatePresence initial={false}>
                    {notes.map((n) => (
                      <motion.li
                        animate={{ opacity: 1, y: 0 }}
                        className="flex gap-3"
                        initial={{ opacity: 0, y: 28 }}
                        key={n.id}
                        layout="position"
                      >
                        <Face name={n.name} size={30} />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-baseline gap-2 text-[13.5px]">
                            <span className="font-semibold">{n.name}</span>
                            <span className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
                              {n.ago}
                            </span>
                          </p>
                          <p className="text-pretty text-[14.5px] text-zinc-700 leading-[1.5] dark:text-zinc-300">
                            {n.text}
                          </p>
                        </div>
                      </motion.li>
                    ))}
                    {typing && (
                      <motion.li
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 text-[13px] text-zinc-500 dark:text-zinc-400"
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        initial={{ opacity: 0, y: 8 }}
                        key="typing"
                      >
                        <Face name="Sofia" size={30} />
                        Sofia is writing
                        <span aria-hidden className="-ml-2 flex gap-[3px]">
                          {[0, 1, 2].map((d) => (
                            <motion.span
                              animate={{ opacity: [0.25, 1, 0.25] }}
                              className="size-[3px] rounded-full bg-current"
                              key={d}
                              transition={{
                                duration: 1.1,
                                repeat: Number.POSITIVE_INFINITY,
                                delay: d * 0.15,
                              }}
                            />
                          ))}
                        </span>
                      </motion.li>
                    )}
                  </AnimatePresence>
                </ul>
                <form
                  className="mx-2 mb-2 flex items-end gap-2 rounded-[18px] bg-zinc-100 p-1.5 pl-3.5 transition-shadow focus-within:shadow-[inset_0_0_0_1px_var(--color-zinc-300)] dark:focus-within:shadow-[inset_0_0_0_1px_var(--color-zinc-600)] dark:bg-white/[0.06]"
                  onSubmit={send}
                >
                  <textarea
                    aria-label="Write a comment"
                    className="field-sizing-content max-h-32 min-h-9 min-w-0 flex-1 resize-none bg-transparent py-[7px] text-[16px] leading-[22px] outline-none placeholder:text-zinc-500 sm:text-[14.5px] dark:placeholder:text-zinc-400"
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    placeholder="Write a comment"
                    ref={field}
                    rows={1}
                    value={text}
                  />
                  <button
                    aria-label="Send"
                    className={cn(
                      "relative flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-colors after:absolute after:-inset-1 hover:bg-zinc-700 disabled:bg-zinc-300 disabled:text-white dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400",
                      FOCUS
                    )}
                    disabled={!text.trim()}
                    type="submit"
                  >
                    <ArrowUp aria-hidden className="size-[18px]" />
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </div>
    </MotionConfig>
  );
}
