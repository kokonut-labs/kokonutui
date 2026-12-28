"use client";

/**
 * @author: @dorianbaffier
 * @description: AI Autocomplete
 * @version: 1.1.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** One way the text could go on, several, or none. */
export type Suggestion = string | string[] | null;

/**
 * `inline` shows a Tab hint at the end of the sentence, `keys` a row of keys
 * with room for an action, and colours the words you accept.
 */
export type AIAutocompleteVariant = "inline" | "keys";

export interface AIAutocompleteProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /**
   * Returns how the text could go on, or null for no suggestion. Return a
   * list and ↓ goes through it. Called once typing pauses, only while the
   * caret is at the end. Demo completer when omitted.
   */
  suggest?: (text: string) => Suggestion | Promise<Suggestion>;
  /** How long typing has to pause before asking for a suggestion, in ms. */
  delay?: number;
  placeholder?: string;
  /** Accessible name for the text box. */
  label?: string;
  /** Sits at the end of the row under the text, e.g. a Send button. */
  action?: ReactNode;
  /** How it looks. Defaults to `inline`. */
  variant?: AIAutocompleteVariant;
  className?: string;
}

const WORD = /^\s*\S+\s?/;
const WORDS = /\s*\S+\s*/g;
const UP_DOWN = /^Arrow(?:Up|Down)$/;
/** How long accepted words keep their colour, in ms. */
const GLOW_MS = 1500;

/** The next word of a suggestion, with the space around it. */
function nextWord(ghost: string) {
  return ghost.match(WORD)?.[0] ?? ghost;
}

const toList = (result: Suggestion) =>
  (Array.isArray(result) ? result : [result]).filter(
    (text): text is string => !!text
  );

const longest = (options: string[]) =>
  options.reduce((a, b) => (b.length > a.length ? b : a), "");

/** Words just accepted, and where in the text they start. */
interface Taken {
  id: number;
  at: number;
  text: string;
}

/**
 * A text box that offers how your sentence could go, in grey after the
 * caret. Tab takes all of it, → takes one word, ↓ offers another version,
 * Esc waves it off, and typing the same letters keeps it.
 */
