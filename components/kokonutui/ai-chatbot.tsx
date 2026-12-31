"use client";

/**
 * @author: @kokonutui
 * @description: AI Chatbot
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ChatbotMessage {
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
export type ChatbotStatus = "ready" | "submitted" | "streaming" | "error";

export interface AIChatbotProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The conversation, oldest first. A demo answers when omitted. */
  messages?: ChatbotMessage[];
  status?: ChatbotStatus;
  onSend?: (text: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Questions to start from. The ones already asked drop out. */
  suggestions?: string[];
  /** The assistant's first name. */
  name?: string;
  /** What it does, after the name. */
  role?: string;
  /** The first message, before anyone has asked anything. */
  greeting?: string;
  /** The line beside the bubble. Pass an empty string for none. */
  invite?: string;
  placeholder?: string;
}

const BUBBLE = 60; // px
const MOVE = "520ms cubic-bezier(0.32, 0.72, 0, 1)";
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const DEMO: Record<string, string> = {
  "Can I try it first?":
    "Yes, for 30 days. Ride it to work, up your worst hill, in the rain. If it isn’t right, we collect it and refund you in full.",
  "How far does it go?":
    "On one charge, it depends on the mode:\n\n- **Eco:** about 90 km\n- **Full power:** about 55 km\n\nMost people charge it once a week.",
  "Can I carry it upstairs?":
    "It weighs 16.8 kg with the battery, so one or two floors is fine. Take the battery out and it’s 14.2 kg.",
};
const DEMO_QUESTIONS = Object.keys(DEMO);
const DEMO_COPY = {
  suggestions: DEMO_QUESTIONS,
  name: "Odd",
  role: "Norde’s assistant",
  greeting:
    "Hi. I know this bike down to the last bolt. What would you like to know?",
  invite: "Any questions about the City?",
};
const LIVE_COPY: typeof DEMO_COPY = {
  suggestions: [],
  name: "Assistant",
  role: "",
  greeting: "Hi. What can I help you with?",
  invite: "",
};
const DEMO_FALLBACK =
  "I don’t have that one, so I won’t guess. The workshop knows, and they answer within the hour.";

/** Answers from a short list until you pass `messages`. */
function useDemoChat() {
  const [messages, setMessages] = useState<ChatbotMessage[]>([]);
  const [status, setStatus] = useState<ChatbotStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const send = (text: string) => {
    const id = `a${messages.length}`;
    const words = (DEMO[text] ?? DEMO_FALLBACK).split(" ");
    const write = (count: number) => {
      const reply = words.slice(0, count).join(" ");
      setStatus(count < words.length ? "streaming" : "ready");
      setMessages((all) => [
        ...all.filter((m) => m.id !== id),
        { id, role: "assistant", text: reply },
      ]);
      if (count < words.length) {
        timer.current = setTimeout(() => write(count + 1), 60);
      }
    };
    setMessages((all) => [
      ...all,
      { id: `u${all.length}`, role: "user", text },
    ]);
    setStatus("submitted");
    timer.current = setTimeout(() => write(1), 900);
  };
  return { messages, status, send };
}

interface Focusable {
  readonly current: HTMLElement | null;
}

/** Focus follows the panel, whoever opened it. Not on the first render. */
function useFocusOn(open: boolean, inside: Focusable, outside: Focusable) {
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current === open) {
      return;
    }
    if (!open) {
      wasOpen.current = false;
      outside.current?.focus({ preventScroll: true });
      return;
    }
    const id = setTimeout(() => {
      wasOpen.current = true;
      // On touch the keyboard would cover the panel.
      if (window.matchMedia("(pointer: fine)").matches) {
        inside.current?.focus({ preventScroll: true });
      }
    }, 420);
    return () => clearTimeout(id);
  }, [open, inside, outside]);
}

