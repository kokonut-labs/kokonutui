"use client";

/**
 * @author: @kokonutui
 * @description: AI Chat
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ChatPhoto {
  src: string;
  alt: string;
  /** A short name, drawn under the photo. */
  title?: string;
  /** One quiet line under the name. */
  note?: string;
}

/**
 * A piece of a reply. The AI SDK's text parts fit as they are; turn its tool
 * and data parts into photos, or into any component of yours.
 */
export type ChatPart =
  | { type: "text"; text: string }
  | { type: "photos"; photos: ChatPhoto[] }
  | {
      type: "component";
      id: string;
      /**
       * Anything: an order, a form, a chart. Call `answer` to reply for the
       * person: their words fly out of the component and into the chat.
       */
      render: (answer: (text: string) => void) => ReactNode;
    };

export interface ChatMessage {
  /** Stable across renders, e.g. the AI SDK message id. */
  id: string;
  role: "user" | "assistant";
  /**
   * The message's text. For AI SDK messages, join the text parts. Replies are
   * drawn from Markdown: paragraphs, headings, lists, quotes, code and links.
   */
  text: string;
  /** The reply in pieces, in order. Drawn instead of `text` when given. */
  parts?: ChatPart[];
}

/** The AI SDK's `useChat` status, so it can be passed straight in. */
export type ChatStatus = "ready" | "submitted" | "streaming" | "error";

export type Feedback = "up" | "down" | null;