export function AIAutocomplete({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  suggest = demoSuggest,
  delay = 400,
  placeholder = "Start writing…",
  label = "Message",
  action,
  variant = "inline",
  className,
}: AIAutocompleteProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = valueProp ?? ownValue;
  const [options, setOptions] = useState<string[]>([]);
  const [picked, setPicked] = useState(0);
  const ghost = options[picked] ?? "";
  // Bumped for each new suggestion so its words fade in once, not on every
  // keystroke that types through them.
  const [batch, setBatch] = useState(0);
  const [atEnd, setAtEnd] = useState(true);
  // Announced once per suggestion, not again as typing eats into it.
  const [spoken, setSpoken] = useState("");
  const [taken, setTaken] = useState<Taken[]>([]);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const request = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The last value this component produced, to tell a parent's change apart.
  const lastSet = useRef(value);
  const setValue = useCallback(
    (next: string) => {
      lastSet.current = next;
      setOwnValue(next);
      onValueChange?.(next);
    },
    [onValueChange]
  );

  const show = useCallback((list: string[], index: number) => {
    setOptions(list);
    setPicked(index);
    setBatch((b) => b + 1);
    const more = list.length > 1 ? ` ${index + 1} of ${list.length}.` : "";
    setSpoken(`Suggestion: ${list[index]}.${more} Press Tab to accept.`);
  }, []);

  const ask = useCallback(
    (text: string) => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
      const id = ++request.current;
      timer.current = setTimeout(async () => {
        if (!text.trim()) {
          return;
        }
        // A failed suggestion just means no suggestion.
        const list = await Promise.resolve()
          .then(() => suggest(text))
          .then(toList)
          .catch(() => []);
        // A reply to text that has since changed is thrown away.
        if (id === request.current && list.length > 0) {
          show(list, 0);
        }
      }, delay);
    },
    [suggest, delay, show]
  );

  // Whether the starting text has had its suggestion. Strict Mode mounts
  // twice and the cleanup drops the first ask, so it asks again.
  const asked = useRef(false);
  useEffect(
    () => () => {
      asked.current = false;
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    []
  );

  // A parent that clears or replaces the text (after sending, say) drops the
  // suggestion for the old text instead of showing it after the new one.
  useEffect(() => {
    if (value !== lastSet.current) {
      lastSet.current = value;
      request.current++;
      setOptions([]);
      setTaken([]);
    }
  }, [value]);

  // The first suggestion for the starting text, once it's on screen.
  useEffect(() => {
    if (!asked.current) {
      asked.current = true;
      ask(value);
    }
  }, [ask, value]);

  // Accepted words are ink like the rest once their colour has run out.
  useEffect(() => {
    if (taken.length === 0) {
      return;
    }
    const done = setTimeout(() => setTaken([]), GLOW_MS);
    return () => clearTimeout(done);
  }, [taken]);

  const caretAtEnd = () => {
    const area = areaRef.current;
    return (
      !!area &&
      area.selectionStart === area.selectionEnd &&
      area.selectionEnd === area.value.length
    );
  };

  /** Keeps the versions that go on with these letters, minus the letters. */
  const eat = (letters: string) => {
    const left = options
      .map((option, i) => ({ option, i }))
      .filter(({ option }) => option.startsWith(letters));
    setPicked(
      Math.max(
        0,
        left.findIndex(({ i }) => i === picked)
      )
    );
    setOptions(left.map(({ option }) => option.slice(letters.length)));
  };

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value;
    const added = next.startsWith(value) ? next.slice(value.length) : null;
    setValue(next);
    const end = caretAtEnd();
    setAtEnd(end);
    if (added === null || !end) {
      setTaken([]);
    }
    // Typing what the suggestion says eats into it rather than replacing it.
    if (end && added && ghost.startsWith(added)) {
      eat(added);
      if (added === ghost) {
        ask(next);
      }
      return;
    }
    request.current++;
    setOptions([]);
    if (end) {
      ask(next);
    }
  };

  const accept = (part: string) => {
    const next = value + part;
    if (variant === "keys") {
      setTaken((all) => [...all, { id: batch, at: value.length, text: part }]);
    }
    setValue(next);
    eat(part);
    requestAnimationFrame(() => {
      const area = areaRef.current;
      if (area) {
        area.focus();
        area.setSelectionRange(next.length, next.length);
      }
    });
    if (part.length >= ghost.length) {
      ask(next);
    }
  };

  const showGhost = ghost.length > 0 && atEnd;
  const several = showGhost && options.length > 1;

  const turn = (by: number) =>
    show(options, (picked + by + options.length) % options.length);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const { metaKey, ctrlKey, altKey, shiftKey } = event;
    const held = metaKey || ctrlKey || altKey || shiftKey;
    if (!showGhost || held || event.nativeEvent.isComposing) {
      return;
    }
    // Up only undoes a Down. From the first version it moves the caret.
    const canTurn = several && (event.key === "ArrowDown" || picked > 0);
    if (event.key === "Tab") {
      accept(ghost);
    } else if (event.key === "ArrowRight" && caretAtEnd()) {
      accept(nextWord(ghost));
    } else if (UP_DOWN.test(event.key) && canTurn && caretAtEnd()) {
      turn(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Escape") {
      request.current++;
      setOptions([]);
    } else {
      return;
    }
    event.preventDefault();
  };

  // Moving the caret off the end hides the suggestion; back at the end, it
  // returns. Clicks and arrow keys both land here.
  const onSelect = () => setAtEnd(caretAtEnd());

  const pad = variant === "keys" ? "px-5 py-4" : "px-4 py-3";

  return (
    <div className={cn("w-full", className)}>
      <div className="relative">
        {/* The mirrors: the same text, laid out as in the text box. One has
            the longest version, unseen, so going through them never changes
            the height. The other draws the suggestion after the text. */}
        <div aria-hidden="true" className="pointer-events-none grid">
          <Mirror
            className={cn(
              pad,
              "invisible",
              variant === "keys" ? "min-h-44" : "min-h-32"
            )}
          >
            {value || "​"}
            {atEnd ? longest(options) : ""}
            {value.endsWith("\n") && "​"}
          </Mirror>
          <Mirror className={pad}>
            <span className="invisible">{value || "​"}</span>
            {value.endsWith("\n") && "​"}
            {showGhost && (
              <Ghost
                at={picked}
                key={batch}
                text={ghost}
                total={options.length}
                variant={variant}
              />
            )}
          </Mirror>
        </div>
        <textarea
          aria-label={label}
          className={cn(
            "absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent text-[15px] text-zinc-900 leading-6 outline-none placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500 [@media(pointer:coarse)]:text-base",
            pad,
            variant === "keys"
              ? "caret-emerald-600 dark:caret-emerald-400"
              : "caret-zinc-900 dark:caret-zinc-100"
          )}
          onChange={onChange}
          onFocus={onSelect}
          onKeyDown={onKeyDown}
          onSelect={onSelect}
          placeholder={placeholder}
          ref={areaRef}
          spellCheck={false}
          value={value}
        />
        {/* Accepted words, in colour over the ink, on their way out. */}
        {taken.length > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <Mirror className={pad}>
              <Inked taken={taken} value={value} />
            </Mirror>
          </div>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {showGhost ? spoken : ""}
      </p>
      <style href="ai-autocomplete-2" precedence="default">{`
        .ai-autocomplete-word {
          animation: ai-autocomplete-in 220ms cubic-bezier(0.23, 1, 0.32, 1) both;
        }
        .ai-autocomplete-taken {
          animation: ai-autocomplete-out 760ms cubic-bezier(0.4, 0, 0.6, 1) both;
        }
        @keyframes ai-autocomplete-in {
          from { opacity: 0; filter: blur(3px); }
        }
        @keyframes ai-autocomplete-out {
          to { opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ai-autocomplete-word { animation-duration: 1ms; }
        }
      `}</style>
      <div
        className={cn(
          "flex items-center gap-3 px-3 pb-3",
          variant === "keys" && "min-h-[60px]"
        )}
      >
        <Keys
          onAccept={() => accept(ghost)}
          onNext={() => turn(1)}
          onWord={() => accept(nextWord(ghost))}
          several={options.length > 1}
          variant={variant}
          visible={showGhost}
        />
        {action}
      </div>
    </div>
  );
}

