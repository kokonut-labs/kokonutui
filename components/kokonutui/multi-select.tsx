"use client";

/**
 * @author: @dorianbaffier
 * @description: Multi Select
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Combobox } from "@base-ui/react/combobox";
import { Check, Mail, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const face = (name: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5`;

export interface Person {
  value: string;
  label: string;
  /** Second line, such as an email. */
  detail?: string;
  /** Photo address. Initials show without one. */
  image?: string;
  /** Typed in by hand rather than picked from the list. */
  invited?: boolean;
}

export interface MultiSelectProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  placeholder?: string;
  people?: Person[];
  value?: Person[];
  defaultValue?: Person[];
  /** People invited by email come with `invited: true`. */
  onValueChange?: (people: Person[]) => void;
  /** Name of the field in a form. Sends one `value` per person. */
  name?: string;
}

const DEMO_PEOPLE: Person[] = [
  {
    value: "mina",
    label: "Mina Park",
    detail: "mina@northwind.co",
    image: face("Mina Park"),
  },
  {
    value: "theo",
    label: "Theo Laurent",
    detail: "theo@northwind.co",
    image: face("Theo Laurent"),
  },
  {
    value: "ananya",
    label: "Ananya Rao",
    detail: "ananya@northwind.co",
    image: face("Ananya Rao"),
  },
  {
    value: "jonas",
    label: "Jonas Lindqvist",
    detail: "jonas@northwind.co",
    image: face("Jonas Lindqvist"),
  },
  {
    value: "sofia",
    label: "Sofia Marchetti",
    detail: "sofia@northwind.co",
    image: face("Sofia Marchetti"),
  },
  {
    value: "kwame",
    label: "Kwame Mensah",
    detail: "kwame@northwind.co",
    image: face("Kwame Mensah"),
  },
  {
    value: "hana",
    label: "Hana Sato",
    detail: "hana@northwind.co",
    image: face("Hana Sato"),
  },
];

const DEMO_PICKED = [DEMO_PEOPLE[1]];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EASE = [0.32, 0.72, 0, 1] as const;

function Face({ person, className }: { person: Person; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 font-medium text-[11px] text-zinc-600 dark:bg-zinc-700 dark:text-zinc-200",
        className
      )}
    >
      {person.invited ? (
        <Mail className="size-[46%]" />
      ) : (
        <>
          {person.label
            .split(" ")
            .slice(0, 2)
            .map((part) => part[0])
            .join("")}
          {person.image ? (
            <span
              className="absolute inset-0 bg-cover"
              style={{ backgroundImage: `url("${person.image}")` }}
            />
          ) : null}
        </>
      )}
    </span>
  );
}

/**
 * Pick several people. The face flies from its row into the field; an address
 * that isn't on the list becomes an invite. Backspace marks the last person
 * first and removes them on the second press.
 */
