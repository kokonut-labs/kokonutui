"use client";

/**
 * @author: @dorianbaffier
 * @description: Context Menu
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ContextMenu } from "@base-ui/react/context-menu";
import { Copy, Pin, Reply, Trash2, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface ChatMessage {
  id: string;
  text: string;
  mine?: boolean;
  reactions?: string[];
  pinned?: boolean;
}

const EMOJI = ["❤️", "😂", "👍", "🔥", "😮", "🙏"];
const NAMES = ["Heart", "Laugh", "Thumbs up", "Fire", "Wow", "Thanks"];
const SPRING = { type: "spring", duration: 0.4, bounce: 0.2 } as const;

const MESSAGES: ChatMessage[] = [
  { id: "1", text: "Table for four at 8, the grill place in Mapo?" },
  { id: "2", text: "Yes! I’ll be ten minutes late though", mine: true },
  {
    id: "3",
    text: "No problem, we’ll order the pork belly first",
    reactions: ["🔥"],
  },
];

const ITEM =
  "flex h-9 cursor-default select-none items-center justify-between rounded-[10px] px-2.5 text-sm outline-none data-highlighted:bg-zinc-100 dark:data-highlighted:bg-zinc-800";
const ICON = "size-4 text-zinc-500 dark:text-zinc-400";

function Bubble({
  message,
  dimmed,
  onChange,
  onOpenChange,
  onReply,
  onDelete,
  onClosed,
}: {
  message: ChatMessage;
  dimmed: boolean;
  onChange: (patch: Partial<ChatMessage>) => void;
  onOpenChange: (open: boolean) => void;
  onReply: () => void;
  onDelete: () => void;
  onClosed: () => void;
}) {
  const bubble = useRef<HTMLDivElement>(null);
  const reactions = message.reactions ?? [];
  const react = (emoji: string) =>
    onChange({
      reactions: reactions.includes(emoji)
        ? reactions.filter((item) => item !== emoji)
        : [...reactions, emoji],
    });

  return (
    <ContextMenu.Root
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(open) => !open && onClosed()}
    >
      <ContextMenu.Trigger
        className={cn(
          "relative flex w-fit max-w-[82%] select-none flex-col transition-opacity duration-200 [-webkit-touch-callout:none]",
          message.mine ? "ml-auto items-end" : "items-start",
          dimmed && "opacity-30"
        )}
      >
        <div
          className={cn(
            "rounded-[20px] px-3.5 py-2 text-[15px] leading-snug outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
            message.mine
              ? "rounded-br-md bg-sky-600 text-white"
              : "rounded-bl-md bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
          )}
          data-message={message.id}
          ref={bubble}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the menu key opens the menu on a focused message
          tabIndex={0}
        >
          {message.text}
        </div>
        <AnimatePresence initial={false}>
          {message.pinned && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className={cn(
                "absolute -top-1.5 grid size-5 place-items-center rounded-full bg-zinc-900 text-white shadow-[0_0_0_2px_white] dark:bg-white dark:text-zinc-900 dark:shadow-[0_0_0_2px_#18181b]",
                message.mine ? "-left-1.5" : "-right-1.5"
              )}
              exit={{ opacity: 0, scale: 0.6 }}
              initial={{ opacity: 0, scale: 0.6 }}
              transition={SPRING}
            >
              <Pin aria-hidden="true" className="size-2.5" />
              <span className="sr-only">Pinned</span>
            </motion.span>
          )}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {reactions.length > 0 && (
            <motion.div
              animate={{ height: 20, opacity: 1 }}
              className={cn("flex px-2", message.mine && "flex-row-reverse")}
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              <div className="-mt-1.5 flex h-6 items-center gap-0.5 rounded-full bg-white px-1.5 text-[13px] leading-none shadow-[0_0_0_1px_rgb(0_0_0/0.1)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.16)]">
                <AnimatePresence initial={false} mode="popLayout">
                  {reactions.map((emoji) => (
                    <motion.span
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      initial={{ scale: 2, y: 22, opacity: 0 }}
                      key={emoji}
                      layout
                      transition={{ ...SPRING, opacity: { duration: 0.1 } }}
                    >
                      {emoji}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner
          align={message.mine ? "end" : "start"}
          anchor={bubble}
          className="z-50"
          side="bottom"
          sideOffset={8}
        >
          <ContextMenu.Popup className="group/popup flex w-[264px] origin-(--transform-origin) flex-col gap-2 text-zinc-900 outline-none transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity dark:text-zinc-100">
            <ContextMenu.Group
              aria-label="React"
              className="flex justify-between rounded-full bg-white p-1 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_12px_28px_-10px_rgb(0_0_0/0.25)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_12px_28px_-10px_rgb(0_0_0/0.7)]"
            >
              {EMOJI.map((emoji, index) => (
                <ContextMenu.Item
                  aria-label={NAMES[index]}
                  className={cn(
                    "group grid size-10 cursor-default place-items-center rounded-full outline-none",
                    reactions.includes(emoji) && "bg-sky-100 dark:bg-sky-500/25"
                  )}
                  key={emoji}
                  onClick={() => react(emoji)}
                >
                  <motion.span
                    animate={{ opacity: 1, y: 0 }}
                    initial={{ opacity: 0, y: 8 }}
                    transition={{ ...SPRING, delay: index * 0.025 }}
                  >
                    <span className="block text-[22px] leading-none transition-[scale,translate] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-highlighted:-translate-y-1 group-data-highlighted:scale-[1.35]">
                      {emoji}
                    </span>
                  </motion.span>
                </ContextMenu.Item>
              ))}
            </ContextMenu.Group>
            <div className="w-48 rounded-2xl bg-white p-1.5 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-12px_rgb(0_0_0/0.25)] group-data-[align=end]/popup:self-end dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_16px_40px_-12px_rgb(0_0_0/0.7)]">
              <ContextMenu.Item className={ITEM} onClick={onReply}>
                Reply
                <Reply aria-hidden="true" className={ICON} />
              </ContextMenu.Item>
              <ContextMenu.Item
                className={ITEM}
                onClick={() => {
                  navigator.clipboard
                    ?.writeText(message.text)
                    .catch(() => undefined);
                }}
              >
                Copy
                <Copy aria-hidden="true" className={ICON} />
              </ContextMenu.Item>
              <ContextMenu.Item
                className={ITEM}
                onClick={() => onChange({ pinned: !message.pinned })}
              >
                {message.pinned ? "Unpin" : "Pin"}
                <Pin aria-hidden="true" className={ICON} />
              </ContextMenu.Item>
              <ContextMenu.Separator className="mx-2.5 my-1.5 h-px bg-zinc-100 dark:bg-zinc-800" />
              <ContextMenu.Item
                className={cn(
                  ITEM,
                  "text-red-600 data-highlighted:bg-red-50 dark:text-red-400 dark:data-highlighted:bg-red-500/10"
                )}
                onClick={onDelete}
              >
                Delete
                <Trash2 aria-hidden="true" className="size-4" />
              </ContextMenu.Item>
            </div>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

export interface ContextMenuProps
  extends Omit<ComponentProps<"div">, "children"> {
  defaultMessages?: ChatMessage[];
  /** Called with every change, whether a reaction, a pin, a reply or a delete. */
  onMessagesChange?: (messages: ChatMessage[]) => void;
}