export default function AIChatbot({
  messages: messagesProp,
  status: statusProp = "ready",
  onSend,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  suggestions: suggestionsProp,
  name: nameProp,
  role: roleProp,
  greeting: greetingProp,
  invite: inviteProp,
  placeholder = "Ask a question",
  className,
  ...props
}: AIChatbotProps) {
  const demo = useDemoChat();
  const isDemo = messagesProp === undefined;
  const { messages, status } = isDemo
    ? demo
    : { messages: messagesProp, status: statusProp };
  const copy = isDemo ? DEMO_COPY : LIVE_COPY;
  const suggestions = suggestionsProp ?? copy.suggestions;
  const name = nameProp ?? copy.name;
  const role = roleProp ?? copy.role;
  const greeting = greetingProp ?? copy.greeting;
  const invite = inviteProp ?? copy.invite;
  const busy = status === "submitted" || status === "streaming";

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const toggle = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);
  };

  useFocusOn(open, field, launcher);

  const send = (value: string) => {
    const question = value.trim();
    if (question && !busy) {
      if (isDemo) {
        demo.send(question);
      }
      onSend?.(question);
      setText("");
    }
  };

  const asked = new Set(messages.map((m) => m.text));
  const left = suggestions.filter((s) => !asked.has(s)).slice(0, 3);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape closes the panel from anywhere inside it
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Escape closes the panel from anywhere inside it
    <div
      className={cn(
        "pointer-events-none fixed right-3 bottom-3 z-50 h-[500px] max-h-[calc(100%-1.5rem)] w-[372px] max-w-[calc(100%-1.5rem)] text-zinc-900 [container-type:size] sm:right-5 sm:bottom-5 dark:text-zinc-100",
        className
      )}
      data-state={open ? "open" : "closed"}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          toggle(false);
        }
      }}
      {...props}
    >
      <Invite onOpen={() => toggle(true)} open={open} text={invite} />

      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-[30px] shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_24px_60px_-20px_rgb(0_0_0/0.28)] transition-opacity duration-300 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09),0_24px_60px_-20px_black]",
          open ? "opacity-100 delay-150" : "opacity-0"
        )}
      />
      {/* The bubble is the panel, seen through a small round window. */}
      <div
        className={cn(
          "absolute inset-0 bg-white motion-reduce:transition-none! dark:bg-zinc-900",
          open && "pointer-events-auto"
        )}
        style={{
          clipPath: open
            ? "inset(0px 0px 0px 0px round 30px)"
            : `inset(calc(100% - ${BUBBLE - 1}px) 1px 1px calc(100% - ${BUBBLE - 1}px) round 30px)`,
          transition: `clip-path ${MOVE}`,
        }}
      >
        <section
          aria-label={[name, role].filter(Boolean).join(", ")}
          className={cn(
            "flex h-full flex-col transition-[opacity,filter] duration-200 motion-reduce:transition-none",
            open ? "opacity-100 delay-150" : "opacity-0 blur-[4px]"
          )}
          id={panelId}
          inert={!open}
        >
          <header className="flex h-[68px] shrink-0 items-center gap-2 pr-3 pl-[60px]">
            <p className="min-w-0 truncate text-[15px]">
              {name}
              {role ? (
                <span className="text-zinc-500 dark:text-zinc-400">
                  , {role}
                </span>
              ) : null}
            </p>
            <button
              aria-label="Close chat"
              className={cn(
                "relative ml-auto flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
                FOCUS
              )}
              onClick={() => toggle(false)}
              type="button"
            >
              <X className="size-4" />
            </button>
          </header>
          <Log greeting={greeting} messages={messages} status={status} />
          <Suggestions busy={busy} onPick={send} questions={left} />
          <form
            className="p-3 pt-1"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              send(text);
            }}
          >
            <div className="flex items-center rounded-full bg-zinc-100 p-1 pl-4 dark:bg-white/[0.07]">
              <input
                aria-label={placeholder}
                className="h-9 min-w-0 flex-1 bg-transparent pointer-coarse:text-base text-[15px] outline-none [unicode-bidi:plaintext] placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
                onChange={(e) => setText(e.target.value)}
                placeholder={placeholder}
                ref={field}
                value={text}
              />
              <button
                aria-label="Send"
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-colors duration-150 hover:bg-zinc-800 disabled:bg-transparent disabled:text-zinc-400 dark:bg-white dark:text-zinc-900 dark:disabled:bg-transparent dark:disabled:text-zinc-500 dark:hover:bg-zinc-200",
                  FOCUS
                )}
                disabled={!text.trim() || busy}
                type="submit"
              >
                <ArrowUp className="size-4" />
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* The face rides from the bubble to the header. */}
      <div
        className="absolute top-0 left-0 motion-reduce:transition-none!"
        style={{
          width: BUBBLE,
          height: BUBBLE,
          transform: open
            ? "translate(4px, 4px) scale(0.6)"
            : `translate(calc(100cqw - ${BUBBLE}px), calc(100cqh - ${BUBBLE}px)) scale(1)`,
          transition: `transform ${MOVE}`,
        }}
      >
        <Face
          className={
            open
              ? "bg-sky-600 text-white"
              : "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
          }
          mood={status}
          typed={open ? text.length : 0}
        />
      </div>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-label="Open chat"
        className={cn(
          "absolute right-0 bottom-0 rounded-full",
          open ? "invisible" : "pointer-events-auto",
          FOCUS
        )}
        onClick={() => toggle(true)}
        ref={launcher}
        style={{ width: BUBBLE, height: BUBBLE }}
        type="button"
      />
    </div>
  );
}