export interface AIChatProps extends Omit<ComponentProps<"div">, "children"> {
  /** The conversation, oldest first. A demo chat runs when omitted. */
  messages?: ChatMessage[];
  /** Where the latest reply is. Defaults to "ready". */
  status?: ChatStatus;
  /** Called with the text when the person sends a message. */
  onSend?: (text: string) => void;
  /** Called when Stop is pressed while a reply streams. */
  onStop?: () => void;
  /** Called with a reply's id when Retry is pressed under it. */
  onRetry?: (id: string) => void;
  /** Called when a reply is rated, or the rating is taken back (null). */
  onFeedback?: (id: string, value: Feedback) => void;
  placeholder?: string;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const AT_BOTTOM = 8;
const PAD = 16;
const WORDS = /(\s+)/;

const DEMO_HISTORY: ChatMessage[] = [
  {
    id: "u1",
    role: "user",
    text: "I have one free Saturday in Lisbon. I want it slow, no big sights.",
  },
  {
    id: "a1",
    role: "assistant",
    text: "Then stay in **Alfama** and leave the map at the hotel. Start late, with coffee near the cathedral, and let the lanes take you uphill. It’s small enough to cross in twenty minutes, so nothing needs a plan.",
  },
];

const DEMO_DRAFT = "Show me, and where do I eat after?";

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=600&q=80&auto=format&fit=crop`;

const DEMO_REPLY: ChatPart[] = [
  {
    type: "text",
    text: "Three stops, all downhill from the last one:",
  },
  {
    type: "photos",
    photos: [
      {
        src: photo("1501927023255-9063be98970c"),
        alt: "Rooftops of Alfama above the river",
        title: "The rooftops",
      },
      {
        src: photo("1585208798174-6cedd86e019a"),
        alt: "A yellow tram climbing a narrow street",
        title: "Tram 28",
      },
      {
        src: photo("1548707309-dcebeab9ea9b"),
        alt: "A stone arch over a square in Lisbon",
        title: "The arch",
      },
    ],
  },
  {
    type: "text",
    text: "For dinner, **Tasca do Beco**. It has *eight tables* and still room for two:",
  },
  {
    type: "component",
    id: "table",
    render: (answer) => <TablePicker onPick={answer} />,
  },
];

const DEMO_BOOKED: ChatPart[] = [
  {
    type: "text",
    text: "Done, a table for two under your name. Leave the arch about fifteen minutes before, it’s a slow walk up.\n\n- They hold it for **15 minutes**\n- Cash only, and the cod is worth it",
  },
];

const DEMO_OTHER: ChatPart[] = [
  {
    type: "text",
    text: "If the weather turns, swap the rooftops for the tile museum. It’s ten minutes by bus and almost empty after three.",
  },
];

/** A message's turns: each starts with a person's message. */
function toTurns(messages: ChatMessage[]) {
  const turns: ChatMessage[][] = [];
  for (const message of messages) {
    const last = turns.at(-1);
    if (message.role === "user" || !last) {
      turns.push([message]);
    } else {
      last.push(message);
    }
  }
  return turns;
}

/** How much a part adds to the stream: a word each, or one beat whole. */
const sizeOf = (part: ChatPart) =>
  part.type === "text" ? part.text.split(WORDS).length : 1;

/** The first `shown` beats of a reply. */
function cutParts(parts: ChatPart[], shown: number) {
  const out: ChatPart[] = [];
  let left = shown;
  for (const part of parts) {
    if (left <= 0) {
      break;
    }
    out.push(
      part.type === "text"
        ? { type: "text", text: part.text.split(WORDS).slice(0, left).join("") }
        : part
    );
    left -= sizeOf(part);
  }
  return out;
}

const textOf = (message: ChatMessage) =>
  message.parts
    ?.flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n\n") ?? message.text;

/**
 * The demo's own chat: replies stream word by word, Stop and Retry work, and
 * picking a table gets its own reply.
 */
function useDemoChat(active: boolean) {
  const [messages, setMessages] = useState(DEMO_HISTORY);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sent = useRef(0);
  /** Each reply in full, so Retry after Stop has all of it. */
  const replies = useRef(new Map<string, ChatPart[]>());

  const clear = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const stream = useCallback((id: string, full: ChatPart[]) => {
    replies.current.set(id, full);
    const total = full.reduce((sum, part) => sum + sizeOf(part), 0);
    let shown = 0;
    setStatus("submitted");
    const tick = () => {
      const before = cutParts(full, shown).length;
      shown = Math.min(total, shown + 2 + Math.floor(Math.random() * 4));
      const parts = cutParts(full, shown);
      setStatus(shown >= total ? "ready" : "streaming");
      setMessages((list) => {
        const rest = list.filter((m) => m.id !== id);
        return [...rest, { id, role: "assistant", text: "", parts }];
      });
      if (shown < total) {
        // A photo or a component gets a moment before the words go on.
        const rest = parts.length > before && before > 0 ? 420 : 45;
        timer.current = setTimeout(tick, rest + Math.random() * 50);
      }
    };
    timer.current = setTimeout(tick, 700);
  }, []);

  const send = (text: string, picked = false) => {
    if (!active) {
      return;
    }
    clear();
    const n = sent.current++;
    const other = n === 0 ? DEMO_REPLY : DEMO_OTHER;
    setMessages((list) => [...list, { id: `u-${n}`, role: "user", text }]);
    stream(`a-${n}`, picked ? DEMO_BOOKED : other);
  };

  const stop = () => {
    clear();
    setStatus("ready");
  };

  const retry = (id: string) => {
    const old = messages.find((m) => m.id === id);
    if (!old) {
      return;
    }
    clear();
    // A new id, as a regenerated message gets one, so it streams in afresh.
    setMessages((list) => list.filter((m) => m.id !== id));
    stream(
      `${id}~`,
      replies.current.get(id) ?? [{ type: "text", text: old.text }]
    );
  };

  return { messages, status, send, stop, retry };
}

/**
 * Whether the bottom of the thread is in view, kept up to date as the
 * person scrolls and as the reply grows under them.
 */
function useAtBottom(
  viewport: RefObject<HTMLDivElement | null>,
  content: RefObject<HTMLDivElement | null>
) {
  const [atBottom, setAtBottom] = useState(true);
  const check = useCallback(() => {
    const el = viewport.current;
    if (el) {
      setAtBottom(
        el.scrollHeight - el.scrollTop - el.clientHeight <= AT_BOTTOM
      );
    }
  }, [viewport]);

  useEffect(() => {
    const el = content.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [content, check]);

  return { atBottom, check };
}

/** The viewport's inner height, so the newest turn can fill it. */
function useViewportHeight(viewport: RefObject<HTMLDivElement | null>) {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const el = viewport.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setHeight(el.clientHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, [viewport]);
  return height;
}

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const smooth = (): ScrollBehavior => (still() ? "auto" : "smooth");

export default function AIChat({
  messages: messagesProp,
  status: statusProp,
  onSend,
  onStop,
  onRetry,
  onFeedback,
  placeholder = "Ask anything",
  className,
  ...props
}: AIChatProps) {
  const isDemo = messagesProp === undefined;
  const demo = useDemoChat(isDemo);
  const messages = messagesProp ?? demo.messages;
  const status = isDemo ? demo.status : (statusProp ?? "ready");
  const responding = status === "submitted" || status === "streaming";

  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const lastTurn = useRef<HTMLDivElement>(null);
  const { atBottom, check } = useAtBottom(viewport, content);
  const viewportHeight = useViewportHeight(viewport);

  // The turn the person started here. It is given the viewport's height and
  // scrolled to the top, so the reply streams into space that is already
  // there and nothing under the person's eyes moves.
  const turns = toTurns(messages);
  const lastUser = turns.at(-1)?.[0];
  const [pinned, setPinned] = useState<string | null>(null);
  const seen = useRef(lastUser?.id);

  useLayoutEffect(() => {
    const el = viewport.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, []);

  useLayoutEffect(() => {
    if (!lastUser || lastUser.id === seen.current) {
      return;
    }
    seen.current = lastUser.id;
    if (lastUser.role === "user") {
      setPinned(lastUser.id);
    }
  }, [lastUser]);

  useLayoutEffect(() => {
    const el = viewport.current;
    const turn = lastTurn.current;
    if (!(pinned && el && turn)) {
      return;
    }
    el.scrollTo({ top: turn.offsetTop - PAD, behavior: smooth() });
  }, [pinned]);

  const toBottom = () => {
    const el = viewport.current;
    el?.scrollTo({ top: el.scrollHeight, behavior: smooth() });
  };

  /** Where an answer given inside a reply was pressed, for its flight. */
  const pressed = useRef<DOMRect | null>(null);
  const send = (text: string, from?: DOMRect) => {
    pressed.current = from ?? null;
    if (isDemo) {
      demo.send(text, from !== undefined);
    } else {
      onSend?.(text);
    }
  };
  const stop = () => (isDemo ? demo.stop() : onStop?.());
  const retry = isDemo ? demo.retry : onRetry;

  const [viewing, setViewing] = useState<Viewing | null>(null);

  const lastReply = messages.at(-1);
  const streamingId =
    status === "streaming" && lastReply?.role === "assistant"
      ? lastReply.id
      : null;
  const waiting = status === "submitted" && lastReply?.role === "user";

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={status}
        {...props}
        className={cn(
          "relative flex h-[640px] w-full max-w-xl flex-col overflow-hidden",
          className
        )}
      >
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)] [scrollbar-width:thin]"
            onScroll={check}
            ref={viewport}
          >
            <div className="flex flex-col gap-6 px-4 pt-4 pb-6" ref={content}>
              {turns.map((turn, i) => {
                const isLast = i === turns.length - 1;
                const fill =
                  isLast && pinned === turn[0].id && viewportHeight > 0;
                return (
                  <div
                    className="flex flex-col gap-4"
                    key={turn[0].id}
                    ref={isLast ? lastTurn : undefined}
                    style={
                      fill
                        ? { minHeight: viewportHeight - PAD - 24 }
                        : undefined
                    }
                  >
                    {turn.map((message) =>
                      message.role === "user" ? (
                        <UserBubble
                          fresh={pinned === message.id}
                          from={pressed}
                          key={message.id}
                          text={message.text}
                        />
                      ) : (
                        <Reply
                          isLatest={message.id === lastReply?.id}
                          key={message.id}
                          message={message}
                          onAnswer={send}
                          onFeedback={onFeedback}
                          onRetry={
                            responding || message.id !== lastReply?.id
                              ? undefined
                              : retry
                          }
                          onView={setViewing}
                          streaming={message.id === streamingId}
                        />
                      )
                    )}
                    {isLast && waiting ? <Thinking /> : null}
                    {isLast && status === "error" ? (
                      <p className="flex items-center gap-2 text-[13px] text-rose-600 dark:text-rose-400">
                        Something went wrong.
                        {lastReply && retry ? (
                          <button
                            className="rounded-full px-2 py-0.5 font-medium underline-offset-2 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-rose-500/40"
                            onClick={() => retry(lastReply.id)}
                            type="button"
                          >
                            Retry
                          </button>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <JumpPill
            onClick={toBottom}
            show={!atBottom}
            streaming={streamingId !== null}
          />
        </div>

        <Composer
          initial={isDemo ? DEMO_DRAFT : ""}
          onSend={send}
          onStop={stop}
          placeholder={placeholder}
          responding={responding}
        />
        <p aria-live="polite" className="sr-only">
          {status === "streaming" ? "Replying" : ""}
        </p>
        <Viewer onClose={() => setViewing(null)} viewing={viewing} />
      </div>
    </MotionConfig>
  );
}

/**
 * What the person said. An answer picked inside a reply starts where it was
 * pressed and flies into its place.
 */
function UserBubble({
  text,
  fresh,
  from,
}: {
  text: string;
  fresh: boolean;
  from: RefObject<DOMRect | null>;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const start = from.current;
    if (!(el && start) || still()) {
      return;
    }
    const end = el.getBoundingClientRect();
    const run = el.animate(
      [
        {
          transform: `translate(${start.left + start.width / 2 - (end.left + end.width / 2)}px, ${start.top + start.height / 2 - (end.top + end.height / 2)}px)`,
        },
        { transform: "translate(0px, 0px)" },
      ],
      { duration: 480, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }
    );
    // Only this message leaves from there.
    run.onfinish = () => {
      from.current = null;
    };
    return () => run.cancel();
  }, [from]);

  return (
    <motion.p
      animate={{ opacity: 1 }}
      className="relative z-10 max-w-[85%] self-end whitespace-pre-wrap text-pretty break-words rounded-[20px] rounded-br-md bg-zinc-100 px-4 py-2.5 text-[15px] text-zinc-900 leading-6 [unicode-bidi:plaintext] dark:bg-zinc-800 dark:text-zinc-100"
      initial={fresh ? { opacity: 0 } : false}
      ref={ref}
      transition={{ duration: 0.18, ease: EASE_OUT }}
    >
      {text}
    </motion.p>
  );
}

/** A line of the reply and where it starts, so its words keep their keys. */
interface Line {
  text: string;
  at: number;
}

type Block =
  | { kind: "text"; at: number; lines: Line[] }
  | { kind: "quote"; at: number; blocks: Block[] }
  | { kind: "heading"; at: number; line: Line }
  /** `open` until its closing fence arrives. */
  | { kind: "code"; at: number; code: string; open: boolean }
  | { kind: "rule"; at: number }
  | {
      kind: "list";
      at: number;
      ordered: boolean;
      start: number;
      items: { at: number; blocks: Block[] }[];
    };

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const HEADING = /^ {0,3}#{1,6}\s+/;
const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}> ?/;
const ITEM = /^( {0,3}(?:[-*+]|(\d{1,9})[.)])\s+)\S/;
const INDENT = /^\s*/;

const cut = (line: Line, chars: number): Line => ({
  text: line.text.slice(chars),
  at: line.at + chars,
});

const indentOf = (line: Line) => INDENT.exec(line.text)?.[0].length ?? 0;

const startsBlock = ({ text }: Line) =>
  FENCE.test(text) ||
  HEADING.test(text) ||
  RULE.test(text) ||
  QUOTE.test(text) ||
  ITEM.test(text);

/** A fenced block, up to its closing fence or as far as it has streamed. */
function readCode(lines: Line[], from: number, fence: string) {
  const inset = indentOf(lines[from]);
  let end = from + 1;
  while (end < lines.length && !lines[end].text.trim().startsWith(fence)) {
    end++;
  }
  const code = lines
    .slice(from + 1, end)
    .map((line) => line.text.slice(Math.min(inset, indentOf(line))))
    .join("\n");
  const block: Block = {
    kind: "code",
    at: lines[from].at,
    code,
    open: end >= lines.length,
  };
  return { block, next: end + 1 };
}

/** Whether line `i` belongs to the list item above it. */
function inItem(lines: Line[], i: number) {
  const line = lines[i];
  if (!line.text.trim()) {
    // A blank line stays in the item only when indented text follows it.
    const after = lines[i + 1];
    return Boolean(after?.text.trim()) && indentOf(after) >= 2;
  }
  return (
    indentOf(line) >= 2 || !(startsBlock(line) || !lines[i - 1].text.trim())
  );
}

const skipBlank = (lines: Line[], from: number) => {
  let i = from;
  while (i < lines.length && !lines[i].text.trim()) {
    i++;
  }
  return i;
};

/** A list with everything indented under its items, other lists included. */
function readList(lines: Line[], from: number) {
  const number = ITEM.exec(lines[from].text)?.[2];
  const items: { at: number; blocks: Block[] }[] = [];
  let next = from;
  // Items may sit a blank line apart.
  for (let i = from; i < lines.length; i = skipBlank(lines, next)) {
    const marker = RULE.test(lines[i].text) ? null : ITEM.exec(lines[i].text);
    if (!marker || (marker[2] === undefined) !== (number === undefined)) {
      break;
    }
    const inset = marker[1].length;
    const own = [cut(lines[i], inset)];
    next = i + 1;
    while (next < lines.length && inItem(lines, next)) {
      own.push(cut(lines[next], Math.min(inset, indentOf(lines[next]))));
      next++;
    }
    items.push({ at: lines[i].at, blocks: toBlocks(own) });
  }
  const block: Block = {
    kind: "list",
    at: lines[from].at,
    ordered: number !== undefined,
    start: Number(number ?? 1),
    items,
  };
  return { block, next };
}

function readQuote(lines: Line[], from: number) {
  const own: Line[] = [];
  let next = from;
  while (next < lines.length && QUOTE.test(lines[next].text)) {
    const mark = QUOTE.exec(lines[next].text)?.[0].length ?? 0;
    own.push(cut(lines[next], mark));
    next++;
  }
  const block: Block = {
    kind: "quote",
    at: lines[from].at,
    blocks: toBlocks(own),
  };
  return { block, next };
}

function readText(lines: Line[], from: number) {
  let next = from + 1;
  while (
    next < lines.length &&
    lines[next].text.trim() &&
    !startsBlock(lines[next])
  ) {
    next++;
  }
  const block: Block = {
    kind: "text",
    at: lines[from].at,
    lines: lines.slice(from, next),
  };
  return { block, next };
}

function readBlock(
  lines: Line[],
  from: number
): { block: Block; next: number } {
  const line = lines[from];
  const { text, at } = line;
  const fence = FENCE.exec(text)?.[1];
  if (fence) {
    return readCode(lines, from, fence);
  }
  const heading = HEADING.exec(text)?.[0];
  if (heading) {
    const block: Block = {
      kind: "heading",
      at,
      line: cut(line, heading.length),
    };
    return { block, next: from + 1 };
  }
  if (RULE.test(text)) {
    return { block: { kind: "rule", at }, next: from + 1 };
  }
  if (ITEM.test(text)) {
    return readList(lines, from);
  }
  return QUOTE.test(text) ? readQuote(lines, from) : readText(lines, from);
}

/** The Markdown chat models write, as blocks. Anything else stays text. */
function toBlocks(lines: Line[]): Block[] {
  const blocks: Block[] = [];
  let i = skipBlank(lines, 0);
  while (i < lines.length) {
    const { block, next } = readBlock(lines, i);
    blocks.push(block);
    i = skipBlank(lines, next);
  }
  return blocks;
}

function toLines(text: string): Line[] {
  let at = 0;
  return text.split("\n").map((line) => {
    const start = at;
    at += line.length + 1;
    return { text: line, at: start };
  });
}

/** Code, bold, italic and links, in that order. */
const INLINE =
  /(`+)([^`]+?)\1(?!`)|\*\*(?=\S)(.+?)\*\*|(?<![*\w])\*(?=[^\s*])([^*]+?)\*(?![*\w])|(?<!\w)_(?=[^\s_])([^_]+?)_(?!\w)|\[([^\]]+)\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)/g;