export default function MultiSelect({
  label = "Share with",
  placeholder = "Name or email",
  people = DEMO_PEOPLE,
  value: controlled,
  defaultValue = DEMO_PICKED,
  onValueChange,
  name,
  className,
  ...props
}: MultiSelectProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const [query, setQuery] = useState("");
  const [armed, setArmed] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  /** Where each picked face was in the list, so its chip can start there. */
  const origins = useRef(new Map<string, DOMRect>());

  const typed = query.trim().toLowerCase();
  const known = people.some((p) => p.detail?.toLowerCase() === typed);
  const extras = value.filter((p) => p.invited);
  const items: Person[] = [...people, ...extras];
  if (EMAIL.test(typed) && !known && !extras.some((p) => p.value === typed)) {
    items.push({ value: typed, label: typed, invited: true });
  }

  const change = (next: Person[]) => {
    for (const person of next) {
      if (!value.some((p) => p.value === person.value)) {
        const row = list.current?.querySelector(
          `[data-face="${CSS.escape(person.value)}"]`
        );
        if (row) {
          origins.current.set(person.value, row.getBoundingClientRect());
        }
      }
    }
    setArmed(false);
    setInner(next);
    onValueChange?.(next);
  };

  const onKeyDown = (
    event: KeyboardEvent<HTMLInputElement> & {
      preventBaseUIHandler?: () => void;
    }
  ) => {
    if (event.key === "Backspace" && query === "" && value.length > 0) {
      event.preventBaseUIHandler?.();
      event.preventDefault();
      if (armed) {
        change(value.slice(0, -1));
      } else if (!event.repeat) {
        setArmed(true);
      }
    } else if (armed) {
      setArmed(false);
    }
  };

  return (
    <div {...props} className={cn("w-full max-w-[380px]", className)}>
      <Combobox.Root
        autoHighlight
        filter={(person: Person, q: string) => {
          const needle = q.trim().toLowerCase();
          return (
            person.label.toLowerCase().includes(needle) ||
            Boolean(person.detail?.toLowerCase().includes(needle))
          );
        }}
        inputValue={query}
        isItemEqualToValue={(a: Person, b: Person) => a.value === b.value}
        items={items}
        multiple
        name={name}
        onInputValueChange={setQuery}
        onValueChange={change}
        value={value}
      >
        <label
          className="mb-2 block font-medium text-[13px] text-zinc-600 dark:text-zinc-400"
          htmlFor={id}
        >
          {label}
        </label>
        <Combobox.InputGroup
          className="flex min-h-12 w-full cursor-text rounded-2xl bg-white p-2 ring-1 ring-black/[0.12] transition-shadow duration-150 focus-within:ring-2 focus-within:ring-zinc-900 dark:bg-zinc-900 dark:ring-white/[0.14] dark:focus-within:ring-zinc-100"
          ref={field}
        >
          <Combobox.Chips className="flex w-full flex-wrap items-center gap-1.5">
            {value.map((person, i) => {
              const marked = armed && i === value.length - 1;
              return (
                <Combobox.Chip
                  aria-label={person.label}
                  className={cn(
                    "group/chip flex h-8 max-w-full items-center gap-1.5 rounded-full pr-1 pl-1 text-[14px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100",
                    marked
                      ? "bg-red-600 text-white"
                      : "bg-zinc-100 text-zinc-900 dark:bg-white/[0.09] dark:text-zinc-50"
                  )}
                  key={person.value}
                >
                  <ChipFace
                    origin={origins.current.get(person.value)}
                    person={person}
                    still={Boolean(reduced)}
                  />
                  <motion.span
                    animate={{ opacity: 1 }}
                    className="truncate"
                    initial={
                      origins.current.has(person.value) ? { opacity: 0 } : false
                    }
                    transition={{ duration: 0.2, delay: 0.08 }}
                  >
                    {person.label}
                  </motion.span>
                  <Combobox.ChipRemove
                    aria-label={`Remove ${person.label}`}
                    className={cn(
                      "relative flex size-6 shrink-0 items-center justify-center rounded-full outline-none transition-colors duration-150 after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100",
                      marked
                        ? "text-white"
                        : "text-zinc-600 hover:bg-black/[0.07] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-50"
                    )}
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </Combobox.ChipRemove>
                </Combobox.Chip>
              );
            })}
            <Combobox.Input
              autoComplete="off"
              className="h-8 min-w-12 max-w-full flex-auto bg-transparent px-1.5 pointer-fine:text-[14px] text-base text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-50 dark:placeholder:text-zinc-400"
              id={id}
              onBlur={() => setArmed(false)}
              onKeyDown={onKeyDown}
              placeholder={value.length ? "" : placeholder}
              // As wide as what's typed, so a long address wraps to its own line.
              size={Math.max(4, query.length + 1)}
              spellCheck={false}
            />
          </Combobox.Chips>
        </Combobox.InputGroup>
        <Combobox.Portal>
          <Combobox.Positioner
            anchor={field}
            className="z-50 outline-none"
            sideOffset={8}
          >
            <Combobox.Popup className="w-(--anchor-width) origin-(--transform-origin) rounded-[20px] bg-white shadow-[0_16px_40px_-8px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.05)] outline-none ring-1 ring-black/[0.08] transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.98] data-starting-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 dark:bg-zinc-900 dark:shadow-[0_16px_40px_-8px_rgb(0_0_0/0.7)] dark:ring-white/[0.12]">
              <Combobox.Empty className="px-4 py-5 text-[14px] text-zinc-600 empty:hidden dark:text-zinc-400">
                Nobody called “{query}”. Type a full email to invite them.
              </Combobox.Empty>
              <Combobox.List
                className="max-h-[min(272px,var(--available-height))] overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin] data-empty:p-0"
                ref={list}
              >
                {(person: Person) => (
                  <Combobox.Item
                    className="group/item flex h-[52px] cursor-default select-none items-center gap-3 rounded-[14px] pr-3 pl-2 outline-none data-highlighted:bg-zinc-100 dark:data-highlighted:bg-white/[0.08]"
                    key={person.value}
                    value={person}
                  >
                    <span data-face={person.value}>
                      <Face className="size-9" person={person} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-[14px] text-zinc-900 leading-5 dark:text-zinc-50">
                        {person.invited
                          ? `Invite ${person.label}`
                          : person.label}
                      </span>
                      <span className="block truncate text-[13px] text-zinc-600 leading-[18px] dark:text-zinc-400">
                        {person.invited
                          ? "They’ll get a link by email"
                          : person.detail}
                      </span>
                    </span>
                    <Combobox.ItemIndicator>
                      <Check
                        aria-hidden="true"
                        className="size-4 text-zinc-900 dark:text-zinc-50"
                        strokeWidth={2.25}
                      />
                    </Combobox.ItemIndicator>
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <p aria-live="polite" className="sr-only">
        {armed ? `Press Backspace again to remove ${value.at(-1)?.label}` : ""}
      </p>
    </div>
  );
}

function ChipFace({
  person,
  origin,
  still,
}: {
  person: Person;
  origin?: DOMRect;
  still: boolean;
}) {
  const [from, setFrom] = useState<{ x: number; y: number; scale: number }>();
  const measured = useRef(false);
  return (
    <span
      className="relative size-6 shrink-0"
      ref={(node) => {
        if (!(node && origin) || measured.current || still) {
          return;
        }
        measured.current = true;
        const box = node.getBoundingClientRect();
        setFrom({
          x: origin.x + origin.width / 2 - (box.x + box.width / 2),
          y: origin.y + origin.height / 2 - (box.y + box.height / 2),
          scale: origin.width / box.width,
        });
      }}
    >
      <motion.span
        animate={
          from
            ? { x: [from.x, 0], y: [from.y, 0], scale: [from.scale, 1] }
            : undefined
        }
        className={cn("absolute inset-0", from && "z-[60]")}
        transition={{ duration: 0.36, ease: EASE }}
      >
        <Face className="size-6 text-[9px]" person={person} />
      </motion.span>
    </span>
  );
}
