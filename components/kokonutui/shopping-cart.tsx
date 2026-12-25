"use client";

/**
 * @author: @dorianbaffier
 * @description: Shopping Cart
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Minus, Plus } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Image from "next/image";
import { type ComponentProps, type ReactNode, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const MERGE = { type: "spring", stiffness: 300, damping: 34 } as const;
const FOCUS =
  "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50";
/** Corner radius of a parcel, and the torn end of its tape. */
const CORNER = 18;
const TORN =
  "polygon(0 0,100% 0,100% 82%,90% 100%,80% 82%,70% 100%,60% 82%,50% 100%,40% 82%,30% 100%,20% 82%,10% 100%,0 82%)";
const ROLL = {
  in: (direction: number) => ({ y: `${direction * 70}%`, opacity: 0 }),
  shown: { y: "0%", opacity: 1 },
  out: (direction: number) => ({ y: `${direction * -70}%`, opacity: 0 }),
};

export interface ShoppingCartItem {
  id: string;
  name: string;
  /** Color, size or pack, shown under the name. */
  detail?: string;
  price: number;
  quantity: number;
  image: string;
  /** Arrival date as shown. Items with the same one share a parcel. */
  arrives: string;
  /** Most of this item one order can hold. */
  max?: number;
}

export interface ShoppingCartProps
  extends Omit<ComponentProps<"section">, "children"> {
  /** Controlled items, soonest arrival first. Leave out to let the cart keep its own. */
  items?: ShoppingCartItem[];
  defaultItems?: ShoppingCartItem[];
  title?: string;
  /** Delivery price of one parcel. */
  parcelFee?: number;
  /** Start with everything in one box. */
  defaultOneBox?: boolean;
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts, such as "fr-FR". */
  locale?: string;
  onItemsChange?: (items: ShoppingCartItem[]) => void;
  onOneBoxChange?: (oneBox: boolean) => void;
  onCheckout?: (order: {
    items: ShoppingCartItem[];
    oneBox: boolean;
    total: number;
  }) => void;
  className?: string;
}

const unsplash = (id: string, crop: string) =>
  `https://images.unsplash.com/photo-${id}?w=200&h=200&fit=crop&crop=focalpoint&${crop}&fm=jpg&q=75`;

const DEFAULT_ITEMS: ShoppingCartItem[] = [
  {
    id: "mug",
    name: "Everyday mug",
    detail: "White, 350 ml",
    price: 18,
    quantity: 2,
    arrives: "Tue, Jan 6",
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
    arrives: "Tue, Jan 6",
    image: unsplash(
      "1507473885765-e6ed057f782c",
      "fp-x=0.42&fp-y=0.4&fp-z=1.4"
    ),
  },
  {
    id: "chair",
    name: "Alder chair",
    detail: "Made to order",
    price: 185,
    quantity: 1,
    arrives: "Fri, Jan 16",
    image: unsplash("1598300042247-d088f8ab3a91", "fp-x=0.5&fp-y=0.5&fp-z=1"),
  },
];

/** Items that arrive together go in the same parcel, in the order given. */
function pack(items: ShoppingCartItem[]) {
  const parcels = new Map<string, ShoppingCartItem[]>();
  for (const item of items) {
    parcels.set(item.arrives, [...(parcels.get(item.arrives) ?? []), item]);
  }
  return [...parcels].map(([arrives, lines]) => ({ arrives, lines }));
}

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