const SAFE_LINK = /^(?:https?:\/\/|mailto:|\/(?!\/)|#)/i;

// A reply is read while it is being written, so its last line often stops
// halfway through a mark. These find what it has left open.
const LOOSE_MARK = /(?:\*{1,2}|`|\[)$/;
const OPEN_MARK = /(\*\*|`|(?<![*\w])\*)(?=[^\s*`])[^*`]+$/;
const OPEN_LINK = /\[[^\]]+(\]\(\S*)?$/;
const HALF_MARKER = /^\s*(?:[-*+]|\d{1,9}[.)]?|#{1,6}|`{1,2}|>)\s*$/;

/** Blanks out the finished marks, keeping every other character in place. */
const unmarked = (text: string) =>
  text.replace(INLINE, (match) => " ".repeat(match.length));

/** Closes what a half-written line has opened, so marks never show as text. */
function settleMarks(line: string) {
  const text = LOOSE_MARK.test(unmarked(line))
    ? line.replace(LOOSE_MARK, "")
    : line;
  const rest = unmarked(text);
  const link = OPEN_LINK.exec(rest);
  if (link) {
    const address = link[1];
    if (!address) {
      return `${text}]()`;
    }
    // Addresses can hold brackets of their own.
    const open = address.split("(").length - address.split(")").length;
    return text + ")".repeat(Math.max(0, open));
  }
  return text + (OPEN_MARK.exec(rest)?.[1] ?? "");
}

/** How the reply is being written, shared by all of its parts. */
interface Ink {
  streaming: boolean;
  /** Text before this was there from the start, so it doesn't fade in. */
  settled: number;
  /** Where the last line ends: the cursor sits there while streaming. */
  end: number;
}

function Words({ text, at, ink }: { text: string; at: number; ink: Ink }) {
  let offset = at;
  return text.split(WORDS).map((word) => {
    const start = offset;
    offset += word.length;
    // Text that opens with a space splits into an empty first word.
    if (start < ink.settled || !word) {
      return word;
    }
    return (
      <motion.span
        animate={{ opacity: 1, filter: "blur(0px)" }}
        initial={{ opacity: 0, filter: "blur(3px)" }}
        key={start}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        {word}
      </motion.span>
    );
  });
}

function ReplyLink({ href, children }: { href: string; children: ReactNode }) {
  const safe = SAFE_LINK.test(href);
  const away = safe && !(href.startsWith("/") || href.startsWith("#"));
  return (
    <a
      className="rounded-sm underline decoration-zinc-300 underline-offset-[3px] outline-hidden transition-colors duration-150 hover:decoration-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-900/60 dark:decoration-zinc-600 dark:focus-visible:ring-white/60 dark:hover:decoration-zinc-400"
      href={safe ? href : undefined}
      rel={away ? "noopener noreferrer" : undefined}
      target={away ? "_blank" : undefined}
    >
      {children}
    </a>
  );
}

/** Text with its code, bold, italic and links drawn. */
function Inline({ text, at, ink }: { text: string; at: number; ink: Ink }) {
  const out: ReactNode[] = [];
  let last = 0;
  const plain = (to: number) => {
    if (to > last) {
      const start = at + last;
      out.push(
        <Words at={start} ink={ink} key={start} text={text.slice(last, to)} />
      );
    }
  };
  for (const match of text.matchAll(INLINE)) {
    const [whole, ticks, code, bold, starred, lined, label, href] = match;
    const key = at + match.index;
    plain(match.index);
    last = match.index + whole.length;
    if (code) {
      out.push(
        <code
          className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[13px] dark:bg-zinc-800"
          key={key}
        >
          <Words at={key + ticks.length} ink={ink} text={code} />
        </code>
      );
    } else if (bold) {
      out.push(
        <strong
          className="font-semibold text-zinc-900 dark:text-zinc-50"
          key={key}
        >
          <Inline at={key + 2} ink={ink} text={bold} />
        </strong>
      );
    } else if (label) {
      out.push(
        <ReplyLink href={href ?? ""} key={key}>
          <Inline at={key + 1} ink={ink} text={label} />
        </ReplyLink>
      );
    } else {
      out.push(
        <em key={key}>
          <Inline at={key + 1} ink={ink} text={starred ?? lined ?? ""} />
        </em>
      );
    }
  }
  plain(text.length);
  return out;
}

/** The dot at the end of what has been written so far. */
function Cursor() {
  return (
    <motion.span
      animate={{ opacity: [1, 0.45, 1] }}
      aria-hidden="true"
      className="ml-1 inline-block size-2 translate-y-[-1px] rounded-full bg-zinc-900 align-middle dark:bg-zinc-100"
      transition={{
        duration: 1,
        ease: "easeInOut",
        repeat: Number.POSITIVE_INFINITY,
      }}
    />
  );
}

function ReplyLine({ line, ink }: { line: Line; ink: Ink }) {
  const writing = ink.streaming && line.at + line.text.length >= ink.end;
  return (
    <>
      <Inline
        at={line.at}
        ink={ink}
        text={writing ? settleMarks(line.text) : line.text}
      />
      {writing ? <Cursor /> : null}
    </>
  );
}

function ReplyBlock({ block, ink }: { block: Block; ink: Ink }) {
  if (block.kind === "text") {
    return (
      <p className="whitespace-pre-line [unicode-bidi:plaintext]">
        {block.lines.map((line, i) => (
          <Fragment key={line.at}>
            {i > 0 ? "\n" : null}
            <ReplyLine ink={ink} line={line} />
          </Fragment>
        ))}
      </p>
    );
  }
  if (block.kind === "heading") {
    return (
      <h3 className="mt-2 font-semibold text-zinc-900 [unicode-bidi:plaintext] first:mt-0 dark:text-zinc-50">
        <ReplyLine ink={ink} line={block.line} />
      </h3>
    );
  }
  if (block.kind === "code") {
    return (
      <pre className="overflow-x-auto rounded-2xl bg-zinc-100 px-4 py-3 font-mono text-[13px] leading-6 [scrollbar-width:thin] dark:bg-zinc-800/70">
        <code>{block.code}</code>
        {ink.streaming && block.open ? <Cursor /> : null}
      </pre>
    );
  }
  if (block.kind === "quote") {
    return (
      <blockquote className="flex flex-col gap-3 border-zinc-200 border-l-2 pl-4 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
        <ReplyBlocks blocks={block.blocks} ink={ink} />
      </blockquote>
    );
  }
  if (block.kind === "rule") {
    return <hr className="my-1 border-zinc-200 dark:border-zinc-800" />;
  }
  const items = block.items.map((item) => (
    <li className="pl-1" key={item.at}>
      <div className="flex flex-col gap-1.5">
        <ReplyBlocks blocks={item.blocks} ink={ink} />
      </div>
    </li>
  ));
  const list =
    "flex list-outside flex-col gap-1.5 pl-6 marker:text-zinc-500 dark:marker:text-zinc-400";
  return block.ordered ? (
    <ol className={cn(list, "list-decimal")} start={block.start}>
      {items}
    </ol>
  ) : (
    <ul className={cn(list, "list-disc")}>{items}</ul>
  );
}

function ReplyBlocks({ blocks, ink }: { blocks: Block[]; ink: Ink }) {
  return blocks.map((block) => (
    <ReplyBlock block={block} ink={ink} key={`${block.kind}-${block.at}`} />
  ));
}

/**
 * A reply drawn from its Markdown. Words that arrive while streaming fade
 * in; the text that was already there never re-renders its animation.
 */
function ReplyText({ text, streaming }: { text: string; streaming: boolean }) {
  const [settled] = useState(() => (streaming ? 0 : text.length));
  const lines = toLines(text);
  // A list number or a heading mark on its own waits for its first word.
  if (streaming && HALF_MARKER.test(lines.at(-1)?.text ?? "")) {
    lines.pop();
  }
  const last = lines.filter((line) => line.text.trim()).at(-1);
  const ink = {
    streaming,
    settled,
    end: last ? last.at + last.text.length : 0,
  };
  return <ReplyBlocks blocks={toBlocks(lines)} ink={ink} />;
}

/** A reply's pieces, in order. Only the last text piece is being written. */
function Parts({
  parts,
  streaming,
  onAnswer,
  onView,
}: {
  parts: ChatPart[];
  streaming: boolean;
  onAnswer: (text: string, from?: DOMRect) => void;
  onView: (viewing: Viewing) => void;
}) {
  return parts.map((part, i) => {
    const key = `${part.type}-${i}`;
    if (part.type === "text") {
      return (
        <ReplyText
          key={key}
          streaming={streaming && i === parts.length - 1}
          text={part.text}
        />
      );
    }
    if (part.type === "photos") {
      return <Photos key={key} onView={onView} photos={part.photos} />;
    }
    return <Slot key={part.id} onAnswer={onAnswer} render={part.render} />;
  });
}

/** Your component, inside the reply. */
function Slot({
  render,
  onAnswer,
}: {
  render: (answer: (text: string) => void) => ReactNode;
  onAnswer: (text: string, from?: DOMRect) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const answer = (text: string) => {
    // The control just pressed has focus, so the answer leaves from there.
    const pressed = document.activeElement;
    const inside = pressed && ref.current?.contains(pressed);
    onAnswer(text, (inside ? pressed : ref.current)?.getBoundingClientRect());
  };
  return (
    <motion.div
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      className="my-1"
      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
      ref={ref}
      transition={{ duration: 0.4, ease: EASE_OUT }}
    >
      {render(answer)}
    </motion.div>
  );
}

interface Viewing {
  photo: ChatPhoto;
  /** The photo in the reply: the big one opens out of it and back into it. */
  from: HTMLElement;
}

/** Photos in a row that scrolls sideways when they don't fit. */
function Photos({
  photos,
  onView,
}: {
  photos: ChatPhoto[];
  onView: (viewing: Viewing) => void;
}) {
  return (
    <ul className="-mx-4 my-1 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {photos.map((item, i) => (
        <motion.li
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          className="w-[42%] min-w-[132px] max-w-[190px] flex-1 snap-start"
          initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
          key={item.src}
          transition={{ duration: 0.45, delay: i * 0.09, ease: EASE_OUT }}
        >
          <button
            aria-label={`Open the photo: ${item.alt}`}
            className="block aspect-square w-full cursor-zoom-in overflow-hidden rounded-[20px] bg-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-inset dark:bg-zinc-800 dark:focus-visible:ring-white/70"
            onClick={(event) =>
              onView({ photo: item, from: event.currentTarget })
            }
            type="button"
          >
            {/* biome-ignore lint/performance/noImgElement: works in any React project */}
            <img
              alt={item.alt}
              className="size-full object-cover"
              height={750}
              src={item.src}
              width={600}
            />
          </button>
          {item.title ? (
            <p className="mt-2 truncate font-medium text-[14px] text-zinc-900 leading-5 dark:text-zinc-100">
              {item.title}
            </p>
          ) : null}
          {item.note ? (
            <p className="truncate text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400">
              {item.note}
            </p>
          ) : null}
        </motion.li>
      ))}
    </ul>
  );
}