function Suggestions({
  questions,
  busy,
  onPick,
}: {
  questions: string[];
  busy: boolean;
  onPick: (question: string) => void;
}) {
  if (!questions.length) {
    return null;
  }
  return (
    <div
      className={cn(
        "flex flex-col items-end gap-1.5 px-4 pt-1 pb-2 transition-opacity duration-200",
        busy && "opacity-0"
      )}
      inert={busy}
    >
      {questions.map((question) => (
        <button
          className={cn(
            "min-h-9 rounded-full px-3.5 text-left text-[14px] text-sky-800 shadow-[inset_0_0_0_1px_rgb(2_132_199/0.3)] transition-colors duration-150 hover:bg-sky-50 dark:text-sky-300 dark:shadow-[inset_0_0_0_1px_rgb(56_189_248/0.3)] dark:hover:bg-sky-400/10",
            FOCUS
          )}
          key={question}
          onClick={() => onPick(question)}
          type="button"
        >
          {question}
        </button>
      ))}
    </div>
  );
}

/** A line beside the bubble. It shows once, after a moment on the page. */
function Invite({
  text,
  open,
  onOpen,
}: {
  text: string;
  open: boolean;
  onOpen: () => void;
}) {
  const [due, setDue] = useState(false);
  useEffect(() => {
    if (open) {
      setDue(false);
      return;
    }
    const id = setTimeout(() => setDue(true), 1400);
    return () => clearTimeout(id);
  }, [open]);
  const seen = useRef(false);
  useEffect(() => {
    seen.current ||= open;
  }, [open]);

  return (
    <AnimatePresence>
      {due && text && !open && !seen.current ? (
        <motion.button
          animate={{ opacity: 1, transform: "translateX(0px) scale(1)" }}
          className={cn(
            "pointer-events-auto absolute right-[72px] bottom-[10px] h-10 max-w-[calc(100%-72px)] origin-right truncate rounded-full bg-white px-4 text-[14px] text-zinc-800 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_8px_24px_-8px_rgb(0_0_0/0.2)] dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]",
            FOCUS
          )}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          initial={{ opacity: 0, transform: "translateX(10px) scale(0.96)" }}
          onClick={onOpen}
          transition={{ duration: 0.28, ease: EASE_OUT }}
          type="button"
        >
          {text}
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}

/** A line of the reply and where it starts, so its parts keep their keys. */
interface Line {
  text: string;
  at: number;
}

type Block =
  | { kind: "text"; at: number; lines: Line[] }
  | { kind: "quote"; at: number; blocks: Block[] }
  | { kind: "heading"; at: number; line: Line }
  | { kind: "code"; at: number; code: string }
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

/** Where the last line ends while the reply is written, or null once it's done. */
type Tip = number | null;

function ReplyLink({ href, children }: { href: string; children: ReactNode }) {
  const safe = SAFE_LINK.test(href);
  const away = safe && !(href.startsWith("/") || href.startsWith("#"));
  return (
    <a
      className="rounded-sm underline decoration-zinc-300 underline-offset-[3px] outline-hidden transition-colors duration-150 hover:decoration-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:decoration-zinc-600 dark:focus-visible:ring-white/70 dark:hover:decoration-zinc-400"
      href={safe ? href : undefined}
      rel={away ? "noopener noreferrer" : undefined}
      target={away ? "_blank" : undefined}
    >
      {children}
    </a>
  );
}

/** Text with its code, bold, italic and links drawn. */
function Inline({ text, at }: { text: string; at: number }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, , code, bold, starred, lined, label, href] = match;
    const key = at + match.index;
    out.push(text.slice(last, match.index));
    last = match.index + whole.length;
    if (code) {
      out.push(
        <code
          className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[13px] dark:bg-zinc-800"
          key={key}
        >
          {code}
        </code>
      );
    } else if (bold) {
      out.push(
        <strong
          className="font-semibold text-zinc-900 dark:text-zinc-50"
          key={key}
        >
          <Inline at={key + 2} text={bold} />
        </strong>
      );
    } else if (label) {
      out.push(
        <ReplyLink href={href ?? ""} key={key}>
          <Inline at={key + 1} text={label} />
        </ReplyLink>
      );
    } else {
      out.push(
        <em key={key}>
          <Inline at={key + 1} text={starred ?? lined ?? ""} />
        </em>
      );
    }
  }
  out.push(text.slice(last));
  return out;
}

function ReplyLine({ line, tip }: { line: Line; tip: Tip }) {
  const writing = tip !== null && line.at + line.text.length >= tip;
  return (
    <Inline at={line.at} text={writing ? settleMarks(line.text) : line.text} />
  );
}

function ReplyBlock({ block, tip }: { block: Block; tip: Tip }) {
  if (block.kind === "text") {
    return (
      <p className="whitespace-pre-line [unicode-bidi:plaintext]">
        {block.lines.map((line, i) => (
          <Fragment key={line.at}>
            {i > 0 ? "\n" : null}
            <ReplyLine line={line} tip={tip} />
          </Fragment>
        ))}
      </p>
    );
  }
  if (block.kind === "heading") {
    return (
      <h3 className="mt-2 font-semibold text-zinc-900 [unicode-bidi:plaintext] first:mt-0 dark:text-zinc-50">
        <ReplyLine line={block.line} tip={tip} />
      </h3>
    );
  }
  if (block.kind === "code") {
    return (
      <pre className="overflow-x-auto rounded-2xl bg-zinc-100 px-4 py-3 font-mono text-[13px] leading-[21px] [scrollbar-width:thin] dark:bg-zinc-800/70">
        <code>{block.code}</code>
      </pre>
    );
  }
  if (block.kind === "quote") {
    return (
      <blockquote className="flex flex-col gap-2.5 border-zinc-200 border-l-2 pl-4 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
        <ReplyBlocks blocks={block.blocks} tip={tip} />
      </blockquote>
    );
  }
  if (block.kind === "rule") {
    return <hr className="my-1 border-zinc-200 dark:border-zinc-800" />;
  }
  const items = block.items.map((item) => (
    <li className="pl-1" key={item.at}>
      <div className="flex flex-col gap-1">
        <ReplyBlocks blocks={item.blocks} tip={tip} />
      </div>
    </li>
  ));
  const list =
    "flex list-outside flex-col gap-1 pl-5 marker:text-zinc-500 dark:marker:text-zinc-400";
  return block.ordered ? (
    <ol className={cn(list, "list-decimal")} start={block.start}>
      {items}
    </ol>
  ) : (
    <ul className={cn(list, "list-disc")}>{items}</ul>
  );
}

function ReplyBlocks({ blocks, tip }: { blocks: Block[]; tip: Tip }) {
  return blocks.map((block) => (
    <ReplyBlock block={block} key={`${block.kind}-${block.at}`} tip={tip} />
  ));
}

/** A reply drawn from its Markdown, while it is written and after. */
function ReplyText({ text, streaming }: { text: string; streaming: boolean }) {
  const lines = toLines(text);
  // A list number or a heading mark on its own waits for its first word.
  if (streaming && HALF_MARKER.test(lines.at(-1)?.text ?? "")) {
    lines.pop();
  }
  const last = lines.filter((line) => line.text.trim()).at(-1);
  const tip = streaming && last ? last.at + last.text.length : null;
  return <ReplyBlocks blocks={toBlocks(lines)} tip={tip} />;
}

function Log({
  messages,
  status,
  greeting,
}: {
  messages: ChatbotMessage[];
  status: ChatbotStatus;
  greeting: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const near = useRef(true);
  // Follows the reply, unless you have scrolled up to read.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs as the reply grows
  useEffect(() => {
    if (near.current) {
      box.current?.scrollTo({ top: box.current.scrollHeight });
    }
  }, [messages, status]);

  return (
    <div
      aria-live="polite"
      className="flex-1 space-y-4 overflow-y-auto px-4 pt-1 pb-3 text-[15px] leading-[23px] [scrollbar-width:thin]"
      onScroll={(e) => {
        const el = e.currentTarget;
        near.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
      }}
      ref={box}
      role="log"
    >
      <p className="max-w-[88%] text-pretty">{greeting}</p>
      {messages.map((m) =>
        m.role === "user" ? (
          <motion.p
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            className="ml-auto w-fit max-w-[85%] text-pretty rounded-[20px] rounded-br-md bg-zinc-100 px-4 py-2 [unicode-bidi:plaintext] dark:bg-zinc-800"
            initial={{ opacity: 0, transform: "translateY(12px)" }}
            key={m.id}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            {m.text}
          </motion.p>
        ) : (
          <div
            className="flex max-w-[88%] flex-col gap-2.5 text-pretty break-words"
            key={m.id}
          >
            <ReplyText
              streaming={status === "streaming" && m === messages.at(-1)}
              text={m.text}
            />
          </div>
        )
      )}
      {status === "submitted" ? (
        <p className="text-zinc-500 dark:text-zinc-400">One second</p>
      ) : null}
      {status === "error" ? (
        <p className="text-red-700 dark:text-red-400">
          That didn’t go through. Ask again.
        </p>
      ) : null}
    </div>
  );
}

const EYES = [0, 1];

/**
 * Two eyes. They follow the pointer, read along as you type, look up to think
 * and squint when the reply comes.
 */
function Face({
  mood,
  typed,
  className,
}: {
  mood: ChatbotStatus;
  typed: number;
  className: string;
}) {
  const still = useReducedMotion() ?? false;
  const root = useRef<HTMLDivElement>(null);
  const eyes = useRef<HTMLDivElement>(null);
  const [blink, setBlink] = useState(false);
  const happy = mood === "streaming";

  const look = useCallback((x: number, y: number) => {
    if (eyes.current) {
      eyes.current.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    }
  }, []);

  useEffect(() => {
    if (still) {
      return;
    }
    let id = setTimeout(function loop() {
      setBlink(true);
      id = setTimeout(() => {
        setBlink(false);
        id = setTimeout(loop, 2200 + Math.random() * 3200);
      }, 130);
    }, 2600);
    return () => clearTimeout(id);
  }, [still]);

  useEffect(() => {
    if (still) {
      look(0, 0);
    } else if (mood === "submitted") {
      look(5, -7);
    } else if (mood === "streaming") {
      look(0, 4);
    } else if (typed) {
      look(-6 + Math.min(12, typed * 0.5), 8);
    } else {
      look(0, 0);
      const onMove = (e: globalThis.PointerEvent) => {
        const box = root.current?.getBoundingClientRect();
        if (box && e.pointerType !== "touch") {
          const dx = e.clientX - box.left - box.width / 2;
          const dy = e.clientY - box.top - box.height / 2;
          const far = Math.hypot(dx, dy) || 1;
          const reach = Math.min(1, far / 160) * 8;
          look((dx / far) * reach, (dy / far) * reach);
        }
      };
      window.addEventListener("pointermove", onMove);
      return () => window.removeEventListener("pointermove", onMove);
    }
  }, [mood, typed, still, look]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex size-full items-center justify-center rounded-full transition-colors duration-300",
        className
      )}
      ref={root}
    >
      <div
        className="flex gap-[9px] transition-[translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
        ref={eyes}
      >
        {EYES.map((i) => (
          <svg
            aria-hidden="true"
            className="h-[17px] w-[9px] overflow-visible"
            key={i}
            viewBox="0 0 9 17"
          >
            <rect
              className="origin-center fill-current transition-[scale,opacity] duration-100"
              height="17"
              rx="4.5"
              style={{
                scale: blink ? "1 0.12" : "1 1",
                opacity: happy ? 0 : 1,
              }}
              width="9"
            />
            <path
              className="fill-none stroke-current transition-opacity duration-100"
              d="M-1 11.5C0.5 6 8.5 6 10 11.5"
              strokeLinecap="round"
              strokeWidth="4"
              style={{ opacity: happy ? 1 : 0 }}
            />
          </svg>
        ))}
      </div>
    </div>
  );
}
