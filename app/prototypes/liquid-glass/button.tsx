"use client";

import {
  Check,
  Download,
  Link2,
  Mail,
  MessageCircle,
  Share,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Glass } from "./glass";

const ACTIONS = [
  { id: "copy", label: "Copy link", done: "Copied", icon: Link2 },
  { id: "email", label: "Email", done: "Sent", icon: Mail },
  { id: "message", label: "Message", done: "Sent", icon: MessageCircle },
  { id: "save", label: "Save photo", done: "Saved", icon: Download },
];

const CLOSED = { width: 124, height: 48 };
const ROW = 44;
const OPEN = { width: 212, height: ROW * ACTIONS.length + 12 };

/** A glass button that grows into its own menu, then shrinks to the answer. */
export function GlassButton() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const byKeyboard = useRef(false);
  const returnFocus = useRef(false);
  const menu = useId();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) {
      // The trigger can only take focus once it is back on screen.
      if (returnFocus.current) {
        returnFocus.current = false;
        trigger.current?.focus({ preventScroll: true });
      }
      return;
    }
    // From the keyboard, land on the first row. From a click, on the menu, so
    // Escape and the arrows work without lighting up a row.
    const first = byKeyboard.current ? rows.current[0] : list.current;
    first?.focus({ preventScroll: true });
    const outside = (event: globalThis.PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useEffect(() => {
    if (!done) {
      return;
    }
    const timer = setTimeout(() => setDone(null), 1600);
    return () => clearTimeout(timer);
  }, [done]);

  const close = () => {
    returnFocus.current = true;
    setOpen(false);
  };

  const handleKeys = (event: KeyboardEvent) => {
    if (!open) {
      return;
    }
    const at = rows.current.indexOf(
      document.activeElement as HTMLButtonElement
    );
    const last = ACTIONS.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: at >= last ? 0 : at + 1,
      ArrowUp: at <= 0 ? last : at - 1,
      Home: 0,
      End: last,
    };
    if (event.key === "Escape") {
      close();
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (Object.hasOwn(moves, event.key)) {
      event.preventDefault();
      rows.current[moves[event.key]]?.focus();
    }
  };

  const spring = reduce
    ? { duration: 0 }
    : ({ type: "spring", visualDuration: 0.32, bounce: 0.28 } as const);
  const show = (visible: boolean) => ({
    opacity: visible ? 1 : 0,
    filter: visible ? "blur(0px)" : "blur(5px)",
  });

  return (
    <div className="relative h-[480px] w-full max-w-[380px] overflow-hidden rounded-[32px] bg-neutral-300 dark:bg-neutral-800">
      <Image
        alt="A turquoise pool below green mountains"
        className="object-cover"
        fill
        priority
        sizes="380px"
        src="https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=900&h=1130&fit=crop&q=80"
      />
      <Glass
        animate={open ? OPEN : CLOSED}
        depth={30}
        initial={false}
        onKeyDown={handleKeys}
        radius={24}
        ref={root}
        style={{ position: "absolute", left: "50%", x: "-50%", bottom: 28 }}
        transition={spring}
      >
        <motion.button
          animate={show(!open)}
          aria-controls={menu}
          aria-expanded={open}
          aria-haspopup="menu"
          className="absolute inset-0 flex cursor-pointer items-center justify-center gap-2 rounded-[inherit] font-medium text-[15px] focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-inset"
          inert={open}
          initial={false}
          onClick={(event) => {
            byKeyboard.current = event.detail === 0;
            setOpen(true);
          }}
          ref={trigger}
          transition={{ duration: open ? 0.1 : 0.22, delay: open ? 0 : 0.08 }}
          type="button"
        >
          {done ? (
            <Check aria-hidden="true" className="size-[18px]" />
          ) : (
            <Share aria-hidden="true" className="size-[18px]" />
          )}
          <span aria-live="polite">{done ?? "Share"}</span>
        </motion.button>

        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
          <motion.div
            animate={show(open)}
            aria-label="Share"
            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 outline-hidden"
            id={menu}
            inert={!open}
            initial={false}
            ref={list}
            role="menu"
            style={{
              width: OPEN.width - 12,
              pointerEvents: open ? "auto" : "none",
            }}
            tabIndex={-1}
            transition={{ duration: open ? 0.22 : 0.1, delay: open ? 0.06 : 0 }}
          >
            {ACTIONS.map(({ id, label, done: answer, icon: Icon }, i) => (
              <button
                className="flex w-full cursor-pointer items-center gap-3 rounded-[18px] px-3.5 font-medium text-[15px] outline-hidden transition-colors duration-100 hover:bg-black/[0.08] focus-visible:bg-black/[0.08] dark:focus-visible:bg-white/[0.14] dark:hover:bg-white/[0.14]"
                key={id}
                onClick={() => {
                  setDone(answer);
                  close();
                }}
                ref={(element) => {
                  rows.current[i] = element;
                }}
                role="menuitem"
                style={{ height: ROW }}
                tabIndex={-1}
                type="button"
              >
                <Icon aria-hidden="true" className="size-[18px]" />
                {label}
              </button>
            ))}
          </motion.div>
        </div>
      </Glass>
    </div>
  );
}