/** One photo over the chat. It grows out of the reply and goes back to it. */
function Viewer({
  viewing,
  onClose,
}: {
  viewing: Viewing | null;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const picture = useRef<HTMLDivElement>(null);

  /** The big photo's place, cut and shrunk to cover the small one's. */
  const small = useCallback(() => {
    const big = picture.current?.getBoundingClientRect();
    const box = viewing?.from.getBoundingClientRect();
    if (!(big && box)) {
      return {};
    }
    const scale = Math.max(box.width / big.width, box.height / big.height);
    const x = box.left + box.width / 2 - (big.left + big.width / 2);
    const y = box.top + box.height / 2 - (big.top + big.height / 2);
    const cutX = (big.width - box.width / scale) / 2;
    const cutY = (big.height - box.height / scale) / 2;
    return {
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      clipPath: `inset(${cutY}px ${cutX}px round ${20 / scale}px)`,
    };
  }, [viewing]);

  useLayoutEffect(() => {
    const el = dialog.current;
    const { from } = viewing ?? {};
    if (!(el && from)) {
      return;
    }
    el.showModal();
    from.style.visibility = "hidden";
    if (!still()) {
      picture.current?.animate(
        [small(), { transform: "none", clipPath: "inset(0px 0px round 28px)" }],
        { duration: 420, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }
      );
    }
    return () => {
      from.style.visibility = "";
      // It was hidden when the dialog closed, so focus couldn't go back.
      from.focus({ preventScroll: true });
    };
  }, [viewing, small]);

  const close = () => {
    const el = dialog.current;
    const back = picture.current;
    if (!(el && back) || still()) {
      el?.close();
      return;
    }
    el.dataset.closing = "";
    back
      .animate(
        [{ transform: "none", clipPath: "inset(0px 0px round 28px)" }, small()],
        {
          duration: 300,
          easing: "cubic-bezier(0.32, 0.72, 0, 1)",
          fill: "forwards",
        }
      )
      .finished.then(
        () => el.close(),
        () => el.close()
      );
  };

  if (!viewing) {
    return null;
  }
  const { photo: shown } = viewing;
  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions lint/a11y/useKeyWithClickEvents: a press beside the photo closes it; Escape and the button do too
    <dialog
      aria-label={shown.title ?? shown.alt}
      className="group/viewer fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none items-center justify-center bg-transparent p-5 outline-none backdrop:bg-white/85 backdrop:transition-opacity backdrop:duration-300 data-closing:backdrop:opacity-0 dark:backdrop:bg-zinc-950/85"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={close}
      onClose={onClose}
      ref={dialog}
    >
      <div
        className="relative aspect-[4/5] max-h-full w-full max-w-[440px] overflow-hidden rounded-[28px] bg-zinc-100 dark:bg-zinc-800"
        ref={picture}
      >
        {/* biome-ignore lint/performance/noImgElement: works in any React project */}
        <img
          alt={shown.alt}
          className="size-full object-cover"
          height={750}
          src={shown.src}
          width={600}
        />
      </div>
      <button
        aria-label="Close the photo"
        className="fixed top-4 right-4 flex size-11 items-center justify-center rounded-full text-zinc-600 outline-none transition-colors duration-150 hover:bg-zinc-900/[0.06] hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:text-zinc-300 dark:focus-visible:ring-white/70 dark:hover:bg-white/10 dark:hover:text-white"
        onClick={close}
        type="button"
      >
        <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>
    </dialog>
  );
}

