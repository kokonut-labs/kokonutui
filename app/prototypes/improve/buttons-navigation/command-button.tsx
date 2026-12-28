"use client";

/**
 * @author: @dorianbaffier
 * @description: Command Button
 * @version: 3.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * A button that knows its shortcut and keeps it out of the way. Hold ⌘ (Ctrl
 * on a PC) and every one of them on the page shows its keys at once; press
 * the rest of the shortcut and the caps sink and the button is clicked.
 */

import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";

type Modifier = "mod" | "ctrl" | "alt" | "shift";

interface ParsedShortcut {
  modifiers: Modifier[];
  key: string;
}

export interface CommandButtonProps extends ComponentProps<"button"> {
  children?: ReactNode;
  /** Icon in front of the label. */
  icon?: ReactNode;
  /**
   * The shortcut, as `+`-joined parts: `mod` (⌘ on Mac, Ctrl elsewhere),
   * `ctrl`, `alt`, `shift` and one key, e.g. `"mod+k"`, `"shift+n"`, `"c"`.
   */
  shortcut?: string;
  /**
   * Listen for the shortcut on the whole page. Shortcuts without `mod`,
   * `ctrl` or `alt` are ignored while typing in a field.
   */
  global?: boolean;
  /** Show the keys all the time instead of only while ⌘ is held. */
  alwaysShowKeys?: boolean;
}

const APPLE_PLATFORM = /mac|iphone|ipad|ipod/i;
const MODIFIERS = new Set<Modifier>(["mod", "ctrl", "alt", "shift"]);

const parseShortcut = (shortcut: string): ParsedShortcut => {
  const parts = shortcut
    .toLowerCase()
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean);
  const modifiers = parts.filter((part): part is Modifier =>
    MODIFIERS.has(part as Modifier)
  );
  const key = parts.find((part) => !MODIFIERS.has(part as Modifier)) ?? "k";
  return { modifiers, key };
};

const MAC_LABELS: Record<Modifier, string> = {
  mod: "⌘",
  ctrl: "⌃",
  alt: "⌥",
  shift: "⇧",
};
const PC_LABELS: Record<Modifier, string> = {
  mod: "Ctrl",
  ctrl: "Ctrl",
  alt: "Alt",
  shift: "Shift",
};
// aria-keyshortcuts takes KeyboardEvent.key names: Meta, not Command.
const ARIA_KEYS: Record<Modifier, [mac: string, pc: string]> = {
  mod: ["Meta", "Control"],
  ctrl: ["Control", "Control"],
  alt: ["Alt", "Alt"],
  shift: ["Shift", "Shift"],
};

const ariaKey = (key: string) => {
  if (key === "enter") {
    return "Enter";
  }
  if (key === "space") {
    return "Space";
  }
  return key.length === 1 ? key.toUpperCase() : key;
};

const keyLabel = (key: string) => {
  if (key === "enter") {
    return "↵";
  }
  if (key === "space") {
    return "Space";
  }
  return key.length === 1 ? key.toUpperCase() : key;
};

const TYPED_LATIN = /^[a-z0-9]$/;

// Matches by physical key when the typed one can't tell: Option on a Mac
// changes `event.key` (Option+K types "˚"), and a Cyrillic layout has no K.
const isKey = (event: KeyboardEvent, key: string) => {
  const pressed = event.key.toLowerCase();
  if (key === "space") {
    return event.code === "Space";
  }
  if (pressed === key) {
    return true;
  }
  if (!event.altKey && TYPED_LATIN.test(pressed)) {
    return false;
  }
  return (
    event.code === `Key${key.toUpperCase()}` || event.code === `Digit${key}`
  );
};

const isModifierDown = (
  modifier: Modifier,
  event: KeyboardEvent,
  isMac: boolean
) => {
  switch (modifier) {
    case "mod":
      return isMac ? event.metaKey : event.ctrlKey;
    case "ctrl":
      return event.ctrlKey;
    case "alt":
      return event.altKey;
    case "shift":
      return event.shiftKey;
    default:
      return false;
  }
};

