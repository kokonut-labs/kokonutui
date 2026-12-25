"use client";

/**
 * @author: @dorianbaffier
 * @description: Email Tag Input
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type Ref,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const SPLIT = /[\s,;]+/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const SEPARATOR = /[._-]+/;

export interface EmailTagInputProps
  extends Omit<ComponentProps<"div">, "onChange" | "defaultValue"> {
  label?: string;
  /** Email addresses. */
  defaultValue?: string[];
  /** Turns an address into a face. Return null for the initial alone. */
  avatarFor?: (email: string) => string | null;
  onValueChange?: (emails: string[]) => void;
  /** Called with every address once they are all valid. */
  onSend?: (emails: string[]) => void;
}

const PEOPLE = [
  "hana.kim@acme.com",
  "noah@acme.com",
  "lucie.martin@acme.com",
  "omar@acme.com",
  "priya@studio.co",
  "tom@studio.co",
];

const nameOf = (email: string) => {
  const [first] = email.split("@")[0].split(SEPARATOR);
  return first.charAt(0).toUpperCase() + first.slice(1);
};

const notionist = (email: string) =>
  `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(nameOf(email))}`;

const TINTS = [
  "#fed7aa",
  "#bae6fd",
  "#ddd6fe",
  "#bbf7d0",
  "#fecdd3",
  "#e4e4e7",
];

/** "Hana, Noah and 4 others" */
function summary(emails: string[]) {
  const names = emails.map(nameOf);
  if (names.length <= 2) {
    return names.join(" and ");
  }
  const rest = names.length - 2;
  return `${names[0]}, ${names[1]} and ${rest} ${rest === 1 ? "other" : "others"}`;
}

/**
 * An invite field. While you edit, everyone is spelled out; when you leave,
 * the tags fold into a stack of faces and one sentence.
 */
export default function EmailTagInput({
  label = "Invite to Launch plan",
  defaultValue = PEOPLE,
  avatarFor = notionist,
  onValueChange,
  onSend,
  className,
  ...props
}: EmailTagInputProps) {
  const [emails, setEmails] = useState(defaultValue);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const [sent, setSent] = useState(false);
  const reduceMotion = Boolean(useReducedMotion());
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const bad = emails.filter((email) => !EMAIL.test(email));
  const folded = !editing && emails.length > 0;

  const save = (next: string[]) => {
    setEmails(next);
    setSent(false);
    onValueChange?.(next);
  };

  const add = (raw: string) => {
    const incoming = raw
      .split(SPLIT)
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);
    save([...new Set([...emails, ...incoming])]);
    setText("");
  };

  // Opens a tag back into text, to fix a typo in place.
  const reopen = (email: string) => {
    save(emails.filter((item) => item !== email));
    setText(email);
    setEditing(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (["Enter", ",", ";", " "].includes(event.key) && text.trim()) {
      event.preventDefault();
      add(text);
    } else if (event.key === "Backspace" && text === "" && emails.length > 0) {
      event.preventDefault();
      reopen(emails.at(-1) as string);
    } else if (event.key === "Escape") {
      event.currentTarget.blur();
    }
  };

  const spring = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", duration: 0.45, bounce: 0.12 } as const);

  let status = `${emails.length} ${emails.length === 1 ? "person" : "people"}`;
  if (bad.length > 0) {
    status = `Check ${bad[0]}`;
  } else if (sent) {
    status = "Invites sent";
  }

  return (
    <div {...props} className={cn("w-full max-w-sm", className)}>
      <label
        className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
        htmlFor={id}
      >
        {label}
      </label>
      {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: the whole field opens it; the input inside takes keyboard focus */}
      <div
        className="relative mt-2.5 min-h-[136px] cursor-text rounded-[22px] border border-zinc-200 bg-white p-3 transition-[border-color,box-shadow] duration-150 focus-within:border-zinc-400 focus-within:ring-4 focus-within:ring-zinc-900/5 dark:border-zinc-800 dark:bg-zinc-900 dark:focus-within:border-zinc-600 dark:focus-within:ring-white/5"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            if (text.trim()) {
              add(text);
            }
            setEditing(false);
          }
        }}
        onMouseDown={(event) => {
          if (event.target !== inputRef.current) {
            event.preventDefault();
            setEditing(true);
            inputRef.current?.focus();
          }
        }}
      >
        <div
          className={cn(
            "flex",
            folded
              ? "h-[108px] flex-nowrap items-start pt-2 pl-1.5"
              : "flex-wrap gap-2"
          )}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {emails.map((email, i) => (
              <Person
                bad={!EMAIL.test(email)}
                email={email}
                face={avatarFor(email)}
                folded={folded}
                index={i}
                key={email}
                onRemove={() => {
                  save(emails.filter((item) => item !== email));
                  inputRef.current?.focus();
                }}
                onReopen={() => reopen(email)}
                spring={spring}
              />
            ))}
          </AnimatePresence>
          <input
            autoCapitalize="off"
            autoComplete="off"
            className={cn(
              "h-9 min-w-32 flex-1 bg-transparent px-1.5 pointer-fine:text-[14px] text-base text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-50 dark:placeholder:text-zinc-400",
              folded && "absolute inset-0 opacity-0"
            )}
            data-1p-ignore
            id={id}
            inputMode="email"
            onChange={(event) => setText(event.target.value)}
            onFocus={() => setEditing(true)}
            onKeyDown={onKeyDown}
            onPaste={(event) => {
              const pasted = event.clipboardData.getData("text").trim();
              if (SPLIT.test(pasted)) {
                event.preventDefault();
                add(pasted);
              }
            }}
            placeholder={emails.length > 0 ? "Add another" : "name@company.com"}
            ref={inputRef}
            spellCheck={false}
            value={text}
          />
        </div>
        <AnimatePresence initial={false}>
          {folded && (
            <motion.p
              animate={{ opacity: 1, y: 0 }}
              className="pointer-events-none absolute right-5 bottom-5 left-5 truncate text-[15px] text-zinc-900 dark:text-zinc-50"
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
              initial={{ opacity: 0, y: reduceMotion ? 0 : 4 }}
              transition={{ duration: 0.2, delay: reduceMotion ? 0 : 0.18 }}
            >
              {summary(emails)}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-3 flex h-10 items-center justify-between gap-3">
        <span
          aria-live="polite"
          className={cn(
            "truncate text-[13px]",
            bad.length > 0
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-500 dark:text-zinc-400"
          )}
        >
          {status}
        </span>
        <button
          aria-disabled={emails.length === 0}
          className={cn(
            "h-10 shrink-0 rounded-xl px-4 font-medium text-[14px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-black",
            emails.length === 0 &&
              "bg-zinc-100 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400",
            emails.length > 0 &&
              (bad.length > 0
                ? "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-50 dark:hover:bg-zinc-700"
                : "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200")
          )}
          onClick={() => {
            if (bad.length > 0) {
              reopen(bad[0]);
            } else if (emails.length > 0) {
              setSent(true);
              onSend?.(emails);
            }
          }}
          type="button"
        >
          {bad.length > 0 ? "Fix address" : "Send invites"}
        </button>
      </div>
    </div>
  );
}