const DEMO_TIMES = [
  { time: "18:30", left: "2 left" },
  { time: "19:30", left: "1 left" },
  { time: "20:15", left: "3 left" },
  { time: "21:00", left: "Full" },
];

/** The demo's own component inside a reply: press a time to answer. */
function TablePicker({ onPick }: { onPick: (text: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="rounded-[24px] bg-white p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]">
      <p className="flex items-baseline justify-between gap-3 leading-5">
        <span className="truncate font-medium text-[15px] text-zinc-900 dark:text-zinc-100">
          Tasca do Beco
        </span>
        <span className="shrink-0 text-[13px] text-zinc-500 dark:text-zinc-400">
          Saturday, two people
        </span>
      </p>
      <div className="mt-3.5 grid grid-cols-4 gap-1.5">
        {DEMO_TIMES.map(({ time, left }) => {
          const on = picked === time;
          const full = left === "Full";
          return (
            <button
              aria-pressed={on}
              className={cn(
                "flex h-14 flex-col items-center justify-center rounded-2xl tabular-nums outline-none transition-colors duration-150",
                "focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900",
                on
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "bg-zinc-100 text-zinc-900 dark:bg-white/[0.07] dark:text-zinc-100",
                !(picked || full) &&
                  "hover:bg-zinc-200 active:bg-zinc-300 dark:active:bg-white/[0.18] dark:hover:bg-white/[0.12]",
                (full || (picked && !on)) && "opacity-45"
              )}
              disabled={full || (picked !== null && !on)}
              key={time}
              onClick={(event) => {
                if (picked) {
                  return;
                }
                // Safari doesn't focus a pressed button by itself.
                event.currentTarget.focus();
                setPicked(time);
                onPick(`Book ${time}, please.`);
              }}
              type="button"
            >
              <span className="font-medium text-[14px] leading-5">{time}</span>
              <span className="text-[12px] leading-4 opacity-70">
                {on ? "Yours" : left}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Reply({
  message,
  streaming,
  isLatest,
  onAnswer,
  onView,
  onRetry,
  onFeedback,
}: {
  message: ChatMessage;
  streaming: boolean;
  isLatest: boolean;
  onAnswer: (text: string, from?: DOMRect) => void;
  onView: (viewing: Viewing) => void;
  onRetry?: (id: string) => void;
  onFeedback?: (id: string, value: Feedback) => void;
}) {
  return (
    <div className="group/reply flex flex-col gap-1.5">
      <div className="flex flex-col gap-3 text-pretty break-words text-[15px] text-zinc-800 leading-7 dark:text-zinc-200">
        {message.parts ? (
          <Parts
            onAnswer={onAnswer}
            onView={onView}
            parts={message.parts}
            streaming={streaming}
          />
        ) : (
          <ReplyText streaming={streaming} text={message.text} />
        )}
      </div>
      <AnimatePresence initial={false}>
        {streaming ? null : (
          <motion.div
            animate={{ opacity: 1 }}
            initial={{ opacity: 0 }}
            transition={{ duration: 0.2, delay: 0.1 }}
          >
            <Actions
              alwaysShown={isLatest}
              id={message.id}
              onFeedback={onFeedback}
              onRetry={onRetry}
              text={textOf(message)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const iconButton = cn(
  "group/tip relative flex size-7 items-center justify-center rounded-full text-zinc-500 outline-hidden",
  "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
  "hover:bg-zinc-100 hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-900/60 dark:focus-visible:ring-white/60",
  "disabled:pointer-events-none disabled:opacity-40",
  "dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
);

/** A small label that shows after a beat when the pointer rests on a button. */
function Tip({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 translate-y-0.5 whitespace-nowrap rounded-md bg-zinc-900 px-1.5 py-0.5 text-[11px] text-white opacity-0 shadow-[0_4px_12px_rgb(0_0_0/0.15)] transition-[opacity,translate] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] dark:bg-zinc-100 dark:text-zinc-900 [@media(hover:hover)]:group-hover/tip:translate-y-0 [@media(hover:hover)]:group-hover/tip:opacity-100 [@media(hover:hover)]:group-hover/tip:delay-300"
    >
      {children}
    </span>
  );
}

const face =
  "absolute inset-0 flex items-center justify-center transition-[opacity,filter] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]";

/** Two icons in one slot that crossfade, so the button reads as one control. */
function Swap({
  on,
  off,
  active,
}: {
  on: ReactNode;
  off: ReactNode;
  active: boolean;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(face, active ? "opacity-0 blur-[2px]" : "opacity-100")}
      >
        {off}
      </span>
      <span
        aria-hidden="true"
        className={cn(face, active ? "opacity-100" : "opacity-0 blur-[2px]")}
      >
        {on}
      </span>
    </>
  );
}

function Actions({
  id,
  text,
  alwaysShown,
  onRetry,
  onFeedback,
}: {
  id: string;
  text: string;
  alwaysShown: boolean;
  onRetry?: (id: string) => void;
  onFeedback?: (id: string, value: Feedback) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState<Feedback>(null);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const reset = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(reset);
  }, [copied]);

  const rate = (value: Exclude<Feedback, null>) => {
    const next = rating === value ? null : value;
    setRating(next);
    onFeedback?.(id, next);
  };

  return (
    <div
      className={cn(
        "-ml-1.5 flex items-center gap-0.5 transition-opacity duration-150",
        // Older replies keep their row out of the way until hovered.
        !alwaysShown &&
          "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:focus-within:opacity-100 [@media(hover:hover)]:group-hover/reply:opacity-100"
      )}
    >
      <button
        aria-label={copied ? "Copied" : "Copy reply"}
        className={iconButton}
        onClick={() => {
          navigator.clipboard?.writeText(text).then(
            () => setCopied(true),
            () => undefined
          );
        }}
        type="button"
      >
        <Swap
          active={copied}
          off={<Copy className="size-3.5" />}
          on={
            <Check
              className="size-3.5 text-zinc-900 dark:text-zinc-100"
              strokeWidth={2.5}
            />
          }
        />
        <Tip>Copy</Tip>
      </button>
      <button
        aria-label="Good reply"
        aria-pressed={rating === "up"}
        className={cn(
          iconButton,
          rating === "up" && "text-zinc-900 dark:text-zinc-100"
        )}
        onClick={() => rate("up")}
        type="button"
      >
        <ThumbUp filled={rating === "up"} />
        <Tip>Good reply</Tip>
      </button>
      <button
        aria-label="Bad reply"
        aria-pressed={rating === "down"}
        className={cn(
          iconButton,
          rating === "down" && "text-rose-600 dark:text-rose-400"
        )}
        onClick={() => rate("down")}
        type="button"
      >
        <ThumbDown filled={rating === "down"} />
        <Tip>Bad reply</Tip>
      </button>
      <button
        aria-label="Retry"
        className={iconButton}
        disabled={!onRetry}
        onClick={() => onRetry?.(id)}
        type="button"
      >
        <RotateCcw className="size-3.5" />
        <Tip>Retry</Tip>
      </button>
      <AnimatePresence>
        {copied ? (
          <motion.span
            animate={{ opacity: 1, filter: "blur(0px)" }}
            className="pl-1 text-[12px] text-zinc-500 dark:text-zinc-400"
            exit={{ opacity: 0, filter: "blur(2px)" }}
            initial={{ opacity: 0, filter: "blur(2px)" }}
            transition={{ duration: 0.18 }}
          >
            Copied
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** The thumb fills from its base when chosen and empties when taken back. */
function ThumbUp({ filled }: { filled: boolean }) {
  return (
    <span className="relative size-3.5">
      <ThumbsUp className="absolute inset-0 size-3.5" />
      <ThumbsUp
        className={cn(
          "absolute inset-0 size-3.5 fill-current transition-[clip-path] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          filled
            ? "[clip-path:inset(0_0_0_0)]"
            : "[clip-path:inset(100%_0_0_0)]"
        )}
      />
    </span>
  );
}

function ThumbDown({ filled }: { filled: boolean }) {
  return (
    <span className="relative size-3.5">
      <ThumbsDown className="absolute inset-0 size-3.5" />
      <ThumbsDown
        className={cn(
          "absolute inset-0 size-3.5 fill-current transition-[clip-path] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          filled
            ? "[clip-path:inset(0_0_0_0)]"
            : "[clip-path:inset(0_0_100%_0)]"
        )}
      />
    </span>
  );
}

/** Before the first word: the word Thinking, with light moving through it. */
function Thinking() {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="flex h-7 items-center"
      initial={{ opacity: 0 }}
      transition={{ duration: 0.2, delay: 0.15 }}
    >
      <output>
        <Shimmer>Thinking</Shimmer>
      </output>
    </motion.div>
  );
}

/** Sweeps a light across text while it runs; off for reduced motion. */
function Shimmer({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const sweep = el.animate(
      [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }],
      { duration: 1600, iterations: Number.POSITIVE_INFINITY, easing: "linear" }
    );
    return () => sweep.cancel();
  }, []);
  return (
    <span
      className="bg-[length:250%_100%] bg-[position:100%_0] bg-clip-text text-[15px] text-transparent [--base:#a1a1aa] [background-image:linear-gradient(90deg,var(--base)_38%,#18181b_50%,var(--base)_62%)] dark:[--base:#71717a] dark:[background-image:linear-gradient(90deg,var(--base)_38%,#fafafa_50%,var(--base)_62%)]"
      ref={ref}
    >
      {children}
    </span>
  );
}

/**
 * Shown when the person is not at the bottom. While a reply is still being
 * written below the fold it widens to say so.
 */
function JumpPill({
  show,
  streaming,
  onClick,
}: {
  show: boolean;
  streaming: boolean;
  onClick: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
      <AnimatePresence>
        {show ? (
          <motion.button
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            aria-label={streaming ? "Jump to the new reply" : "Jump to latest"}
            className={cn(
              "pointer-events-auto flex h-8 items-center gap-1.5 overflow-hidden rounded-full bg-white px-2 text-[12.5px] text-zinc-700 outline-hidden",
              "shadow-[0_1px_2px_rgb(0_0_0/0.06),0_6px_16px_-6px_rgb(0_0_0/0.18)] ring-1 ring-black/[0.08]",
              "transition-colors duration-150 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-900/60 dark:focus-visible:ring-white/60",
              "dark:bg-zinc-800 dark:text-zinc-200 dark:ring-white/10 dark:hover:text-white"
            )}
            exit={{ opacity: 0, transform: "translateY(6px) scale(0.96)" }}
            initial={{ opacity: 0, transform: "translateY(6px) scale(0.96)" }}
            layout
            onClick={onClick}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            type="button"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {streaming ? (
                <motion.span
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-1.5 pl-1 font-medium"
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                  key="new"
                  transition={{ duration: 0.15 }}
                >
                  <motion.span
                    animate={{ opacity: [1, 0.3, 1] }}
                    className="size-1.5 rounded-full bg-zinc-900 dark:bg-white"
                    transition={{
                      duration: 1,
                      repeat: Number.POSITIVE_INFINITY,
                    }}
                  />
                  New reply
                </motion.span>
              ) : null}
            </AnimatePresence>
            <motion.span layout="position">
              <ArrowDown className="size-4" />
            </motion.span>
          </motion.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Composer({
  initial,
  placeholder,
  responding,
  onSend,
  onStop,
}: {
  initial: string;
  placeholder: string;
  responding: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !responding;

  // Grow with the text, up to five lines, then scroll.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the text changes
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [value]);

  const submit = () => {
    if (!canSend) {
      return;
    }
    onSend(value.trim());
    setValue("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="shrink-0 px-3 pt-2 pb-3">
      <div
        className={cn(
          "flex items-end gap-2 rounded-[26px] bg-white py-2 pr-2 pl-5 dark:bg-zinc-900",
          "shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-20px_rgb(0_0_0/0.2)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),inset_0_1px_0_rgb(255_255_255/0.04)]",
          "transition-shadow duration-150 has-[textarea:focus-visible]:shadow-[0_0_0_1.5px_rgb(0_0_0/0.35),0_12px_32px_-20px_rgb(0_0_0/0.2)] dark:has-[textarea:focus-visible]:shadow-[0_0_0_1.5px_rgb(255_255_255/0.35)]"
        )}
      >
        <textarea
          aria-label="Message"
          className="min-h-9 min-w-0 flex-1 resize-none bg-transparent py-[7px] text-[15px] text-zinc-900 leading-[22px] outline-hidden [unicode-bidi:plaintext] placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500 [@media(pointer:coarse)]:text-base"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          ref={ref}
          rows={1}
          value={value}
        />
        <button
          aria-label={responding ? "Stop response" : "Send message"}
          className={cn(
            "relative size-9 shrink-0 rounded-full",
            "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/60 dark:focus-visible:ring-white/60",
            "transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
            responding || canSend
              ? "bg-zinc-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] hover:bg-zinc-800 active:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
              : "bg-black/5 text-black/30 dark:bg-white/10 dark:text-white/30"
          )}
          disabled={!(responding || canSend)}
          onClick={responding ? onStop : submit}
          type="button"
        >
          <Swap
            active={responding}
            off={<ArrowUp className="size-4" strokeWidth={2.25} />}
            on={<span className="size-2.5 rounded-[2px] bg-current" />}
          />
        </button>
      </div>
    </div>
  );
}