const matches = (
  event: KeyboardEvent,
  { modifiers, key }: ParsedShortcut,
  isMac: boolean
) => {
  if (!isKey(event, key)) {
    return false;
  }
  const wanted = {
    meta: modifiers.includes("mod") && isMac,
    ctrl: modifiers.includes("ctrl") || (modifiers.includes("mod") && !isMac),
    alt: modifiers.includes("alt"),
    shift: modifiers.includes("shift"),
  };
  return (
    event.metaKey === wanted.meta &&
    event.ctrlKey === wanted.ctrl &&
    event.altKey === wanted.alt &&
    event.shiftKey === wanted.shift
  );
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT");

/* ------------------------------------------------- every button, together */

/** Held this long (ms), ⌘ means "show me", not the start of ⌘C. */
const REVEAL_DELAY = 180;

/**
 * One listener for the page, however many buttons there are, so they all
 * show their keys on the same frame.
 */
const reveal = {
  shown: false,
  timer: undefined as ReturnType<typeof setTimeout> | undefined,
  listeners: new Set<() => void>(),
  set(shown: boolean) {
    clearTimeout(reveal.timer);
    if (reveal.shown !== shown) {
      reveal.shown = shown;
      for (const listener of reveal.listeners) {
        listener();
      }
    }
  },
  keyDown(event: KeyboardEvent) {
    const isMod = event.key === (readIsMac() ? "Meta" : "Control");
    if (isMod && !event.repeat) {
      clearTimeout(reveal.timer);
      reveal.timer = setTimeout(() => reveal.set(true), REVEAL_DELAY);
    } else if (!(isMod || reveal.shown)) {
      clearTimeout(reveal.timer);
    }
  },
  keyUp(event: KeyboardEvent) {
    if (event.key === "Meta" || event.key === "Control") {
      reveal.set(false);
    }
  },
  hide() {
    reveal.set(false);
  },
  subscribe(listener: () => void) {
    if (reveal.listeners.size === 0) {
      window.addEventListener("keydown", reveal.keyDown);
      window.addEventListener("keyup", reveal.keyUp);
      window.addEventListener("blur", reveal.hide);
    }
    reveal.listeners.add(listener);
    return () => {
      reveal.listeners.delete(listener);
      if (reveal.listeners.size === 0) {
        clearTimeout(reveal.timer);
        reveal.shown = false;
        window.removeEventListener("keydown", reveal.keyDown);
        window.removeEventListener("keyup", reveal.keyUp);
        window.removeEventListener("blur", reveal.hide);
      }
    };
  },
};

let isMacCache: boolean | undefined;
const readIsMac = () => {
  isMacCache ??= APPLE_PLATFORM.test(
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ?? navigator.platform
  );
  return isMacCache;
};
const never = () => () => undefined;
const useIsMac = () => useSyncExternalStore(never, readIsMac, () => true);

const useRevealed = () =>
  useSyncExternalStore(
    reveal.subscribe,
    () => reveal.shown,
    () => false
  );

const CAP = cn(
  "inline-flex h-6 min-w-6 items-center justify-center rounded-[7px] px-1.5 font-medium font-sans text-[12px] leading-none",
  "bg-white text-zinc-900 dark:bg-zinc-700 dark:text-zinc-50",
  // The cap stands 2px above its base. Pressing sinks it onto the base.
  "shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_3px_0_0_var(--color-zinc-300),0_6px_10px_-2px_rgb(0_0_0/0.2)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_3px_0_0_var(--color-zinc-950),0_6px_10px_-2px_rgb(0_0_0/0.5)]",
  "transition-[translate,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
);
const CAP_DOWN =
  "translate-y-0.5 shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_1px_0_0_var(--color-zinc-300)] duration-75 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_1px_0_0_var(--color-zinc-950)]";

/** How long (ms) the wave of caps takes to cross 1000px of page. */
const WAVE = 220;

export default function CommandButton({
  className,
  children = "Search",
  icon,
  shortcut = "mod+k",
  global = true,
  alwaysShowKeys = false,
  ref,
  ...props
}: CommandButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => buttonRef.current as HTMLButtonElement, []);
  const isMac = useIsMac();
  const revealed = useRevealed();
  const [held, setHeld] = useState<{ modifiers: Modifier[]; key: boolean }>({
    modifiers: [],
    key: false,
  });
  const parsed = parseShortcut(shortcut);
  const parsedRef = useRef(parsed);
  parsedRef.current = parsed;

  // The caps come up in a wave across the page, so each one waits its turn.
  const capsRef = useRef<HTMLSpanElement>(null);
  const show = revealed || alwaysShowKeys;
  useEffect(() => {
    const caps = capsRef.current;
    const button = buttonRef.current;
    if (caps && button) {
      const left = button.getBoundingClientRect().left;
      const delay = show ? Math.max(0, left / 1000) * WAVE : 0;
      caps.style.transitionDelay = `${Math.min(delay, WAVE * 1.5)}ms`;
    }
  }, [show]);

  useEffect(() => {
    if (!global) {
      return;
    }
    const sync = (event: KeyboardEvent, isDown: boolean) => {
      const { modifiers, key } = parsedRef.current;
      const next = {
        modifiers: modifiers.filter((m) => isModifierDown(m, event, isMac)),
        key: isDown && isKey(event, key),
      };
      // Every key on the page lands here; only re-render when a cap moves.
      setHeld((current) =>
        current.key === next.key &&
        current.modifiers.join() === next.modifiers.join()
          ? current
          : next
      );
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      const current = parsedRef.current;
      const needsModifier = current.modifiers.some((m) => m !== "shift");
      if (!needsModifier && isTyping(event.target)) {
        return;
      }
      sync(event, true);
      if (matches(event, current, isMac) && !buttonRef.current?.disabled) {
        event.preventDefault();
        if (!event.repeat) {
          buttonRef.current?.click();
        }
      }
    };
    const handleKeyUp = (event: KeyboardEvent) => sync(event, false);
    const release = () =>
      setHeld((current) =>
        current.key || current.modifiers.length > 0
          ? { modifiers: [], key: false }
          : current
      );

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", release);
    };
  }, [global, isMac]);

  const labels = isMac ? MAC_LABELS : PC_LABELS;
  const keyshortcuts = [
    ...parsed.modifiers.map((m) => ARIA_KEYS[m][isMac ? 0 : 1]),
    ariaKey(parsed.key),
  ].join("+");

  return (
    <button
      aria-keyshortcuts={keyshortcuts}
      type="button"
      {...props}
      className={cn(
        "group/command relative inline-flex h-10 select-none items-center gap-2 rounded-xl px-3.5 font-medium text-sm outline-none",
        "bg-white text-zinc-800 shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.05)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]",
        "transition-colors duration-150 ease-out hover:bg-zinc-50 active:bg-zinc-100 dark:active:bg-zinc-700 dark:hover:bg-zinc-800",
        "focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500",
        "disabled:pointer-events-none disabled:opacity-50",
        held.key && "bg-zinc-100 dark:bg-zinc-800",
        className
      )}
      ref={buttonRef}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="flex shrink-0 text-zinc-500 dark:text-zinc-400"
        >
          {icon}
        </span>
      ) : null}
      {children}
      {/* The keys sit on the bottom edge, so nothing moves to make room. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-full z-10 flex justify-center"
      >
        <span
          className={cn(
            "-mt-1.5 flex items-center gap-1 transition-[opacity,translate,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:translate-y-0 motion-reduce:scale-100",
            show
              ? "translate-y-0 scale-100 opacity-100"
              : "-translate-y-2 scale-90 opacity-0 duration-150"
          )}
          ref={capsRef}
        >
          {parsed.modifiers.map((modifier) => (
            <kbd
              className={cn(CAP, held.modifiers.includes(modifier) && CAP_DOWN)}
              key={modifier}
            >
              {labels[modifier]}
            </kbd>
          ))}
          <kbd className={cn(CAP, held.key && CAP_DOWN)}>
            {keyLabel(parsed.key)}
          </kbd>
        </span>
      </span>
    </button>
  );
}

/** A ⌘ to press with the mouse or a finger, for people who don't know yet. */
export function CommandHint({ className, ...props }: ComponentProps<"button">) {
  const isMac = useIsMac();
  const revealed = useRevealed();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-[13px] text-zinc-500 dark:text-zinc-400",
        className
      )}
    >
      Hold
      <button
        type="button"
        {...props}
        aria-label={`Hold to show every shortcut (${isMac ? "Command" : "Control"})`}
        className={cn(
          CAP,
          "relative h-8 min-w-8 touch-none select-none rounded-[9px] px-2 text-[15px] outline-none before:absolute before:-inset-2 before:content-[''] focus-visible:ring-2 focus-visible:ring-zinc-400",
          revealed && CAP_DOWN
        )}
        onBlur={reveal.hide}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            reveal.set(true);
          }
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") {
            reveal.hide();
          }
        }}
        onPointerCancel={reveal.hide}
        onPointerDown={() => reveal.set(true)}
        onPointerLeave={reveal.hide}
        onPointerUp={reveal.hide}
      >
        {isMac ? "⌘" : "Ctrl"}
      </button>
      to see every shortcut
    </span>
  );
}