/** The initial stays until the face is really there. */
function Face({ src, tint }: { src: string; tint: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    // biome-ignore lint/performance/noImgElement: a small remote SVG face
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: onLoad only
    <img
      alt=""
      className={cn("absolute inset-0 size-full", !loaded && "opacity-0")}
      height={44}
      onLoad={() => setLoaded(true)}
      ref={(el) => {
        // It may have loaded before React was there to hear about it.
        if (el?.complete && el.naturalWidth > 0) {
          setLoaded(true);
        }
      }}
      src={src}
      style={{ backgroundColor: tint }}
      width={44}
    />
  );
}

function Person({
  email,
  face,
  bad,
  index,
  folded,
  spring,
  onRemove,
  onReopen,
  ref,
}: {
  email: string;
  face: string | null;
  bad: boolean;
  index: number;
  folded: boolean;
  spring: object;
  onRemove: () => void;
  onReopen: () => void;
  ref?: Ref<HTMLSpanElement>;
}) {
  return (
    <motion.span
      animate={{ opacity: 1 }}
      className={cn(
        "relative flex items-center",
        folded
          ? "-mr-2.5 rounded-full"
          : cn(
              "h-9 gap-2 pr-1 pl-1",
              bad
                ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
                : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
            )
      )}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      initial={{ opacity: 0 }}
      layout
      ref={ref}
      style={{ borderRadius: 18, zIndex: 20 - index }}
      transition={{ layout: spring, opacity: { duration: 0.15 } }}
    >
      <motion.span
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-medium text-zinc-800",
          folded
            ? "size-11 text-[17px] ring-[3px] ring-white dark:ring-zinc-900"
            : "size-7 text-xs"
        )}
        layout
        style={{
          backgroundColor: bad ? "#fecaca" : TINTS[index % TINTS.length],
          borderRadius: 999,
        }}
        transition={{ layout: spring }}
      >
        {bad ? "!" : nameOf(email).charAt(0)}
        {!bad && face && <Face src={face} tint={TINTS[index % TINTS.length]} />}
      </motion.span>
      {!folded && (
        <motion.span
          animate={{ opacity: 1 }}
          className="flex items-center gap-0.5"
          initial={{ opacity: 0 }}
          layout="position"
          transition={{
            layout: spring,
            opacity: { duration: 0.2, delay: 0.08 },
          }}
        >
          <button
            className="rounded font-medium text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
            onClick={onReopen}
            title={email}
            type="button"
          >
            {bad ? email : nameOf(email)}
          </button>
          <button
            aria-label={`Remove ${email}`}
            className="relative flex size-7 items-center justify-center rounded-full opacity-60 outline-none transition-opacity duration-150 after:absolute after:-inset-1 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-zinc-400"
            onClick={onRemove}
            type="button"
          >
            <X aria-hidden className="size-3.5" />
          </button>
        </motion.span>
      )}
    </motion.span>
  );
}
