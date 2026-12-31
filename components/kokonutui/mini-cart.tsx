"use client";

/**
 * @author: @dorianbaffier
 * @description: Mini Cart
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronDown, Minus, Plus } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Image from "next/image";
import {
  type ComponentProps,
  type KeyboardEvent,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const OPEN = { type: "spring", stiffness: 340, damping: 34 } as const;
const FOCUS =
  "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50";

const PILL = 64;
const HEAD = 60;
const ROW = 76;
const FOOT = 140;
/** Rows in view before the list scrolls. */
const MAX_ROWS = 4;
/** Photos in the closed pile, and how each one is tilted. */
const TILT = [-7, 4, -3, 6];
const ROLL = {
  in: (direction: number) => ({ y: `${direction * 70}%`, opacity: 0 }),
  shown: { y: "0%", opacity: 1 },
  out: (direction: number) => ({ y: `${direction * -70}%`, opacity: 0 }),
};

export interface MiniCartItem {
  id: string;
  name: string;
  /** Color, size or pack, shown under the name. */
  detail?: string;
  price: number;
  quantity: number;
  image: string;
  /** Most of this item one order can hold. */
  max?: number;
}

export interface MiniCartProps
  extends Omit<ComponentProps<"section">, "children"> {
  /** Controlled items. Leave out to let the cart keep its own. */
  items?: MiniCartItem[];
  defaultItems?: MiniCartItem[];
  defaultOpen?: boolean;
  title?: string;
  totalLabel?: string;
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts, such as "fr-FR". */
  locale?: string;
  onItemsChange?: (items: MiniCartItem[]) => void;
  onOpenChange?: (open: boolean) => void;
  onCheckout?: (items: MiniCartItem[]) => void;
  className?: string;
}

const unsplash = (id: string, crop: string) =>
  `https://images.unsplash.com/photo-${id}?w=200&h=200&fit=crop&crop=focalpoint&${crop}&fm=jpg&q=75`;

const DEFAULT_ITEMS: MiniCartItem[] = [
  {
    id: "mug",
    name: "Everyday mug",
    detail: "White, 350 ml",
    price: 18,
    quantity: 2,
    image: unsplash(
      "1514228742587-6b1558fcca3d",
      "fp-x=0.3&fp-y=0.68&fp-z=1.9"
    ),
  },
  {
    id: "lamp",
    name: "Reading lamp",
    detail: "Graphite",
    price: 89,
    quantity: 1,
    image: unsplash(
      "1507473885765-e6ed057f782c",
      "fp-x=0.42&fp-y=0.4&fp-z=1.4"
    ),
  },
  {
    id: "stool",
    name: "Counter stool",
    detail: "Washed oak, 65 cm",
    price: 120,
    quantity: 1,
    image: unsplash(
      "1503602642458-232111445657",
      "fp-x=0.5&fp-y=0.58&fp-z=1.15"
    ),
  },
];

const CURRENCY_CODE = /^[a-z]{3}$/i;

/** Formats money for a currency code ("EUR"), or a symbol ("€") put in front. */
function moneyFormatter(currency: string, locale: string) {
  const isCode = CURRENCY_CODE.test(currency);
  const format = (value: number) => {
    // Whole amounts drop the cents.
    const digits = Number.isInteger(value) ? { minimumFractionDigits: 0 } : {};
    return isCode
      ? new Intl.NumberFormat(locale, {
          style: "currency",
          currency,
          ...digits,
        }).format(value)
      : `${currency}${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2, ...digits }).format(value)}`;
  };
  return format;
}

