"use client";

import { Check, MessageSquarePlus } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { CARD, EASE, Face, FOCUS, useSize } from "./lib";

const TEXT = [
  "We open the new studio on 14 March. Doors at six, short talk at seven, and the rest of the night is for walking around and asking questions.",
  "Every guest gets a printed map with the four rooms on it. The darkroom stays closed until eight so the first prints have time to dry.",
  "If it rains we move the courtyard dinner inside. Same menu, same time, longer table.",
];

interface Note {
  id: string;
  p: number;
  start: number;
  end: number;
  messages: { name: string; text: string }[];
  resolved?: boolean;
}

const find = (p: number, quote: string) => {
  const start = TEXT[p].indexOf(quote);
  return { p, start, end: start + quote.length };
};

const START: Note[] = [
  {
    id: "talk",
    ...find(0, "short talk at seven"),
    messages: [
      { name: "Theo", text: "Can we say who’s talking? People will ask." },
      { name: "Sofia", text: "It’s Ines. She said yes this morning." },
    ],
  },
  {
    id: "map",
    ...find(1, "printed map"),
    messages: [{ name: "Noah", text: "Printer needs the file by Friday." }],
  },
  {
    id: "rain",
    ...find(2, "longer table"),
    messages: [
      {
        name: "Lena",
        text: "Measured it. Forty seats fit if we lose the bar.",
      },
    ],
  },
];

const GAP = 10;
const SPRING = { type: "spring", duration: 0.45, bounce: 0 } as const;

