"use client";

/**
 * @author: @kokonutui
 * @description: AI Chat
 * @version: 1.0.0
 * @date: 2026-12-07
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
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ChatMessage {
  /** Stable across renders, e.g. the AI SDK message id. */
  id: string;
  role: "user" | "assistant";
  /**
   * The message's text. For AI SDK messages, join the text parts. Replies are
   * drawn from Markdown: paragraphs, headings, lists, quotes, code and links.
   */
  text: string;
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
    text: "I have one free Saturday in Seoul. I want it slow, no big sights.",
  },
  {
    id: "a1",
    role: "assistant",
    text: "Then stay on the west side of Gyeongbokgung, in Seochon. Start late with coffee at a hanok café on Nuha-ro, walk up to Suseong-dong Valley before lunch while it is still quiet, and spend the afternoon in the small bookshops along Jahamun-ro. It is a neighbourhood you can cross on foot in twenty minutes, so nothing needs a plan.",
  },
  {
    id: "u2",
    role: "user",
    text: "And if it rains?",
  },
  {
    id: "a2",
    role: "assistant",
    text: "Swap the valley for the Park No-soo house, a 1930s villa turned gallery, and the Daelim Museum a few streets south. Both are ten minutes apart and the walk between them is mostly under eaves.",
  },
];

const DEMO_DRAFT = "Where should I eat at the end of the day?";