/** Text whose changed characters roll: up when the value grows, down when not. */
function Rolling({
  value,
  format,
  className,
}: {
  value: number;
  format: (value: number) => string;
  className?: string;
}) {
  const [last, setLast] = useState(value);
  const [direction, setDirection] = useState(1);
  if (last !== value) {
    setDirection(value > last ? 1 : -1);
    setLast(value);
  }
  const text = format(value);
  const chars = [...text];
  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      {chars.map((char, i) => {
        // Keyed from the right, so cents stay over cents.
        const column = chars.length - i;
        return (
          <span
            aria-hidden="true"
            className="relative inline-block overflow-hidden"
            key={column}
          >
            <AnimatePresence
              custom={direction}
              initial={false}
              mode="popLayout"
            >
              <motion.span
                animate="shown"
                className="inline-block whitespace-pre"
                custom={direction}
                exit="out"
                initial="in"
                key={char}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                variants={ROLL}
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

/** A small − n + control. Going below one removes the item. */
function Stepper({
  value,
  name,
  max,
  onValueChange,
}: {
  value: number;
  name: string;
  max: number;
  onValueChange: (value: number) => void;
}) {
  const button = cn(
    "relative flex size-7 items-center justify-center rounded-full text-current opacity-70 transition-[background-color,opacity] after:absolute after:inset-x-0 after:-inset-y-2 hover:bg-black/5 hover:opacity-100 disabled:pointer-events-none disabled:opacity-30 dark:hover:bg-white/10",
    FOCUS
  );
  return (
    <span className="inline-flex items-center rounded-full bg-black/[0.045] dark:bg-white/[0.07]">
      <button
        aria-label={value === 1 ? `Remove ${name}` : `One less ${name}`}
        className={button}
        onClick={() => onValueChange(value - 1)}
        type="button"
      >
        <Minus aria-hidden="true" className="size-3" strokeWidth={2.25} />
      </button>
      <Rolling
        className="min-w-4 justify-center font-medium text-[13px]"
        format={String}
        value={value}
      />
      <button
        aria-label={`One more ${name}`}
        className={button}
        disabled={value >= max}
        onClick={() => onValueChange(value + 1)}
        type="button"
      >
        <Plus aria-hidden="true" className="size-3" strokeWidth={2.25} />
      </button>
    </span>
  );
}

/** One item: its photo lies in the pile, or leads its row. */
function Row({
  item,
  index,
  open,
  money,
  onQuantityChange,
}: {
  item: MiniCartItem;
  index: number;
  open: boolean;
  money: (value: number) => string;
  onQuantityChange: (quantity: number) => void;
}) {
  const inPile = index < TILT.length;
  const top = index * ROW;
  const row = {
    x: 20,
    y: HEAD + top + 8,
    rotate: 0,
    width: 60,
    height: 60,
    borderRadius: 14,
    opacity: 1,
  };
  const pile = {
    x: 12 + Math.min(index, TILT.length - 1) * 20,
    y: 12,
    rotate: TILT[index % TILT.length],
    width: 40,
    height: 40,
    borderRadius: 11,
    opacity: inPile ? 1 : 0,
  };
  return (
    <motion.li
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      initial={{ opacity: 0 }}
    >
      <motion.span
        animate={open ? row : pile}
        className="absolute top-0 left-0 overflow-hidden bg-zinc-200 ring-2 ring-white dark:bg-zinc-800 dark:ring-zinc-900"
        initial={false}
        style={{ zIndex: Math.max(0, 10 - index) }}
        transition={{ ...OPEN, delay: Math.min(index, 5) * 0.025 }}
      >
        <Image
          alt=""
          className="object-cover"
          fill
          sizes="60px"
          src={item.image}
          unoptimized
        />
      </motion.span>
      <motion.div
        animate={{ opacity: open ? 1 : 0, y: HEAD + top, x: open ? 0 : -10 }}
        className="absolute right-5 left-[94px] flex items-center gap-3"
        inert={!open}
        initial={false}
        style={{ height: ROW }}
        transition={{
          ...OPEN,
          opacity: {
            duration: open ? 0.2 : 0.1,
            delay: open ? 0.08 + Math.min(index, 5) * 0.03 : 0,
          },
        }}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-[14px]">{item.name}</p>
          {item.detail && (
            <p className="truncate text-[13px] text-zinc-500 dark:text-zinc-400">
              {item.detail}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Rolling
            className="font-medium text-[14px]"
            format={money}
            value={item.price * item.quantity}
          />
          <Stepper
            max={item.max ?? 99}
            name={item.name}
            onValueChange={onQuantityChange}
            value={item.quantity}
          />
        </div>
      </motion.div>
    </motion.li>
  );
}

/** The pill itself: the total while closed, the title while open. */
function Toggle({
  controls,
  count,
  money,
  onPress,
  open,
  pile,
  ref,
  title,
  total,
}: {
  controls: string;
  count: number;
  money: (value: number) => string;
  onPress: () => void;
  open: boolean;
  pile: number;
  ref: Ref<HTMLButtonElement>;
  title: string;
  total: number;
}) {
  const summary = !open && count > 0;
  return (
    <button
      aria-controls={controls}
      aria-expanded={open}
      className={cn(
        "absolute inset-x-0 top-0 z-20 flex h-16 items-center rounded-[28px] text-left focus-visible:ring-inset",
        FOCUS
      )}
      onClick={onPress}
      ref={ref}
      type="button"
    >
      <motion.span
        animate={{ x: open ? 20 : 26 + (pile ? 40 + (pile - 1) * 20 : 0) }}
        className="absolute left-0 flex flex-col"
        initial={false}
      >
        <span className="font-semibold text-[15px] tracking-tight">
          {open && title}
          {summary && <Rolling format={money} value={total} />}
          {!(open || summary) && "Your cart is empty"}
        </span>
        {summary && (
          <span className="text-[12.5px] text-zinc-500 leading-tight dark:text-zinc-400">
            {count} {count === 1 ? "item" : "items"}
          </span>
        )}
      </motion.span>
      <span className="absolute right-2.5 flex size-11 items-center justify-center rounded-full bg-zinc-100 dark:bg-white/10">
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          className="flex"
          initial={false}
        >
          <ChevronDown aria-hidden="true" className="size-[18px]" />
        </motion.span>
      </span>
    </button>
  );
}

/**
 * A cart you can leave on the page: a pill holding a small pile of what's
 * inside. Open it and the same photos deal out into rows; close it and they
 * gather again.
 */
export default function MiniCart({
  items,
  defaultItems = DEFAULT_ITEMS,
  defaultOpen = false,
  title = "Your cart",
  totalLabel = "Total, tax included",
  currency = "USD",
  locale = "en-US",
  onItemsChange,
  onOpenChange,
  onCheckout,
  className,
  onKeyDown,
  ...props
}: MiniCartProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultItems);
  const [open, setOpen] = useState(defaultOpen);
  const [full, setFull] = useState(376);
  const wrapper = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = wrapper.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setFull(entry.contentRect.width)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const lines = items ?? own;
  const money = moneyFormatter(currency, locale);
  const count = lines.reduce((sum, item) => sum + item.quantity, 0);
  const total = lines.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0
  );
  const empty = lines.length === 0;
  const pile = Math.min(lines.length, TILT.length);
  const list = Math.max(Math.min(lines.length, MAX_ROWS) * ROW, 96);
  const scrolls = open && lines.length > MAX_ROWS;

  const change = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  const setQuantity = (item: MiniCartItem, quantity: number) => {
    const next =
      quantity < 1
        ? lines.filter((line) => line.id !== item.id)
        : lines.map((line) =>
            line.id === item.id ? { ...line, quantity } : line
          );
    if (quantity < 1) {
      // The pressed button is leaving with its row, so hand focus back.
      toggle.current?.focus({ preventScroll: true });
    }
    setOwn(next);
    onItemsChange?.(next);
  };

  return (
    <MotionConfig reducedMotion="user" transition={OPEN}>
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: Escape closes the cart from anything inside it */}
      <section
        aria-label={title}
        {...props}
        className={cn("w-full max-w-[376px]", className)}
        onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
          onKeyDown?.(event);
          if (event.key === "Escape" && open) {
            change(false);
            toggle.current?.focus();
          }
        }}
      >
        <div className="flex justify-center" ref={wrapper}>
          <motion.div
            animate={{
              width: open ? full : Math.min(full, 296),
              height: open ? HEAD + list + FOOT : PILL,
              borderRadius: open ? 28 : 32,
            }}
            className="relative overflow-hidden bg-white text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10"
            initial={false}
          >
            <Toggle
              controls={id}
              count={count}
              money={money}
              onPress={() => change(!open)}
              open={open}
              pile={pile}
              ref={toggle}
              title={title}
              total={total}
            />

            <div
              className={cn(
                "absolute inset-x-0 top-0",
                scrolls && "overflow-y-auto overscroll-contain"
              )}
              id={id}
              style={{
                height: HEAD + list,
                clipPath: scrolls ? `inset(${HEAD}px 0 0)` : undefined,
              }}
            >
              <ul
                className="relative"
                style={{ height: HEAD + lines.length * ROW }}
              >
                <AnimatePresence initial={false}>
                  {lines.map((item, i) => (
                    <Row
                      index={i}
                      item={item}
                      key={item.id}
                      money={money}
                      onQuantityChange={(quantity) =>
                        setQuantity(item, quantity)
                      }
                      open={open}
                    />
                  ))}
                </AnimatePresence>
              </ul>
              {open && empty && (
                <p className="absolute inset-x-0 bottom-0 flex h-24 items-center justify-center text-[14px] text-zinc-500 dark:text-zinc-400">
                  Nothing in here yet.
                </p>
              )}
            </div>

            <motion.div
              animate={{ opacity: open ? 1 : 0, y: open ? 0 : 12 }}
              className="absolute inset-x-5 bottom-0 pt-2"
              inert={!open}
              initial={false}
              style={{ height: FOOT }}
              transition={{
                duration: open ? 0.28 : 0.12,
                ease: EASE_OUT,
                delay: open ? 0.1 : 0,
              }}
            >
              <div className="flex items-baseline justify-between border-zinc-200 border-t pt-4 dark:border-white/10">
                <span className="text-[14px] text-zinc-500 dark:text-zinc-400">
                  {totalLabel}
                </span>
                <Rolling
                  className="font-semibold text-[19px] tracking-tight"
                  format={money}
                  value={total}
                />
              </div>
              <button
                className={cn(
                  "mt-3.5 h-12 w-full rounded-[14px] bg-zinc-900 font-medium text-[15px] text-white transition-colors hover:bg-zinc-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:bg-zinc-100 disabled:text-zinc-500 dark:bg-white dark:text-zinc-900 dark:disabled:bg-white/5 dark:disabled:text-zinc-400 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200",
                  FOCUS
                )}
                disabled={empty}
                onClick={() => onCheckout?.(lines)}
                type="button"
              >
                Check out
              </button>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