/** A short chat. Right-click a message, or hold it on a phone. */
export default function MessageContextMenu({
  defaultMessages = MESSAGES,
  onMessagesChange,
  className,
  ...props
}: ContextMenuProps) {
  const [messages, setMessages] = useState(defaultMessages);
  const [active, setActive] = useState<string | null>(null);
  const [reply, setReply] = useState<ChatMessage | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const replying = useRef(false);

  const update = (next: ChatMessage[]) => {
    setMessages(next);
    onMessagesChange?.(next);
  };

  // The deleted message had focus, so the one that takes its place gets it.
  const remove = (id: string) => {
    const at = messages.findIndex((message) => message.id === id);
    const near = messages[at + 1] ?? messages[at - 1];
    update(messages.filter((message) => message.id !== id));
    setActive(null);
    requestAnimationFrame(() => {
      list.current
        ?.querySelector<HTMLElement>(`[data-message="${near?.id}"]`)
        ?.focus({ preventScroll: true });
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "flex min-h-80 w-full max-w-md flex-col rounded-3xl bg-white p-4 text-left text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.06)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]",
          className
        )}
        {...props}
      >
        <div className="flex flex-1 flex-col gap-2.5" ref={list}>
          <AnimatePresence initial={false} mode="popLayout">
            {messages.map((message) => (
              <motion.div
                exit={{
                  opacity: 0,
                  scale: 0.96,
                  transition: { duration: 0.15 },
                }}
                key={message.id}
                layout="position"
                transition={{ ...SPRING, bounce: 0 }}
              >
                <Bubble
                  dimmed={active !== null && active !== message.id}
                  message={message}
                  onChange={(patch) =>
                    update(
                      messages.map((item) =>
                        item.id === message.id ? { ...item, ...patch } : item
                      )
                    )
                  }
                  onClosed={() => {
                    if (replying.current) {
                      replying.current = false;
                      // The menu hands focus back first; the field takes it next.
                      requestAnimationFrame(() => input.current?.focus());
                    }
                  }}
                  onDelete={() => remove(message.id)}
                  onOpenChange={(open) =>
                    setActive((id) => {
                      if (open) {
                        return message.id;
                      }
                      return id === message.id ? null : id;
                    })
                  }
                  onReply={() => {
                    setReply(message);
                    replying.current = true;
                  }}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <form
          className="mt-4 rounded-[20px] bg-zinc-100 p-1 dark:bg-zinc-800"
          onSubmit={(event) => {
            event.preventDefault();
            const text = input.current?.value.trim();
            if (text && input.current) {
              update([...messages, { id: `${Date.now()}`, text, mine: true }]);
              input.current.value = "";
              setReply(null);
            }
          }}
        >
          <AnimatePresence initial={false}>
            {reply && (
              <motion.div
                animate={{ height: 40, opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              >
                <div className="flex h-9 items-center gap-2 rounded-2xl bg-white pr-1 pl-3 text-xs dark:bg-zinc-900">
                  <span className="min-w-0 flex-1 truncate text-zinc-600 dark:text-zinc-300">
                    {reply.text}
                  </span>
                  <button
                    aria-label="Cancel reply"
                    className="relative grid size-7 place-items-center rounded-full text-zinc-500 after:absolute after:-inset-1.5 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:bg-zinc-800"
                    onClick={() => setReply(null)}
                    type="button"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <input
            aria-label="Message"
            className="h-8 w-full bg-transparent px-3 text-base outline-none placeholder:text-zinc-500 sm:text-sm dark:placeholder:text-zinc-400"
            placeholder="Message"
            ref={input}
          />
        </form>
      </div>
    </MotionConfig>
  );
}
