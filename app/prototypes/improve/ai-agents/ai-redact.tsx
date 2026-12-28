"use client";

/**
 * @author: @kokonutui
 * @description: AI Redact
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, LockKeyhole } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type RedactKind = "email" | "phone" | "card" | "secret" | "name";

export interface RedactedMessage {
  /** What to send to the model: private words are placeholders. */
  text: string;
  /** Puts the real words back into the model's reply, on this side. */
  restore: (reply: string) => string;
}

export interface AIRedactProps
  extends Omit<
    ComponentProps<"div">,
    "children" | "defaultValue" | "onSubmit"
  > {
  /** Text already in the composer when it mounts. */
  defaultValue?: string;
  placeholder?: string;
  /** Names to mask, e.g. contacts from your CRM. Patterns cover the rest. */
  names?: string[];
  /** Sends the message. Demo when omitted. */
  onSend?: (message: RedactedMessage) => void;
  className?: string;
}

interface Match {
  start: number;
  end: number;
  kind: RedactKind;
  value: string;
  token: string;
}

type Hidden = Pick<Match, "token" | "value" | "kind">;

/** One line of a covered word, in px from the text's top left. */
interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const PATTERNS: { kind: RedactKind; pattern: RegExp }[] = [
  {
    kind: "secret",
    pattern:
      // Stripe, OpenAI and Anthropic, GitHub, Slack, Google.
      /\b(?:(?:sk|pk|rk)_(?:live|test)_\w{8,}|whsec_[\w+/=]{16,}|sk-[\w-]{20,}|gh[opusr]_\w{20,}|github_pat_\w{20,}|xox[abeoprs]-[\w-]{10,}|AIza[\w-]{35})/g,
  },
  // AWS access key ids.
  { kind: "secret", pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { kind: "card", pattern: /\b\d{4}(?:[ -]?\d{4}){3}\b/g },
  // American Express (4-6-5) and Diners Club (4-6-4).
  { kind: "card", pattern: /\b3\d{3}[ -]?\d{6}[ -]?\d{4,5}\b/g },
  { kind: "email", pattern: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g },
  { kind: "phone", pattern: /\+\d[\d ().-]{7,}\d/g },
  // North American, with or without the 1: (415) 555-0132.
  {
    kind: "phone",
    pattern:
      /(?<![\w+]|\d\.)(?:1[ .-]?)?(?:\([2-9]\d{2}\)|[2-9]\d{2})[ .-]?[2-9]\d{2}[ .-]?\d{4}(?!\w)/g,
  },
  // Local numbers that start with 0: 06 12 34 56 78, 020 7946 0958.
  {
    kind: "phone",
    pattern:
      /(?<![\w+]|\d\.)0(?:\d{9,10}|\d([ .-])\d{2}(?:\1\d{2}){3}|\d{2,4}[ .-]\d{3,4}[ .-]?\d{3,4})(?!\w)/g,
  },
];
/** Scripts written without spaces, where a name can touch the next word. */
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
const TOKEN = /\b(EMAIL|PHONE|CARD|SECRET|PERSON)_\d+\b/g;
const ESCAPE = /[.*+?^${}()|[\]\\]/g;

const LABEL: Record<RedactKind, string> = {
  email: "EMAIL",
  phone: "PHONE",
  card: "CARD",
  secret: "SECRET",
  name: "PERSON",
};

const WORD: Record<RedactKind, string> = {
  email: "Email",
  phone: "Phone",
  card: "Card",
  secret: "Key",
  name: "Name",
};

const DEMO_NAMES = ["Dana Whitfield", "Marco Ruiz"];
const DEMO_TEXTS = [
  "Tell Dana Whitfield her refund is on its way to card 4242 4242 4242 4242. Write to dana.whitfield@acme.co and offer a call on +1 415 555 0132.",
  "Marco Ruiz changed his number to 020 7946 0958. Thank him and ask if marco@northwind.co still works.",
];

/** Keyed on the word, so uncovering it survives edits around it. */
const keyOf = (m: { kind: RedactKind; value: string }) =>
  `${m.kind}:${m.value}`;

/** A name as a whole word. `\b` only knows ASCII, so it would miss "José". */
const namePattern = (name: string) => {
  const literal = name.replace(ESCAPE, "\\$&");
  return UNSPACED.test(name)
    ? new RegExp(literal, "gu")
    : new RegExp(`(?<![\\p{L}\\p{N}_])${literal}(?![\\p{L}\\p{N}_])`, "gu");
};

/** Everything worth masking, each match on text no earlier one has taken. */
const findPrivate = (text: string, names: string[]) => {
  const found: Omit<Match, "token">[] = [];
  const patterns = [
    ...PATTERNS,
    // Longest first, so "Dana Whitfield" is found before "Dana".
    ...names
      .filter((name) => name.trim())
      .sort((a, b) => b.length - a.length)
      .map((name) => ({ kind: "name" as const, pattern: namePattern(name) })),
  ];
  for (const { kind, pattern } of patterns) {
    for (const m of text.matchAll(pattern)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (!found.some((f) => start < f.end && end > f.start)) {
        found.push({ start, end, kind, value: m[0] });
      }
    }
  }
  return found.sort((a, b) => a.start - b.start);
};

/**
 * Names each match. Repeats share a token, also with the ones `sent` in
 * earlier messages, so a token never means two things in one chat.
 */
const detect = (text: string, names: string[], sent: Hidden[]): Match[] => {
  const tokens = new Map(sent.map((h) => [keyOf(h), h.token]));
  const counts: Partial<Record<RedactKind, number>> = {};
  for (const { kind } of sent) {
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return findPrivate(text, names).map((m) => {
    const key = keyOf(m);
    let token = tokens.get(key);
    if (!token) {
      counts[m.kind] = (counts[m.kind] ?? 0) + 1;
      token = `${LABEL[m.kind]}_${counts[m.kind]}`;
      tokens.set(key, token);
    }
    return { ...m, token };
  });
};

const mask = (text: string, matches: Match[]) => {
  let out = "";
  let at = 0;
  for (const m of matches) {
    out += text.slice(at, m.start) + m.token;
    at = m.end;
  }
  return out + text.slice(at);
};

const sameBoxes = (a: Record<number, Box[]>, b: Record<number, Box[]>) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Where each match sits, read from a hidden copy of the text. A word that
 * wraps gets one box per line.
 */
function useBoxes(copyRef: RefObject<HTMLDivElement | null>, text: string) {
  const [boxes, setBoxes] = useState<Record<number, Box[]>>({});
  // biome-ignore lint/correctness/useExhaustiveDependencies: text moves the words
  useLayoutEffect(() => {
    const copy = copyRef.current;
    if (!copy) {
      return;
    }
    const measure = () => {
      const origin = copy.getBoundingClientRect();
      const next: Record<number, Box[]> = {};
      for (const mark of copy.querySelectorAll<HTMLElement>("[data-at]")) {
        next[Number(mark.dataset.at)] = [...mark.getClientRects()].map((r) => ({
          x: r.x - origin.x,
          y: r.y - origin.y,
          width: r.width,
          height: r.height,
        }));
      }
      setBoxes((last) => (sameBoxes(last, next) ? last : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(copy);
    return () => observer.disconnect();
  }, [copyRef, text]);
  return boxes;
}

/** Types a message, waits for it to be sent, then types the next one. */
function useTypedDemo(
  active: boolean,
  text: string,
  setText: (text: string) => void
) {
  const [round, setRound] = useState(0);
  const [length, setLength] = useState(0);
  const target = DEMO_TEXTS[round % DEMO_TEXTS.length];
  const typing = active && length < target.length;

  useEffect(() => {
    if (!typing) {
      return;
    }
    const id = setTimeout(
      () => {
        setText(target.slice(0, length + 1));
        setLength(length + 1);
      },
      length === 0 ? 900 : 24
    );
    return () => clearTimeout(id);
  }, [typing, length, target, setText]);

  const done = active && !typing && text === "";
  useEffect(() => {
    if (!done) {
      return;
    }
    const id = setTimeout(() => {
      setRound((r) => r + 1);
      setLength(0);
    }, 2200);
    return () => clearTimeout(id);
  }, [done]);
}

const TEXT =
  "whitespace-pre-wrap break-words text-[16px] leading-[30px] [scrollbar-gutter:stable]";

export default function AIRedact({
  defaultValue,
  placeholder = "Write a message",
  names,
  onSend,
  className,
  ...props
}: AIRedactProps) {
  const isDemo = onSend === undefined && defaultValue === undefined;
  const reduceMotion = useReducedMotion();
  const [text, setText] = useState(defaultValue ?? "");
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [sent, setSent] = useState<Hidden[]>([]);
  const [lastSent, setLastSent] = useState<number | null>(null);
  const [caret, setCaret] = useState(-1);
  const [stepped, setStepped] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const coversRef = useRef<HTMLDivElement>(null);
  const known = names ?? (isDemo ? DEMO_NAMES : []);
  const nameKey = known.join("\n");

  const matches = useMemo(
    () => detect(text, nameKey.split("\n"), sent),
    [text, nameKey, sent]
  );
  const covered = matches.filter((m) => !shown.has(keyOf(m)));
  const count = new Set(covered.map((m) => m.token)).size;
  const boxes = useBoxes(copyRef, text);

  useTypedDemo(isDemo && !stepped && !reduceMotion, text, setText);

  // With less motion, the demo's message is simply there.
  useEffect(() => {
    if (isDemo && reduceMotion) {
      setText(DEMO_TEXTS[0]);
    }
  }, [isDemo, reduceMotion]);

  const send = () => {
    if (!text.trim()) {
      return;
    }
    const all = [
      ...new Map([...sent, ...covered].map((h) => [h.token, h])).values(),
    ];
    setSent(all);
    setLastSent(count);
    onSend?.({
      text: mask(text, covered),
      restore: (reply) =>
        reply.replace(
          TOKEN,
          (token) => all.find((h) => h.token === token)?.value ?? token
        ),
    });
    setText("");
    setShown(new Set());
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      send();
    }
  };

  const toggle = (match: Match) => {
    setStepped(true);
    setShown((set) => {
      const next = new Set(set);
      if (!next.delete(keyOf(match))) {
        next.add(keyOf(match));
      }
      return next;
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "mx-auto w-full max-w-[520px] rounded-[28px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] transition-shadow duration-150 focus-within:shadow-[0_0_0_1.5px_rgb(0_0_0/0.45),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_18px_44px_-24px_rgb(0_0_0/0.9)] dark:focus-within:shadow-[0_0_0_1.5px_rgb(255_255_255/0.5)]",
          className
        )}
      >
        <div className="relative overflow-hidden rounded-t-[28px] px-5 pt-4">
          <textarea
            aria-label="Message"
            className={cn(
              TEXT,
              "block h-[150px] w-full resize-none overflow-y-auto bg-transparent text-zinc-950 caret-fuchsia-600 outline-none [scrollbar-width:thin] placeholder:text-zinc-500 dark:text-white dark:caret-fuchsia-400 dark:placeholder:text-zinc-400"
            )}
            onBlur={() => setCaret(-1)}
            onChange={(event) => {
              setStepped(true);
              setLastSent(null);
              setText(event.target.value);
            }}
            onKeyDown={onKeyDown}
            onScroll={(event) => {
              const covers = coversRef.current;
              if (covers) {
                covers.style.translate = `0 ${-event.currentTarget.scrollTop}px`;
              }
            }}
            onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
            placeholder={placeholder}
            ref={inputRef}
            value={text}
          />
          {/* A copy of the text, only there to say where each word sits. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-4 h-0 overflow-hidden"
          >
            <div
              className={cn(TEXT, "invisible overflow-y-auto")}
              ref={copyRef}
            >
              <Marked matches={matches} text={text} />
            </div>
          </div>
          <div
            className="pointer-events-none absolute inset-x-5 top-4"
            ref={coversRef}
          >
            <AnimatePresence>
              {matches.map((match) => (
                <Cover
                  boxes={boxes[match.start] ?? []}
                  // Uncovers while the caret is in it, so it can be fixed.
                  key={`${match.start}-${keyOf(match)}`}
                  match={match}
                  onToggle={() => toggle(match)}
                  open={
                    shown.has(keyOf(match)) ||
                    (caret > match.start && caret < match.end)
                  }
                />
              ))}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex items-center gap-2 py-2.5 pr-2.5 pl-5">
          <LockKeyhole
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 transition-colors duration-200",
              count > 0 || lastSent
                ? "text-fuchsia-600 dark:text-fuchsia-400"
                : "text-zinc-400 dark:text-zinc-500"
            )}
          />
          <output className="min-w-0 flex-1 text-[14px] text-zinc-600 leading-5 dark:text-zinc-300">
            {statusOf(text, count, lastSent)}
          </output>
          <button
            aria-label="Send"
            className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white outline-none transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:opacity-25 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900"
            disabled={!text.trim()}
            onClick={send}
            type="button"
          >
            <ArrowUp aria-hidden="true" className="size-[18px]" />
          </button>
        </div>
      </div>
    </MotionConfig>
  );
}

const details = (count: number) =>
  `${count} private ${count === 1 ? "detail" : "details"}`;

const statusOf = (text: string, count: number, lastSent: number | null) => {
  if (count > 0) {
    return `${details(count)} hidden from the AI`;
  }
  if (lastSent && !text) {
    return `Sent, with ${details(lastSent)} left out`;
  }
  return "Private details get hidden as you type";
};

function Marked({ text, matches }: { text: string; matches: Match[] }) {
  let at = 0;
  const out = matches.map((m) => {
    const before = text.slice(at, m.start);
    at = m.end;
    return (
      <span key={m.start}>
        {before}
        <span data-at={m.start}>{m.value}</span>
      </span>
    );
  });
  return (
    <>
      {out}
      {text.slice(at)}
      {"​"}
    </>
  );
}

/**
 * The cover over one private word. It wipes across the word as soon as it's
 * recognised; a tap lifts it, and the word is then sent as it is.
 */
function Cover({
  match,
  boxes,
  open,
  onToggle,
}: {
  match: Match;
  boxes: Box[];
  open: boolean;
  onToggle: () => void;
}) {
  // The label goes on the longest line of a word that wraps.
  const widest = boxes.reduce(
    (best, box, i) => (box.width > (boxes[best]?.width ?? 0) ? i : best),
    0
  );
  const locked = match.kind === "secret";
  return boxes.map((box, i) => (
    <motion.button
      aria-disabled={locked || undefined}
      aria-hidden={i === widest ? undefined : true}
      aria-label={
        open
          ? `${match.value} is sent as it is. Hide it`
          : `${WORD[match.kind]} hidden from the AI. Show it`
      }
      className="group/cover pointer-events-auto absolute rounded-[9px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:focus-visible:ring-white/70"
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      // biome-ignore lint/suspicious/noArrayIndexKey: the lines of one word, in order
      key={i}
      onClick={locked ? undefined : onToggle}
      style={{
        left: box.x - 1,
        top: box.y + box.height / 2 - 13,
        width: box.width + 2,
        height: 26,
      }}
      tabIndex={i === widest ? 0 : -1}
      type="button"
    >
      <motion.span
        animate={{ clipPath: open ? "inset(0 0 0 100%)" : "inset(0 0% 0 0)" }}
        className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[9px] bg-fuchsia-100 font-medium text-[13px] text-fuchsia-800 transition-colors duration-150 group-hover/cover:bg-fuchsia-200 dark:bg-fuchsia-950 dark:text-fuchsia-200 dark:group-hover/cover:bg-fuchsia-900"
        initial={{ clipPath: "inset(0 100% 0 0)" }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
      >
        {i === widest ? WORD[match.kind] : null}
      </motion.span>
      <span
        className={cn(
          "absolute inset-x-px bottom-0 border-zinc-400 border-b-[1.5px] border-dotted transition-opacity duration-150 dark:border-zinc-500",
          !open && "opacity-0"
        )}
      />
    </motion.button>
  ));
}