/** Comments sit level with the words they are about. */
export default function CommentsMargin() {
  const root = useRef<HTMLDivElement>(null);
  const doc = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const { width } = useSize(root);
  const [notes, setNotes] = useState(START);
  const [active, setActive] = useState<string | null>("talk");
  const [tops, setTops] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState<Note | null>(null);
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [pick, setPick] = useState<{
    x: number;
    y: number;
    range: { p: number; start: number; end: number };
  } | null>(null);
  const [tall, setTall] = useState(0);
  const wide = width >= 640;

  const all = [...notes, ...(draft ? [draft] : [])].sort(
    (a, b) => a.p - b.p || a.start - b.start
  );
  const open = all.filter((n) => !n.resolved);

  // The active card lines up with its words; the others make room for it.
  const place = useCallback(() => {
    const el = doc.current;
    if (!el) {
      return;
    }
    const items = open.map((n) => {
      const mark = el.querySelector<HTMLElement>(`[data-note="${n.id}"]`);
      return {
        id: n.id,
        want:
          (mark?.getBoundingClientRect().top ?? 0) -
          el.getBoundingClientRect().top -
          10,
        h: cards.current.get(n.id)?.offsetHeight ?? 80,
      };
    });
    const pivot = Math.max(
      0,
      items.findIndex((i) => i.id === active)
    );
    const next: Record<string, number> = {};
    if (items.length) {
      next[items[pivot].id] = items[pivot].want;
      for (let i = pivot + 1; i < items.length; i += 1) {
        const prev = items[i - 1];
        next[items[i].id] = Math.max(
          items[i].want,
          next[prev.id] + prev.h + GAP
        );
      }
      for (let i = pivot - 1; i >= 0; i -= 1) {
        next[items[i].id] = Math.min(
          items[i].want,
          next[items[i + 1].id] - items[i].h - GAP
        );
      }
      const first = Math.min(...Object.values(next));
      if (first < 0) {
        // Never push a card off the top of the page.
        let floor = 0;
        for (const item of items) {
          next[item.id] = Math.max(next[item.id], floor);
          floor = next[item.id] + item.h + GAP;
        }
      }
    }
    setTall(Math.max(0, ...items.map((i) => (next[i.id] ?? 0) + i.h)));
    setTops((old) =>
      Object.keys(next).length === Object.keys(old).length &&
      Object.entries(next).every(([k, v]) => Math.abs((old[k] ?? -1) - v) < 0.5)
        ? old
        : next
    );
  }, [open, active]);
  useLayoutEffect(place);
  useEffect(() => {
    const ro = new ResizeObserver(place);
    for (const el of cards.current.values()) {
      ro.observe(el);
    }
    return () => ro.disconnect();
  }, [place]);

  useEffect(() => {
    if (draft) {
      field.current?.focus({ preventScroll: true });
    }
  }, [draft]);

  const onSelect = () => {
    const sel = window.getSelection();
    const box = root.current?.getBoundingClientRect();
    if (!(sel && box) || sel.isCollapsed || !sel.rangeCount) {
      setPick(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const near = (n: Node) =>
      (n instanceof Element ? n : n.parentElement)?.closest<HTMLElement>(
        "[data-p]"
      );
    const p = near(range.startContainer);
    if (!p || p !== near(range.endContainer)) {
      setPick(null);
      return;
    }
    const before = document.createRange();
    before.selectNodeContents(p);
    before.setEnd(range.startContainer, range.startOffset);
    const picked = range.toString();
    const start =
      before.toString().length + (picked.length - picked.trimStart().length);
    const end = start + picked.trim().length;
    const index = Number(p.dataset.p);
    const taken = open.some(
      (n) => n.p === index && start < n.end && end > n.start
    );
    if (taken || end <= start) {
      setPick(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    setPick({
      x: rect.left + rect.width / 2 - box.left,
      y: rect.top - box.top,
      range: { p: index, start, end },
    });
  };

  const begin = () => {
    if (pick) {
      setDraft({ id: "draft", ...pick.range, messages: [] });
      setActive("draft");
      setText("");
      setPick(null);
      window.getSelection()?.removeAllRanges();
    }
  };

  const post = () => {
    if (!(draft && text.trim())) {
      return;
    }
    const id = crypto.randomUUID();
    setNotes((n) => [
      ...n,
      { ...draft, id, messages: [{ name: "Yuna", text: text.trim() }] },
    ]);
    setDraft(null);
    setActive(id);
  };

  const answer = (id: string) => {
    if (reply.trim()) {
      setNotes((list) =>
        list.map((n) =>
          n.id === id
            ? {
                ...n,
                messages: [...n.messages, { name: "Yuna", text: reply.trim() }],
              }
            : n
        )
      );
      setReply("");
    }
  };

  const activate = (id: string) => {
    if (id !== active) {
      setActive(id);
      setReply("");
    }
  };

  const paragraph = (value: string, p: number) => {
    const out: ReactNode[] = [];
    let at = 0;
    for (const n of all.filter((a) => a.p === p)) {
      out.push(value.slice(at, n.start));
      out.push(
        <mark
          className={cn(
            "cursor-pointer rounded-[3px] box-decoration-clone text-inherit underline decoration-2 underline-offset-[5px] outline-none transition-[background-color,text-decoration-color] duration-200 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100",
            n.resolved && "cursor-text bg-transparent decoration-transparent",
            !n.resolved &&
              (active === n.id
                ? "bg-sky-200/70 decoration-sky-500 dark:bg-sky-400/25 dark:decoration-sky-400"
                : "bg-sky-100/60 decoration-sky-300 hover:bg-sky-100 dark:bg-sky-400/10 dark:decoration-sky-400/50 dark:hover:bg-sky-400/15")
          )}
          data-note={n.id}
          key={n.id}
          onClick={() => activate(n.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              activate(n.id);
            }
          }}
          role={n.resolved ? undefined : "button"}
          tabIndex={n.resolved ? undefined : 0}
        >
          {value.slice(n.start, n.end)}
        </mark>
      );
      at = n.end;
    }
    out.push(value.slice(at));
    return out;
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "relative w-full max-w-[820px]",
          wide && "grid grid-cols-[minmax(0,1fr)_272px] items-start gap-4"
        )}
        ref={root}
      >
        <div className={cn(CARD, "px-6 pt-7 pb-9 sm:px-9 sm:pt-9 sm:pb-12")}>
          <h3 className="font-semibold text-[22px] leading-tight tracking-tight">
            Opening night
          </h3>
          <div
            className="mt-4 space-y-4 text-pretty text-[15.5px] text-zinc-700 leading-[1.75] selection:bg-sky-200 dark:text-zinc-300 dark:selection:bg-sky-400/40"
            onKeyUp={onSelect}
            onPointerUp={() => setTimeout(onSelect)}
            ref={doc}
            role="document"
          >
            {TEXT.map((t, p) => (
              <p data-p={p} key={t}>
                {paragraph(t, p)}
              </p>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {pick && (
            <motion.div
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="absolute z-20 origin-bottom"
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              initial={{ opacity: 0, y: 4, scale: 0.96 }}
              key={`${pick.x}-${pick.y}`}
              style={{ left: pick.x, top: pick.y - 46, x: "-50%" }}
              transition={{ duration: 0.18, ease: EASE }}
            >
              <button
                className={cn(
                  "flex h-9 items-center gap-2 rounded-full bg-zinc-900 pr-4 pl-3 font-medium text-[13px] text-white shadow-lg transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white",
                  FOCUS
                )}
                onClick={begin}
                onPointerDown={(e) => e.preventDefault()}
                type="button"
              >
                <MessageSquarePlus aria-hidden className="size-4" />
                Comment
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className={cn("relative", !wide && "mt-3 flex flex-col gap-2.5")}
          style={wide ? { marginTop: 84, minHeight: tall } : undefined}
        >
          <AnimatePresence initial={false}>
            {open.map((n) => {
              const on = active === n.id;
              return (
                <motion.div
                  animate={
                    wide
                      ? {
                          y: tops[n.id] ?? 0,
                          x: on ? -8 : 0,
                          opacity: 1,
                          scale: 1,
                        }
                      : { opacity: 1, scale: 1 }
                  }
                  className={cn(wide && "absolute inset-x-0 top-0")}
                  exit={{
                    opacity: 0,
                    scale: 0.96,
                    transition: { duration: 0.18 },
                  }}
                  initial={
                    wide
                      ? { opacity: 0, x: 12, y: tops[n.id] ?? 0 }
                      : { opacity: 0 }
                  }
                  key={n.id}
                  layout={wide ? false : "position"}
                  transition={SPRING}
                >
                  {/* biome-ignore lint/a11y/noStaticElementInteractions: a shortcut; the highlighted words are the real button */}
                  {/* biome-ignore lint/a11y/useKeyWithClickEvents: same */}
                  <div
                    className={cn(
                      "rounded-2xl p-3 transition-[background-color,box-shadow] duration-200",
                      on
                        ? "bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_10px_28px_-12px_rgb(0_0_0/0.22)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
                        : "cursor-pointer bg-zinc-100/70 hover:bg-zinc-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
                    )}
                    onClick={() => activate(n.id)}
                    ref={(el) => {
                      if (el) {
                        cards.current.set(n.id, el);
                      } else {
                        cards.current.delete(n.id);
                      }
                    }}
                  >
                    {n.messages.map((m, i) =>
                      on || i === 0 ? (
                        <div
                          className={cn("flex gap-2.5", i > 0 && "mt-3")}
                          key={`${m.name}-${m.text}`}
                        >
                          <Face name={m.name} size={26} />
                          <div className="min-w-0 flex-1 text-[13.5px] leading-[1.45]">
                            <span className="flex items-center justify-between gap-2">
                              <span className="font-semibold leading-[26px]">
                                {m.name}
                              </span>
                              {i === 0 && on && (
                                <button
                                  aria-label="Resolve"
                                  className={cn(
                                    "relative flex size-7 items-center justify-center rounded-full text-zinc-500 transition-colors after:absolute after:-inset-1.5 hover:bg-emerald-100 hover:text-emerald-700 dark:text-zinc-400 dark:hover:bg-emerald-400/15 dark:hover:text-emerald-300",
                                    FOCUS
                                  )}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setNotes((list) =>
                                      list.map((x) =>
                                        x.id === n.id
                                          ? { ...x, resolved: true }
                                          : x
                                      )
                                    );
                                    const rest = open.filter(
                                      (o) => o.id !== n.id
                                    );
                                    setActive(rest[0]?.id ?? null);
                                  }}
                                  type="button"
                                >
                                  <Check aria-hidden className="size-4" />
                                </button>
                              )}
                            </span>
                            <p
                              className={cn(
                                "text-zinc-700 dark:text-zinc-300",
                                !on && "line-clamp-1"
                              )}
                            >
                              {m.text}
                            </p>
                          </div>
                        </div>
                      ) : null
                    )}
                    {!on && n.messages.length > 1 && (
                      <p className="mt-1 pl-9 text-[12.5px] text-zinc-500 dark:text-zinc-400">
                        {n.messages.length - 1}{" "}
                        {n.messages.length === 2 ? "reply" : "replies"}
                      </p>
                    )}
                    {on && n.id !== "draft" && (
                      <input
                        aria-label="Reply"
                        className="mt-3 h-9 w-full rounded-full bg-zinc-100 px-3.5 text-[16px] outline-none placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-900 sm:text-[13.5px] dark:bg-white/[0.07] dark:focus-visible:ring-zinc-100 dark:placeholder:text-zinc-400"
                        onChange={(e) => setReply(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                            answer(n.id);
                          }
                        }}
                        placeholder="Reply"
                        value={reply}
                      />
                    )}
                    {n.id === "draft" && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          post();
                        }}
                      >
                        <div className="flex gap-2.5">
                          <Face name="Yuna" size={26} />
                          <textarea
                            aria-label="Your comment"
                            className="field-sizing-content min-h-[26px] min-w-0 flex-1 resize-none bg-transparent pt-[3px] text-[16px] leading-[1.45] outline-none placeholder:text-zinc-500 sm:text-[13.5px] dark:placeholder:text-zinc-400"
                            onChange={(e) => setText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                setDraft(null);
                                setActive(
                                  notes.find((o) => !o.resolved)?.id ?? null
                                );
                              }
                              if (
                                e.key === "Enter" &&
                                !e.shiftKey &&
                                !e.nativeEvent.isComposing
                              ) {
                                e.preventDefault();
                                post();
                              }
                            }}
                            placeholder="Add a comment"
                            ref={field}
                            rows={1}
                            value={text}
                          />
                        </div>
                        <div className="mt-3 flex justify-end gap-1">
                          <button
                            className={cn(
                              "h-8 rounded-full px-3 font-medium text-[13px] text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/10",
                              FOCUS
                            )}
                            onClick={() => {
                              setDraft(null);
                              setActive(
                                notes.find((o) => !o.resolved)?.id ?? null
                              );
                            }}
                            type="button"
                          >
                            Cancel
                          </button>
                          <button
                            className={cn(
                              "h-8 rounded-full bg-zinc-900 px-3.5 font-medium text-[13px] text-white transition-colors hover:bg-zinc-700 disabled:bg-zinc-200 disabled:text-zinc-500 dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400",
                              FOCUS
                            )}
                            disabled={!text.trim()}
                            type="submit"
                          >
                            Comment
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {open.length === 0 && (
            <motion.p
              animate={{ opacity: 1 }}
              className="rounded-2xl p-3 text-[13.5px] text-zinc-500 dark:text-zinc-400"
              initial={{ opacity: 0 }}
              transition={{ delay: 0.15 }}
            >
              All sorted. Select any words to start a new comment.
            </motion.p>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
