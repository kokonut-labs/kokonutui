"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { Check, ChevronDown, Globe, Link2, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type FormEvent, useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";

/** A Notionists face by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string) =>
  `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;

type Role = "Can edit" | "Can view";
type Audience = "invited" | "team" | "link";

export interface SharePerson {
  id: string;
  name: string;
  email: string;
  role: Role | "Owner";
}

const SPRING = { type: "spring", duration: 0.45, bounce: 0.12 } as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEPARATORS = /[._-]+/;
const COPIED_FOR = 1600;
const ROLES: Role[] = ["Can edit", "Can view"];

const PEOPLE: SharePerson[] = [
  { id: "1", name: "Maya Ortega", email: "maya@fieldwork.co", role: "Owner" },
  {
    id: "2",
    name: "Jonas Lind",
    email: "jonas@fieldwork.co",
    role: "Can edit",
  },
  { id: "3", name: "Aiko Mori", email: "aiko@fieldwork.co", role: "Can view" },
];
const TEAM = ["Noor Haddad", "Theo Blanc", "Sam Okafor", "Lena Fischer"];
const TEAM_SIZE = 27;

const AUDIENCES: { id: Audience; label: string }[] = [
  { id: "invited", label: "Invited" },
  { id: "team", label: "Team" },
  { id: "link", label: "Anyone" },
];

function nameFrom(email: string) {
  return email
    .split("@")[0]
    .split(SEPARATORS)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

function Face({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-zinc-200 font-medium text-[11px] text-zinc-600 dark:bg-zinc-700 dark:text-zinc-200",
        className
      )}
    >
      {initials(name)}
      <span
        className="absolute inset-0 bg-center bg-cover"
        style={{ backgroundImage: face(name) }}
      />
    </span>
  );
}

function RoleMenu({
  person,
  onRole,
  onRemove,
}: {
  person: SharePerson;
  onRole: (role: Role) => void;
  onRemove: () => void;
}) {
  if (person.role === "Owner") {
    return (
      <span className="px-2 text-xs text-zinc-500 dark:text-zinc-400">
        Owner
      </span>
    );
  }
  const item =
    "flex cursor-default select-none items-center justify-between rounded-lg px-2.5 py-1.5 text-sm outline-none data-highlighted:bg-zinc-100 dark:data-highlighted:bg-zinc-700";
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`${person.name}: ${person.role}`}
        className="relative flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-zinc-600 transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-2 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 data-popup-open:bg-zinc-100 dark:text-zinc-300 dark:data-popup-open:bg-zinc-800 dark:hover:bg-zinc-800"
      >
        {person.role}
        <ChevronDown aria-hidden="true" className="size-3 opacity-60" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" className="z-[60]" sideOffset={4}>
          <Menu.Popup className="w-40 origin-(--transform-origin) rounded-xl bg-white p-1 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_12px_28px_-10px_rgb(0_0_0/0.25)] outline-none transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]">
            <Menu.RadioGroup onValueChange={onRole} value={person.role}>
              {ROLES.map((role) => (
                <Menu.RadioItem
                  className={item}
                  closeOnClick
                  key={role}
                  value={role}
                >
                  {role}
                  <Menu.RadioItemIndicator>
                    <Check aria-hidden="true" className="size-3.5" />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
            <Menu.Separator className="mx-2 my-1 h-px bg-zinc-100 dark:bg-zinc-700" />
            <Menu.Item
              className={cn(item, "text-red-600 dark:text-red-400")}
              onClick={onRemove}
            >
              Remove
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function AudiencePicture({
  audience,
  people,
}: {
  audience: Audience;
  people: SharePerson[];
}) {
  const names = people.map((person) => person.name).slice(0, 4);
  const extra = audience === "invited" ? [] : TEAM;
  const hidden =
    audience === "invited"
      ? people.length - names.length
      : TEAM_SIZE - names.length - extra.length;
  return (
    <div
      aria-hidden="true"
      className="relative flex h-20 items-center justify-center"
    >
      {/* The wall around the document: closed, wider, then open. */}
      <motion.span
        animate={{
          width: { invited: 190, team: 312, link: 364 }[audience],
          opacity: audience === "link" ? 0 : 1,
        }}
        className="absolute inset-y-2 max-w-[calc(100%-16px)] rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
        initial={false}
        transition={SPRING}
      />
      <motion.span
        animate={{
          width: audience === "link" ? 344 : 300,
          opacity: audience === "link" ? 1 : 0,
        }}
        className="absolute inset-y-2 max-w-[calc(100%-16px)] rounded-full border border-sky-500/60 border-dashed"
        initial={false}
        transition={SPRING}
      />
      <div className="relative flex -space-x-2">
        <AnimatePresence initial={false} mode="popLayout">
          {[...names, ...extra].map((name, index) => (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              initial={{ opacity: 0, scale: 0.8 }}
              key={name}
              layout
              transition={{
                ...SPRING,
                opacity: { duration: 0.15 },
                delay: extra.includes(name) ? (index - names.length) * 0.03 : 0,
              }}
            >
              <Face
                className="size-9 shadow-[0_0_0_2px_white] dark:shadow-[0_0_0_2px_#18181b]"
                name={name}
              />
            </motion.span>
          ))}
          {hidden > 0 && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="grid size-9 place-items-center rounded-full bg-zinc-100 font-medium text-[11px] text-zinc-600 tabular-nums shadow-[0_0_0_2px_white] dark:bg-zinc-800 dark:text-zinc-300 dark:shadow-[0_0_0_2px_#18181b]"
              exit={{ opacity: 0, scale: 0.8 }}
              initial={{ opacity: 0, scale: 0.8 }}
              key="hidden"
              layout
              transition={{ ...SPRING, delay: 0.1 }}
            >
              +{hidden}
            </motion.span>
          )}
          {audience === "link" && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="ml-1! grid size-9 place-items-center rounded-full bg-sky-500 text-white shadow-[0_0_0_2px_white] dark:shadow-[0_0_0_2px_#18181b]"
              exit={{ opacity: 0, scale: 0.8 }}
              initial={{ opacity: 0, scale: 0.8 }}
              key="globe"
              layout
              transition={{ ...SPRING, delay: 0.14 }}
            >
              <Globe className="size-4" />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export interface ShareDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  people?: SharePerson[];
  /** Copied by the Copy link button. */
  url?: string;
}