function Mirror({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "min-w-0 whitespace-pre-wrap break-words text-[15px] leading-6 [grid-area:1/1] [@media(pointer:coarse)]:text-base",
        className
      )}
    >
      {children}
    </div>
  );
}

/** The suggestion, its words arriving in order, then a hint. */
function Ghost({
  text,
  at,
  total,
  variant,
}: {
  text: string;
  at: number;
  total: number;
  variant: AIAutocompleteVariant;
}) {
  const words = text.match(WORDS) ?? [];
  return (
    <span className="text-zinc-500 dark:text-zinc-400">
      {words.map((word, i) => {
        const last = i === words.length - 1;
        return (
          <span
            // The hint stays on the line of the last word.
            className={cn("ai-autocomplete-word", last && "whitespace-pre")}
            // biome-ignore lint/suspicious/noArrayIndexKey: words of one suggestion, in order
            key={i}
            style={{ animationDelay: `${Math.min(i, 14) * 22}ms` }}
          >
            {last ? word.trimEnd() : word}
            {last && variant === "inline" && (
              <kbd className="ml-1.5 inline-flex h-5 translate-y-[-1px] items-center rounded border border-zinc-200 px-1 align-middle font-sans text-[10px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                Tab
              </kbd>
            )}
            {last && variant === "keys" && total > 1 && (
              <span className="ml-2 inline-flex translate-y-[-2px] gap-[3px] align-middle">
                {Array.from({ length: total }, (_, dot) => (
                  <span
                    className={cn(
                      "size-[5px] rounded-full",
                      dot === at
                        ? "bg-emerald-600 dark:bg-emerald-400"
                        : "bg-zinc-300 dark:bg-zinc-600"
                    )}
                    // biome-ignore lint/suspicious/noArrayIndexKey: one dot per version
                    key={dot}
                  />
                ))}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** The accepted words in place, the rest of the text only taking up room. */
function Inked({ value, taken }: { value: string; taken: Taken[] }) {
  let from = 0;
  return taken.map(({ id, at, text }) => {
    const before = value.slice(from, at);
    from = at + text.length;
    return (
      <span key={`${id}-${at}`}>
        <span className="invisible">{before}</span>
        {(text.match(WORDS) ?? []).map((word, i) => (
          <span
            className="ai-autocomplete-taken text-emerald-600 dark:text-emerald-400"
            // biome-ignore lint/suspicious/noArrayIndexKey: words of one text, in order
            key={i}
            style={{ animationDelay: `${120 + Math.min(i, 16) * 34}ms` }}
          >
            {word}
          </span>
        ))}
      </span>
    );
  });
}

const KEY: Record<AIAutocompleteVariant, string> = {
  inline:
    "px-1.5 py-1 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100",
  keys: "h-9 px-2 text-[13px] text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 active:bg-zinc-200 dark:text-zinc-400 dark:active:bg-white/[0.12] dark:hover:bg-white/[0.08] dark:hover:text-zinc-100",
};
const CAP: Record<AIAutocompleteVariant, string> = {
  inline:
    "rounded border border-zinc-200 px-1 text-[10px] dark:border-zinc-800",
  keys: "flex h-5 min-w-5 items-center justify-center rounded-md bg-white px-1 text-[11px] text-zinc-600 shadow-[0_0_0_1px_rgb(0_0_0/0.09),0_1px_1px_rgb(0_0_0/0.06)] dark:bg-white/[0.07] dark:text-zinc-300 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
};

/** The keys, which are also what to press on a phone without them. */
function Keys({
  visible,
  several,
  variant,
  onAccept,
  onWord,
  onNext,
}: {
  visible: boolean;
  several: boolean;
  variant: AIAutocompleteVariant;
  onAccept: () => void;
  onWord: () => void;
  onNext: () => void;
}) {
  const keys = [
    { cap: "Tab", name: "Accept", run: onAccept, on: visible },
    { cap: "→", name: "Word", run: onWord, on: visible },
    { cap: "↓", name: "Another", run: onNext, on: visible && several },
  ];
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center",
        variant === "inline" && "gap-1"
      )}
    >
      {keys.map(({ cap, name, run, on }) => (
        <button
          aria-hidden={!on}
          className={cn(
            "flex items-center gap-1.5 rounded-full transition-[background-color,color,opacity] duration-150",
            KEY[variant],
            !on && "pointer-events-none opacity-0",
            // A phone has room for two, and rarely an arrow key.
            variant === "keys" && name === "Word" && "max-sm:hidden",
            // Last, so it leaves no gap when there is one version.
            variant === "inline" && name === "Another" && "order-last"
          )}
          key={name}
          onClick={run}
          // Keeps focus (and the caret) in the text box.
          onMouseDown={(event) => event.preventDefault()}
          tabIndex={-1}
          type="button"
        >
          <kbd className={cn("font-sans", CAP[variant])}>{cap}</kbd>
          {name}
        </button>
      ))}
      {variant === "inline" && (
        <span
          className={cn(
            "ml-1 text-xs text-zinc-500 transition-opacity duration-150 max-sm:hidden dark:text-zinc-400",
            !visible && "opacity-0"
          )}
        >
          <kbd className={cn("font-sans", CAP.inline)}>Esc</kbd> Dismiss
        </span>
      )}
    </div>
  );
}

// What the demo completer knows: after this, any of these. A real app would
// call a model here.
const THANKS = "Thanks for the heads-up. ";
const YES = "Thursday at 3 works for me, and I'll bring the new deck. ";
const NO = "Thursday is full on my side. Could we do Friday morning instead? ";
const MAYBE = "Let me check with Jonas first, you'll have an answer by noon. ";
const DECK = "I'll share it the night before so everyone can read it. ";
const NUMBERS = "Could you invite Jonas too? He has the latest numbers. ";
const TEN = "Ten would be ideal, eleven is fine too. ";
const NEXT: [string, string[]][] = [
  ["Hi Maya,\n\n", [THANKS, "Good idea, more time will help. "]],
  [THANKS, [YES, NO, MAYBE]],
  ["more time will help. ", [YES, NO, MAYBE]],
  [YES, [DECK, NUMBERS]],
  [NO, [TEN, "If not, Thursday after 5 could work. "]],
  [MAYBE, ["If it's a yes, I'll bring the new deck. "]],
  [DECK, ["\n\nBest,\nSam", "See you Thursday!\n\nSam"]],
  [NUMBERS, ["\n\nBest,\nSam", "See you Thursday!\n\nSam"]],
  [TEN, ["\n\nBest,\nSam", "Thanks for being flexible!\n\nSam"]],
  ["after 5 could work. ", ["\n\nBest,\nSam"]],
  ["bring the new deck. ", ["\n\nBest,\nSam"]],
];

function demoSuggest(text: string): Promise<Suggestion> {
  // The last line it knows, then whatever of the next one is typed already.
  const known = NEXT.map(([line, options]) => {
    const at = text.lastIndexOf(line);
    return { at: at < 0 ? -1 : at + line.length, options };
  }).sort((a, b) => b.at - a.at)[0];
  const typed = text.slice(known.at).toLowerCase();
  const options =
    known.at < 0
      ? []
      : known.options
          .filter((option) => option.toLowerCase().startsWith(typed))
          .map((option) => option.slice(typed.length))
          .filter(Boolean);
  return new Promise((resolve) => {
    setTimeout(() => resolve(options), 160 + Math.random() * 160);
  });
}

/** An email reply with an assistant finishing your sentences. */
export interface AIAutocompleteDemoProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** How it looks. Defaults to `inline`. */
  variant?: AIAutocompleteVariant;
  className?: string;
}

const REPLY = `Hi Maya,\n\n${THANKS}`;

export default function AIAutocompleteDemo({
  variant = "inline",
  ...props
}: AIAutocompleteDemoProps) {
  return variant === "keys" ? (
    <KeysDemo {...props} />
  ) : (
    <InlineDemo {...props} />
  );
}

function InlineDemo({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950",
        className
      )}
    >
      <div className="divide-y divide-zinc-100 border-zinc-200 border-b text-sm dark:divide-zinc-900 dark:border-zinc-800">
        <p className="flex gap-3 px-4 py-2.5">
          <span className="w-14 text-zinc-500 dark:text-zinc-400">To</span>
          <span className="text-zinc-900 dark:text-zinc-100">Maya Chen</span>
        </p>
        <p className="flex gap-3 px-4 py-2.5">
          <span className="w-14 text-zinc-500 dark:text-zinc-400">Subject</span>
          <span className="truncate text-zinc-900 dark:text-zinc-100">
            Re: Launch review
          </span>
        </p>
      </div>
      <AIAutocomplete defaultValue={REPLY} label="Reply to Maya" />
    </div>
  );
}

function KeysDemo({ className, ...props }: ComponentProps<"div">) {
  const [sent, setSent] = useState(false);
  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-lg overflow-hidden rounded-[28px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
    >
      <div className="flex gap-3 px-5 pt-5 pb-4">
        {/* A Notionists face by Zoish (CC0), drawn by DiceBear. */}
        <span
          aria-hidden="true"
          className="size-10 shrink-0 rounded-full bg-[#dfe8e1] bg-center bg-cover"
          style={{
            backgroundImage:
              'url("https://api.dicebear.com/9.x/notionists/png?seed=Maya&size=96&backgroundColor=dfe8e1")',
          }}
        />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline justify-between gap-3">
            <span className="truncate font-medium text-[15px] text-zinc-900 leading-5 dark:text-zinc-100">
              Maya Chen
            </span>
            <span className="shrink-0 text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
              10:42
            </span>
          </p>
          <p className="mt-1 text-pretty text-[14px] text-zinc-600 leading-5 dark:text-zinc-400">
            Can we move the launch review to Thursday at 3? The deck needs one
            more day.
          </p>
        </div>
      </div>
      <div className="mx-5 h-px bg-black/[0.06] dark:bg-white/[0.08]" />
      <AIAutocomplete
        action={
          <button
            className={cn(
              "h-9 shrink-0 rounded-full px-4 font-medium text-[13px] outline-none transition-colors duration-150",
              "focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900",
              sent
                ? "bg-zinc-100 text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300"
                : "bg-zinc-900 text-white hover:bg-zinc-700 active:bg-zinc-600 dark:bg-white dark:text-zinc-900 dark:active:bg-zinc-300 dark:hover:bg-zinc-200"
            )}
            onClick={() => setSent(true)}
            type="button"
          >
            {sent ? "Sent" : "Send"}
          </button>
        }
        defaultValue={REPLY}
        label="Reply to Maya"
        onValueChange={() => setSent(false)}
        variant="keys"
      />
    </div>
  );
}