/** A line of text that changes in place. */
function Swap({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap"
          exit={{ opacity: 0, y: -5 }}
          initial={{ opacity: 0, y: 5 }}
          key={id}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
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

function Line({
  item,
  money,
  onQuantityChange,
}: {
  item: ShoppingCartItem;
  money: (value: number) => string;
  onQuantityChange: (quantity: number) => void;
}) {
  return (
    <motion.li
      className="overflow-hidden"
      exit={{ height: 0, opacity: 0 }}
      initial={false}
    >
      <div className="flex h-[68px] items-center gap-3">
        <span className="relative size-[52px] shrink-0 overflow-hidden rounded-[12px] bg-black/5">
          <Image
            alt=""
            className="object-cover"
            fill
            sizes="52px"
            src={item.image}
            unoptimized
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-[14px]">
            {item.name}
          </span>
          {item.detail && (
            <span className="block truncate text-[#6b5840] text-[13px] dark:text-[#cdb99d]">
              {item.detail}
            </span>
          )}
        </span>
        <span className="flex flex-col items-end gap-1">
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
        </span>
      </div>
    </motion.li>
  );
}

/** A kraft parcel. Joined ones lose their gap, their corners and their tape. */
function Parcel({
  arrives,
  joinsAbove,
  joinsBelow,
  first,
  children,
}: {
  arrives: string;
  joinsAbove: boolean;
  joinsBelow: boolean;
  first: boolean;
  children: ReactNode;
}) {
  const top = joinsAbove ? 0 : CORNER;
  const bottom = joinsBelow ? 0 : CORNER;
  return (
    <motion.div
      animate={{
        marginTop: first || joinsAbove ? 0 : 10,
        borderTopLeftRadius: top,
        borderTopRightRadius: top,
        borderBottomLeftRadius: bottom,
        borderBottomRightRadius: bottom,
      }}
      className="relative overflow-hidden bg-[#f1e7da] px-3.5 dark:bg-[#352c22]"
      exit={{ height: 0, marginTop: 0, opacity: 0 }}
      initial={false}
    >
      <motion.span
        animate={{ scaleY: joinsAbove ? 0 : 1 }}
        aria-hidden="true"
        className="absolute top-0 left-1/2 h-4 w-9 origin-top -translate-x-1/2 bg-[#dcc8ab] dark:bg-[#57483a]"
        initial={false}
        style={{ clipPath: TORN }}
      />
      <motion.div
        animate={{ height: joinsAbove ? 0 : 46, opacity: joinsAbove ? 0 : 1 }}
        aria-hidden={joinsAbove}
        className="flex items-end overflow-hidden pb-1.5 font-medium text-[#6b5840] text-[13px] dark:text-[#cdb99d]"
        initial={false}
      >
        <h3>
          <Swap id={arrives}>Arrives {arrives}</Swap>
        </h3>
      </motion.div>
      <motion.ul
        animate={{ paddingBottom: joinsBelow ? 0 : 8 }}
        initial={false}
      >
        <AnimatePresence initial={false}>{children}</AnimatePresence>
      </motion.ul>
    </motion.div>
  );
}

/**
 * A cart that is already packed. Things arriving on different days sit in
 * their own parcels, and one switch closes them into a single box with a
 * single delivery fee.
 */
export default function ShoppingCart({
  items,
  defaultItems = DEFAULT_ITEMS,
  title = "Your cart",
  parcelFee = 9,
  defaultOneBox = false,
  currency = "USD",
  locale = "en-US",
  onItemsChange,
  onOneBoxChange,
  onCheckout,
  className,
  ...props
}: ShoppingCartProps) {
  const [own, setOwn] = useState(defaultItems);
  const [oneBox, setOneBox] = useState(defaultOneBox);
  const heading = useRef<HTMLHeadingElement>(null);

  const lines = items ?? own;
  const money = moneyFormatter(currency, locale);
  const parcels = pack(lines);
  const split = parcels.length > 1;
  const merged = oneBox && split;
  const boxes = merged ? 1 : parcels.length;
  const goods = lines.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const delivery = boxes * parcelFee;
  const last = parcels.at(-1)?.arrives ?? "";

  const setQuantity = (item: ShoppingCartItem, quantity: number) => {
    const next =
      quantity < 1
        ? lines.filter((line) => line.id !== item.id)
        : lines.map((line) =>
            line.id === item.id ? { ...line, quantity } : line
          );
    if (quantity < 1) {
      // The pressed button is leaving with its row, so move focus somewhere.
      heading.current?.focus({ preventScroll: true });
    }
    setOwn(next);
    onItemsChange?.(next);
  };

  return (
    <MotionConfig reducedMotion="user" transition={MERGE}>
      <section
        aria-label={title}
        {...props}
        className={cn(
          "w-full max-w-[400px] rounded-[28px] bg-white p-5 text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10",
          className
        )}
      >
        <div className="flex h-8 items-center justify-between">
          <h2
            className="font-semibold text-[17px] tracking-tight outline-hidden"
            ref={heading}
            tabIndex={-1}
          >
            {title}
          </h2>
          <span
            aria-live="polite"
            className="text-[14px] text-zinc-500 dark:text-zinc-400"
          >
            <Swap id={String(boxes)}>
              {boxes === 0 && "Empty"}
              {boxes === 1 && "1 parcel"}
              {boxes > 1 && `${boxes} parcels`}
            </Swap>
          </span>
        </div>

        <div className="mt-4">
          <AnimatePresence initial={false}>
            {parcels.map((parcel, i) => (
              <Parcel
                arrives={merged ? last : parcel.arrives}
                first={i === 0}
                joinsAbove={merged && i > 0}
                joinsBelow={merged && i < parcels.length - 1}
                key={parcel.arrives}
              >
                {parcel.lines.map((item) => (
                  <Line
                    item={item}
                    key={item.id}
                    money={money}
                    onQuantityChange={(quantity) => setQuantity(item, quantity)}
                  />
                ))}
              </Parcel>
            ))}
          </AnimatePresence>
          {lines.length === 0 && (
            <p className="flex h-24 items-center justify-center rounded-[18px] bg-zinc-100 text-[14px] text-zinc-500 dark:bg-white/5 dark:text-zinc-400">
              Nothing in here yet.
            </p>
          )}
        </div>

        <AnimatePresence initial={false}>
          {split && (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="-mx-2 overflow-hidden px-2"
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
            >
              <button
                aria-checked={oneBox}
                className={cn(
                  "my-1 mt-3 flex w-full items-center gap-3 rounded-[14px] py-2.5 text-left",
                  FOCUS
                )}
                onClick={() => {
                  setOneBox(!oneBox);
                  onOneBoxChange?.(!oneBox);
                }}
                role="switch"
                type="button"
              >
                <span className="flex-1">
                  <span className="block font-medium text-[14px]">
                    Send it all in one box
                  </span>
                  <span className="block text-[13px] text-zinc-500 dark:text-zinc-400">
                    Saves {money((parcels.length - 1) * parcelFee)}, everything
                    lands {last}
                  </span>
                </span>
                <span
                  className={cn(
                    "flex h-7 w-12 shrink-0 rounded-full p-[3px] transition-colors duration-200",
                    oneBox ? "bg-emerald-600" : "bg-zinc-200 dark:bg-white/15"
                  )}
                >
                  <motion.span
                    animate={{ x: oneBox ? 20 : 0 }}
                    className="size-[22px] rounded-full bg-white shadow-sm"
                    initial={false}
                    transition={{ type: "spring", stiffness: 600, damping: 40 }}
                  />
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <dl className="mt-3 space-y-1.5 border-zinc-200 border-t pt-4 text-[14px] dark:border-white/10">
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Items</dt>
            <dd>
              <Rolling format={money} value={goods} />
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Delivery</dt>
            <dd>
              <Rolling format={money} value={delivery} />
            </dd>
          </div>
        </dl>
        <button
          className={cn(
            "mt-4 flex h-12 w-full items-center justify-between rounded-[14px] bg-zinc-900 px-4 font-medium text-[15px] text-white transition-colors hover:bg-zinc-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:bg-zinc-100 disabled:text-zinc-500 dark:bg-white dark:text-zinc-900 dark:disabled:bg-white/5 dark:disabled:text-zinc-400 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200",
            FOCUS
          )}
          disabled={lines.length === 0}
          onClick={() =>
            onCheckout?.({
              items: lines,
              oneBox: merged,
              total: goods + delivery,
            })
          }
          type="button"
        >
          Check out
          <Rolling format={money} value={goods + delivery} />
        </button>
      </section>
    </MotionConfig>
  );
}