export function ShareDialog({
  open,
  onOpenChange,
  title = "Share “Spring lookbook”",
  people: initial = PEOPLE,
  url = "https://fieldwork.co/d/spring-lookbook",
}: ShareDialogProps) {
  const id = useId();
  const [people, setPeople] = useState(initial);
  const [email, setEmail] = useState("");
  const [audience, setAudience] = useState<Audience>("invited");
  const [copied, setCopied] = useState(false);
  const known = people.some((person) => person.email === email.trim());
  const valid = EMAIL.test(email.trim()) && !known;

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), COPIED_FOR);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const invite = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    if (!valid) {
      return;
    }
    setPeople([
      {
        id: address,
        name: nameFrom(address),
        email: address,
        role: "Can view",
      },
      ...people,
    ]);
    setEmail("");
  };

  const copy = () => {
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopied(true);
  };

  let caption = `${people.length} people can open this`;
  if (audience === "team") {
    caption = `Everyone at Fieldwork can open this, ${TEAM_SIZE} people`;
  } else if (audience === "link") {
    caption = "Anyone who has the link can open this";
  }

  return (
    <MotionConfig reducedMotion="user">
      <Dialog.Root onOpenChange={onOpenChange} open={open}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/60" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(440px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_24px_56px_-16px_rgb(0_0_0/0.3)] outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_24px_56px_-16px_rgb(0_0_0/0.8)]">
            <div className="px-3 pt-3">
              <div className="flex items-center justify-between gap-3">
                <Dialog.Title className="truncate font-semibold text-base tracking-[-0.01em]">
                  {title}
                </Dialog.Title>
                <Dialog.Close
                  aria-label="Close"
                  className="relative -mr-1 grid size-8 shrink-0 place-items-center rounded-lg text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <X aria-hidden="true" className="size-4" />
                </Dialog.Close>
              </div>
              <form className="relative z-10 mt-3" onSubmit={invite}>
                <input
                  aria-label="Invite by email"
                  autoComplete="off"
                  className="h-11 w-full rounded-2xl border border-zinc-200 bg-white pr-20 pl-3.5 text-base outline-none transition-colors duration-150 placeholder:text-zinc-500 focus:border-zinc-400 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-500 dark:placeholder:text-zinc-400"
                  inputMode="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Add someone by email"
                  value={email}
                />
                <button
                  className="absolute top-1.5 right-1.5 h-8 rounded-[10px] bg-zinc-900 px-3 font-medium text-white text-xs transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-1 disabled:bg-zinc-100 disabled:text-zinc-400 dark:bg-white dark:text-zinc-900 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500 dark:hover:bg-zinc-200"
                  disabled={!valid}
                  type="submit"
                >
                  Invite
                </button>
              </form>
            </div>

            <ul className="mt-2 max-h-44 overflow-y-auto overflow-x-hidden px-3 pt-1 pb-3 [mask-image:linear-gradient(#000_calc(100%-20px),transparent)] [scrollbar-width:thin]">
              <AnimatePresence initial={false} mode="popLayout">
                {people.map((person) => (
                  <motion.li
                    animate={{ opacity: 1, y: 0 }}
                    className="flex h-[52px] items-center gap-3"
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    // Leaves the field and lands in the list.
                    initial={{ opacity: 0, y: -44 }}
                    key={person.id}
                    layout="position"
                    transition={{ ...SPRING, opacity: { duration: 0.15 } }}
                  >
                    <Face className="size-8" name={person.name} />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate font-medium text-sm">
                        {person.name}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {person.email}
                      </span>
                    </span>
                    <RoleMenu
                      onRemove={() =>
                        setPeople((list) =>
                          list.filter((item) => item.id !== person.id)
                        )
                      }
                      onRole={(role) =>
                        setPeople((list) =>
                          list.map((item) =>
                            item.id === person.id ? { ...item, role } : item
                          )
                        )
                      }
                      person={person}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <div className="mt-2 rounded-2xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
              <fieldset>
                <legend className="sr-only">Who can open this</legend>
                <div className="grid grid-cols-3 rounded-xl bg-zinc-200/60 p-0.5 dark:bg-zinc-800">
                  {AUDIENCES.map((option) => (
                    <label
                      className="relative cursor-pointer rounded-[10px] py-1.5 text-center font-medium text-xs text-zinc-600 transition-colors duration-150 has-checked:text-zinc-900 has-focus-visible:ring-2 has-focus-visible:ring-zinc-400 dark:text-zinc-400 dark:has-checked:text-zinc-50"
                      key={option.id}
                    >
                      <input
                        checked={audience === option.id}
                        className="sr-only"
                        name={`${id}-audience`}
                        onChange={() => setAudience(option.id)}
                        type="radio"
                      />
                      {audience === option.id && (
                        <motion.span
                          className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-zinc-700"
                          layoutId={`${id}-pill`}
                          transition={{
                            type: "spring",
                            duration: 0.3,
                            bounce: 0,
                          }}
                        />
                      )}
                      <span className="relative">{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <AudiencePicture audience={audience} people={people} />
              <p
                aria-live="polite"
                className="pb-1 text-center text-xs text-zinc-600 dark:text-zinc-300"
              >
                {caption}
              </p>
            </div>

            <div className="p-2 pt-3">
              <button
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 font-medium text-sm text-white transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
                onClick={copy}
                type="button"
              >
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                    className="flex items-center gap-2"
                    exit={{ opacity: 0, filter: "blur(3px)", y: -6 }}
                    initial={{ opacity: 0, filter: "blur(3px)", y: 6 }}
                    key={copied ? "copied" : "copy"}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                  >
                    {copied ? (
                      <Check aria-hidden="true" className="size-4" />
                    ) : (
                      <Link2 aria-hidden="true" className="size-4" />
                    )}
                    {copied ? "Link copied" : "Copy link"}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </MotionConfig>
  );
}

export function DialogShareDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="h-10 rounded-xl bg-zinc-900 px-4 font-medium text-sm text-white transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-black dark:hover:bg-zinc-200"
        onClick={() => setOpen(true)}
        type="button"
      >
        Share lookbook
      </button>
      <ShareDialog onOpenChange={setOpen} open={open} />
    </>
  );
}