const DEMO_REPLIES = [
  `Keep it on foot, all within ten minutes of Gyeongbokgung:

1. **Tongin Market**, before it closes at six. Buy a tray of small dishes with the old brass coins they sell at the door.
2. **Korean barbecue near Sajik-ro.** Most places grill pork neck over charcoal, and the side dishes keep coming without asking.
3. **Hotteok on Jahamun-ro**, if you still have room. The stand at the corner stays open late, and it is the only queue worth joining all day.

Book nothing. On a Saturday the wait is short *before seven*, and the street gets quieter once the market shuts.

End on the bench by the Sajik Park gate: the lanterns come on around half past seven, and it is the slowest part of the neighbourhood.`,
  "Take the 7022 bus up to Buam-dong and ride it to the last stop for the view back over the city. The cafés up there stay open late and are almost empty after dark.",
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

/**
 * The demo's own chat: replies stream word by word, Stop and Retry work, and
 * every send gets the next canned reply.
 */
function useDemoChat(active: boolean) {
  const [messages, setMessages] = useState(DEMO_HISTORY);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sent = useRef(0);
  /** Each reply in full, so Retry after Stop has all of it. */
  const replies = useRef(new Map<string, string>());

  const clear = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const stream = useCallback((id: string, full: string) => {
    replies.current.set(id, full);
    const words = full.split(WORDS);
    let shown = 0;
    setStatus("submitted");
    const tick = () => {
      shown = Math.min(words.length, shown + 2 + Math.floor(Math.random() * 4));
      const text = words.slice(0, shown).join("");
      setStatus(shown >= words.length ? "ready" : "streaming");
      setMessages((list) => {
        const rest = list.filter((m) => m.id !== id);
        return [...rest, { id, role: "assistant", text }];
      });
      if (shown < words.length) {
        timer.current = setTimeout(tick, 45 + Math.random() * 50);
      }
    };
    timer.current = setTimeout(tick, 700);
  }, []);

  const send = (text: string) => {
    if (!active) {
      return;
    }
    clear();
    const n = sent.current++;
    const reply = DEMO_REPLIES[n % DEMO_REPLIES.length];
    setMessages((list) => [...list, { id: `u-${n}`, role: "user", text }]);
    stream(`a-${n}`, reply);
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
    stream(`${id}~`, replies.current.get(id) ?? old.text);
  };

  return { messages, status, send, stop, retry };
}

/**
 * Whether the bottom of the thread is in view, kept up to date as the
 * person scrolls and as the reply grows under them.
 */
function useAtBottom(
  viewport: React.RefObject<HTMLDivElement | null>,
  content: React.RefObject<HTMLDivElement | null>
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
function useViewportHeight(viewport: React.RefObject<HTMLDivElement | null>) {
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

const smooth = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";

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

  const send = (text: string) => {
    if (isDemo) {
      demo.send(text);
    } else {
      onSend?.(text);
    }
  };
  const stop = () => (isDemo ? demo.stop() : onStop?.());
  const retry = isDemo ? demo.retry : onRetry;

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
          "relative flex h-[560px] w-full max-w-xl flex-col overflow-hidden",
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
                          key={message.id}
                          text={message.text}
                        />
                      ) : (
                        <Reply
                          isLatest={message.id === lastReply?.id}
                          key={message.id}
                          message={message}
                          onFeedback={onFeedback}
                          onRetry={
                            responding || message.id !== lastReply?.id
                              ? undefined
                              : retry
                          }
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
      </div>
    </MotionConfig>
  );
}

function UserBubble({ text, fresh }: { text: string; fresh: boolean }) {
  return (
    <motion.p
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      className="max-w-[85%] self-end whitespace-pre-wrap text-pretty break-words rounded-[20px] rounded-br-md bg-gradient-to-b from-zinc-50 to-zinc-100 px-3.5 py-2 text-[14px] text-zinc-800 leading-snug shadow-[inset_0_1px_0_rgb(255_255_255),0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05] [unicode-bidi:plaintext] dark:from-zinc-800 dark:to-zinc-800/80 dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] dark:ring-white/[0.06]"
      initial={fresh ? { opacity: 0, transform: "translateY(8px)" } : false}
      transition={{ duration: 0.25, ease: EASE_OUT }}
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
      className="rounded-sm underline decoration-zinc-300 underline-offset-[3px] outline-hidden transition-colors duration-150 hover:decoration-zinc-500 focus-visible:ring-2 focus-visible:ring-indigo-500/40 dark:decoration-zinc-600 dark:hover:decoration-zinc-400"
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
      className="ml-1 inline-block size-2 translate-y-[-1px] rounded-full bg-gradient-to-br from-indigo-400 to-fuchsia-500 align-middle shadow-[0_0_8px_rgb(139_92_246/0.6)]"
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
  const last = lines.findLast((line) => line.text.trim());
  const ink = {
    streaming,
    settled,
    end: last ? last.at + last.text.length : 0,
  };
  return <ReplyBlocks blocks={toBlocks(lines)} ink={ink} />;
}

function Reply({
  message,
  streaming,
  isLatest,
  onRetry,
  onFeedback,
}: {
  message: ChatMessage;
  streaming: boolean;
  isLatest: boolean;
  onRetry?: (id: string) => void;
  onFeedback?: (id: string, value: Feedback) => void;
}) {
  return (
    <div className="group/reply flex flex-col gap-1.5">
      <div className="flex flex-col gap-3 text-pretty break-words text-[15px] text-zinc-800 leading-7 dark:text-zinc-200">
        <ReplyText streaming={streaming} text={message.text} />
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
              text={message.text}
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
  "hover:bg-zinc-100 hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-indigo-500/40",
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
              className="size-3.5 text-indigo-600 dark:text-indigo-400"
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
          rating === "up" && "text-indigo-600 dark:text-indigo-400"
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

/** Before the first word: a small orb that turns, and the word Thinking. */
function Thinking() {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      aria-label="Thinking"
      className="flex h-7 items-center gap-2"
      initial={{ opacity: 0 }}
      role="status"
      transition={{ duration: 0.2, delay: 0.15 }}
    >
      <span className="relative size-3.5">
        <motion.span
          animate={{ rotate: 360 }}
          className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#818cf8,#e879f9,#38bdf8,#818cf8)] blur-[0.5px] [mask:radial-gradient(circle,transparent_52%,#000_56%)]"
          transition={{
            duration: 1.6,
            ease: "linear",
            repeat: Number.POSITIVE_INFINITY,
          }}
        />
      </span>
      <Shimmer>Thinking</Shimmer>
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
      className="bg-[length:250%_100%] bg-[position:100%_0] bg-clip-text text-[14px] text-transparent [--base:#a1a1aa] [background-image:linear-gradient(90deg,var(--base)_38%,#6366f1_50%,var(--base)_62%)] dark:[--base:#71717a] dark:[background-image:linear-gradient(90deg,var(--base)_38%,#c7d2fe_50%,var(--base)_62%)]"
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
              "transition-colors duration-150 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-indigo-500/50",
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
                    className="size-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400"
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
      <div className="rounded-[22px] bg-zinc-950/[0.035] p-1 ring-1 ring-black/[0.03] transition-[background-color,box-shadow] duration-200 has-[textarea:focus-visible]:bg-indigo-500/[0.07] has-[textarea:focus-visible]:ring-indigo-500/20 dark:bg-white/[0.035] dark:ring-white/[0.04] dark:has-[textarea:focus-visible]:bg-indigo-400/[0.08] dark:has-[textarea:focus-visible]:ring-indigo-400/25">
        <div
          className={cn(
            "flex items-end gap-2 rounded-[18px] bg-white py-1.5 pr-1.5 pl-4 ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:ring-white/[0.08]",
            "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_32px_-16px_rgb(0_0_0/0.7)]",
            "transition-shadow duration-150 has-[textarea:focus-visible]:ring-indigo-500/30 dark:has-[textarea:focus-visible]:ring-indigo-400/30"
          )}
        >
          <textarea
            aria-label="Message"
            className="min-h-8 flex-1 resize-none bg-transparent py-[5px] text-[14px] text-zinc-900 leading-[22px] caret-indigo-500 outline-hidden [unicode-bidi:plaintext] placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500 [@media(pointer:coarse)]:text-base"
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            ref={ref}
            rows={1}
            value={value}
          />
          <span
            aria-hidden="true"
            className={cn(
              "mb-[7px] hidden h-[18px] items-center rounded-[5px] bg-zinc-50 px-1.5 font-sans text-[10.5px] text-zinc-500 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_0_rgb(0_0_0/0.06)] transition-opacity duration-150 sm:flex dark:bg-white/[0.05] dark:text-zinc-400 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)] [@media(pointer:coarse)]:hidden",
              canSend ? "opacity-100" : "opacity-0"
            )}
          >
            ↵ send
          </span>
          <button
            aria-label={responding ? "Stop response" : "Send message"}
            className={cn(
              "relative size-8 shrink-0 rounded-full",
              "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-500/60",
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
    </div>
  );
}
