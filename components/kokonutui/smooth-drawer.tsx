"use client";

/**
 * @author: @dorianbaffier
 * @description: Smooth Drawer
 * @version: 3.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * The order waits at the bottom of the shop with its total in view. Drag it
 * up to check everything, let it drop to go on looking, pay from either.
 */

import { Root as DialogRoot } from "@radix-ui/react-dialog";
import { Check, ChevronUp } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Drawer } from "vaul";
import { cn } from "@/lib/utils";

export interface OrderItem {
  id: string;
  name: string;
  /** Variant line, e.g. "Sand · M". */
  detail?: string;
  /** Unit price. */
  price: number;
  quantity?: number;
  /** Product picture. */
  image?: string;
}

export type DeliverySpeed = "standard" | "express";

export interface OrderSummary {
  delivery: DeliverySpeed;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
}

const CURRENCY_CODE = /^[a-z]{3}$/i;

/** Formats money for a currency code ("EUR"), or a symbol ("€") put in front. */
function moneyFormatter(
  currency: string,
  locale: string,
  digits?: Intl.NumberFormatOptions
) {
  const isCode = CURRENCY_CODE.test(currency);
  const number = new Intl.NumberFormat(
    locale,
    isCode
      ? { style: "currency", currency, ...digits }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2, ...digits }
  );
  return (value: number) =>
    isCode ? number.format(value) : `${currency}${number.format(value)}`;
}

export interface SmoothDrawerProps
  extends Omit<ComponentProps<"div">, "title"> {
  title?: string;
  /** Line under the title. Defaults to the item count and arrival estimate. */
  description?: string;
  items?: OrderItem[];
  /** Tax rate applied to the subtotal. */
  taxRate?: number;
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts, such as "fr-FR". */
  locale?: string;
  confirmLabel?: string;
  confirmedLabel?: string;
  /** Called with the final breakdown when the order is paid. */
  onConfirm?: (summary: OrderSummary) => void;
  /** Whether the sheet is all the way up. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /**
   * `box` keeps the sheet at the bottom of this component; `screen` puts it
   * at the bottom of the window, on top of the page you already have.
   */
  attach?: "box" | "screen";
  /** What the sheet lies on, in a `box`. Defaults to a product photo. */
  children?: ReactNode;
}

const photo = (id: string, crop: string) =>
  `https://images.unsplash.com/photo-${id}?fit=crop&crop=focalpoint&fm=jpg&q=75&${crop}`;

const DEFAULT_ITEMS: OrderItem[] = [
  {
    id: "lamp",
    name: "Reading lamp",
    detail: "Graphite",
    price: 89,
    image: photo(
      "1507473885765-e6ed057f782c",
      "w=160&h=160&fp-x=0.42&fp-y=0.4&fp-z=1.4"
    ),
  },
  {
    id: "mug",
    name: "Everyday mug",
    detail: "White · Set of 2",
    price: 18,
    quantity: 2,
    image: photo(
      "1514228742587-6b1558fcca3d",
      "w=160&h=160&fp-x=0.3&fp-y=0.68&fp-z=1.9"
    ),
  },
  {
    id: "stool",
    name: "Counter stool",
    detail: "Washed oak · 65 cm",
    price: 120,
    image: photo(
      "1503602642458-232111445657",
      "w=160&h=160&fp-x=0.5&fp-y=0.58&fp-z=1.15"
    ),
  },
];

const SHOP_PHOTO = photo(
  "1503602642458-232111445657",
  "w=900&h=1000&fp-x=0.5&fp-y=0.55"
);

const DELIVERY = {
  standard: { label: "Standard", price: 0, eta: "3–5 days" },
  express: { label: "Express", price: 12, eta: "Tomorrow" },
} as const;

/** Visible height of the sheet at its first snap point. */
const PEEK_HEIGHT = 178;
/** Tallest the sheet gets, and the gap it keeps from the top of the screen. */
const MAX_SHEET_HEIGHT = 616;
const TOP_GAP = 24;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Each digit slides in the direction the total moved. */
const digitVariants = {
  enter: (direction: number) => ({ y: `${direction * 70}%`, opacity: 0 }),
  center: { y: "0%", opacity: 1 },
  exit: (direction: number) => ({ y: `${direction * -70}%`, opacity: 0 }),
} satisfies Variants;

const fadeVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
} satisfies Variants;

function RollingAmount({ value, format }: { value: number; format: string }) {
  const reduceMotion = useReducedMotion();
  const previous = useRef(value);
  const direction = value >= previous.current ? 1 : -1;

  useEffect(() => {
    previous.current = value;
  }, [value]);

  const chars = format.split("");

  return (
    <span className="relative inline-flex tabular-nums">
      <span className="sr-only">{format}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((char, index) => {
          // Keyed from the right so cents stay put when dollars gain a digit.
          const slot = chars.length - index;
          if (char < "0" || char > "9") {
            return <span key={`s${slot}`}>{char}</span>;
          }
          return (
            <span
              className="relative inline-flex overflow-hidden"
              key={`d${slot}`}
            >
              <AnimatePresence
                custom={direction}
                initial={false}
                mode="popLayout"
              >
                <motion.span
                  animate="center"
                  className="inline-block"
                  custom={direction}
                  exit="exit"
                  initial="enter"
                  key={char}
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  variants={reduceMotion ? fadeVariants : digitVariants}
                >
                  {char}
                </motion.span>
              </AnimatePresence>
            </span>
          );
        })}
      </span>
    </span>
  );
}

/** How long (ms) "paid" shows before the button is ready again. */
const PAID_MS = 2400;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** A product's picture, or its first letter when there is none. */
function Thumb({ item, className }: { item: OrderItem; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-center bg-cover bg-zinc-200 font-medium text-sm text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
        className
      )}
      style={item.image ? { backgroundImage: `url(${item.image})` } : undefined}
    >
      {item.image ? null : [...item.name][0]}
    </span>
  );
}

type Money = (value: number) => string;

function PayButton({
  paid,
  value,
  format,
  confirmLabel,
  confirmedLabel,
  onPay,
}: {
  paid: boolean;
  value: number;
  format: string;
  confirmLabel: string;
  confirmedLabel: string;
  onPay: () => void;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <button
      className={cn(
        "relative mt-4 flex h-12 w-full items-center justify-center rounded-2xl font-semibold text-[15px] text-white outline-none transition-colors duration-200 ease-out",
        "focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900",
        paid
          ? "bg-emerald-700"
          : "bg-orange-700 hover:bg-orange-800 active:bg-orange-900"
      )}
      onClick={onPay}
      type="button"
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2"
          exit={{ opacity: 0, y: reduceMotion ? 0 : -10 }}
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          key={paid ? "paid" : "pay"}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        >
          {paid ? (
            <>
              <Check
                aria-hidden="true"
                className="size-[18px]"
                strokeWidth={2.5}
              />
              {confirmedLabel}
            </>
          ) : (
            <>
              {confirmLabel}
              <RollingAmount format={format} value={value} />
            </>
          )}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function ItemList({ items, money }: { items: OrderItem[]; money: Money }) {
  return (
    <ul className="space-y-3 pt-2">
      {items.map((item) => (
        <li className="flex items-center gap-3" key={item.id}>
          <Thumb className="size-12 rounded-[14px]" item={item} />
          <div className="min-w-0 flex-1">
            <p
              className="truncate font-medium text-sm text-zinc-900 dark:text-zinc-100"
              title={item.name}
            >
              {item.name}
            </p>
            {item.detail ? (
              <p
                className="truncate text-[13px] text-zinc-500 dark:text-zinc-400"
                title={item.detail}
              >
                {item.detail}
              </p>
            ) : null}
          </div>
          <span className="text-sm text-zinc-900 tabular-nums dark:text-zinc-100">
            {money(item.price * (item.quantity ?? 1))}
          </span>
        </li>
      ))}
    </ul>
  );
}

function DeliveryPicker({
  value,
  money,
  onChange,
}: {
  value: DeliverySpeed;
  money: Money;
  onChange: (speed: DeliverySpeed) => void;
}) {
  const name = useId();
  return (
    <fieldset className="mt-5">
      <legend className="font-medium text-sm text-zinc-900 dark:text-zinc-100">
        Delivery
      </legend>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {(Object.keys(DELIVERY) as DeliverySpeed[]).map((speed) => {
          const option = DELIVERY[speed];
          const checked = value === speed;
          return (
            <label
              className={cn(
                "relative flex cursor-pointer flex-col rounded-2xl px-3.5 py-3 transition-[background-color,box-shadow] duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500",
                checked
                  ? "bg-orange-50 shadow-[inset_0_0_0_1.5px_var(--color-orange-600)] dark:bg-orange-500/10 dark:shadow-[inset_0_0_0_1.5px_var(--color-orange-500)]"
                  : "bg-zinc-100 hover:bg-zinc-200/70 dark:bg-zinc-800 dark:hover:bg-zinc-700/70"
              )}
              key={speed}
            >
              <input
                checked={checked}
                className="sr-only"
                name={name}
                onChange={() => onChange(speed)}
                type="radio"
                value={speed}
              />
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100">
                  {option.label}
                </span>
                <span className="text-[13px] text-zinc-900 tabular-nums dark:text-zinc-100">
                  {option.price === 0 ? "Free" : money(option.price)}
                </span>
              </span>
              <span className="mt-0.5 text-[13px] text-zinc-600 dark:text-zinc-400">
                {option.eta}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

interface ToggleProps {
  expanded: boolean;
  onToggle: () => void;
}

function SheetHandle({ expanded, onToggle }: ToggleProps) {
  return (
    <button
      aria-expanded={expanded}
      aria-label={expanded ? "Hide order details" : "Show order details"}
      className="group/handle flex h-7 w-full shrink-0 items-center justify-center rounded-t-[28px] outline-none"
      onClick={onToggle}
      type="button"
    >
      <span className="h-1 w-9 rounded-full bg-zinc-300 transition-[width,background-color] duration-200 ease-out group-hover/handle:w-12 group-hover/handle:bg-zinc-400 group-focus-visible/handle:w-12 group-focus-visible/handle:bg-zinc-900 dark:bg-zinc-700 dark:group-focus-visible/handle:bg-zinc-100 dark:group-hover/handle:bg-zinc-500" />
    </button>
  );
}

function PullHint({ expanded, onToggle }: ToggleProps) {
  return (
    <button
      className="mx-auto mt-1 flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] text-zinc-500 outline-none transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-100"
      onClick={onToggle}
      // The handle does the same for the keyboard.
      tabIndex={-1}
      type="button"
    >
      {expanded ? "Pull down to keep looking" : "Pull up for the details"}
      <ChevronUp
        aria-hidden="true"
        className={cn(
          "size-3.5 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          expanded && "rotate-180"
        )}
      />
    </button>
  );
}

function Totals({
  subtotal,
  shipping,
  tax,
  total,
  money,
}: Omit<OrderSummary, "delivery"> & { money: Money }) {
  return (
    <dl className="mt-5 space-y-1.5 text-sm tabular-nums">
      {[
        { label: "Subtotal", value: money(subtotal) },
        {
          label: "Delivery",
          value: shipping === 0 ? "Free" : money(shipping),
        },
        { label: "Estimated tax", value: money(tax) },
      ].map((line) => (
        <div
          className="flex justify-between text-zinc-500 dark:text-zinc-400"
          key={line.label}
        >
          <dt>{line.label}</dt>
          <dd>{line.value}</dd>
        </div>
      ))}
      <div className="flex justify-between pt-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
        <dt>Total</dt>
        <dd>{money(total)}</dd>
      </div>
    </dl>
  );
}

/** Height of the box or the window the sheet lives in; 0 until measured. */
function useAreaHeight(box: HTMLElement | null, onScreen: boolean) {
  const [areaHeight, setAreaHeight] = useState(0);
  useEffect(() => {
    if (onScreen) {
      const measure = () => setAreaHeight(window.innerHeight);
      measure();
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    if (!box) {
      return;
    }
    const observer = new ResizeObserver(() => setAreaHeight(box.offsetHeight));
    observer.observe(box);
    return () => observer.disconnect();
  }, [box, onScreen]);
  return areaHeight;
}

export default function SmoothDrawer({
  title = "Your order",
  description,
  items = DEFAULT_ITEMS,
  taxRate = 0.08,
  currency = "USD",
  locale = "en-US",
  confirmLabel = "Pay",
  confirmedLabel = "Paid, thank you",
  onConfirm,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  attach = "box",
  className,
  children,
  ...props
}: SmoothDrawerProps) {
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const expanded = expandedProp ?? internalExpanded;
  const [delivery, setDelivery] = useState<DeliverySpeed>("standard");
  const [paid, setPaid] = useState(false);
  // The box as state, because the sheet can only be placed once it exists.
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const paidTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const reduceMotion = useReducedMotion();
  const onScreen = attach === "screen";
  const areaHeight = useAreaHeight(box, onScreen);

  useEffect(() => () => clearTimeout(paidTimer.current), []);

  const money = useMemo(
    () => moneyFormatter(currency, locale),
    [currency, locale]
  );

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * (item.quantity ?? 1),
    0
  );
  const shipping = DELIVERY[delivery].price;
  const tax = Math.round(subtotal * taxRate * 100) / 100;
  const total = subtotal + shipping + tax;
  const itemCount = items.reduce((sum, item) => sum + (item.quantity ?? 1), 0);
  const arrival = delivery === "express" ? "Tomorrow" : "3–5 days";

  // Vaul measures snap points from the top of the window, so the sheet is
  // given an explicit height and the peek point is offset by the gap above it.
  const sheetHeight = Math.max(
    PEEK_HEIGHT,
    Math.min(MAX_SHEET_HEIGHT, areaHeight - TOP_GAP)
  );
  const snapPoints = useMemo(
    () => [`${PEEK_HEIGHT + Math.max(0, areaHeight - sheetHeight)}px`, 1],
    [areaHeight, sheetHeight]
  );

  const clearDragStyles = useCallback(() => {
    cancelAnimationFrame(frame.current);
    for (const el of [detailsRef.current, thumbsRef.current]) {
      if (el) {
        el.style.transition = "";
        el.style.opacity = "";
        el.style.translate = "";
      }
    }
  }, []);

  // Hand the details back to their class-driven transition.
  const setSnap = (next: boolean) => {
    clearDragStyles();
    if (next === expanded) {
      return;
    }
    if (expandedProp === undefined) {
      setInternalExpanded(next);
    }
    onExpandedChange?.(next);
  };

  // While Vaul drags the sheet, the details track its position directly.
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const sheet = event.currentTarget;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const details = detailsRef.current;
      if (!(details && sheet.classList.contains("vaul-dragging"))) {
        return;
      }
      // How far up the sheet is, from the total alone (0) to everything (1).
      const bottom = box?.getBoundingClientRect().bottom ?? window.innerHeight;
      const visible = bottom - sheet.getBoundingClientRect().top;
      const progress = clamp01(
        (visible - PEEK_HEIGHT) / (sheetHeight - PEEK_HEIGHT || 1)
      );
      details.style.transition = "none";
      details.style.opacity = String(progress);
      details.style.translate = reduceMotion
        ? ""
        : `0 ${Math.round((1 - progress) * 12)}px`;
      const thumbs = thumbsRef.current;
      if (thumbs) {
        thumbs.style.transition = "none";
        thumbs.style.opacity = String(clamp01(1 - progress * 2.5));
      }
    });
  };

  const handleConfirm = () => {
    if (paid) {
      return;
    }
    onConfirm?.({ delivery, subtotal, shipping, tax, total });
    setSnap(false);
    setPaid(true);
    paidTimer.current = setTimeout(() => setPaid(false), PAID_MS);
  };

  const sheet = areaHeight ? (
    // Vaul directly: the snap points are Vaul's. Always open and never modal,
    // so the page behind stays usable.
    <Drawer.Root
      activeSnapPoint={snapPoints[expanded ? 1 : 0]}
      container={onScreen ? undefined : box}
      dismissible={false}
      fadeFromIndex={0}
      modal={false}
      noBodyStyles
      open
      setActiveSnapPoint={(point) => setSnap(point === 1)}
      snapPoints={snapPoints}
    >
      {/* Vaul builds a modal dialog whatever `modal` says: it traps focus and
          hides the page from screen readers. The dialog around the sheet is
          this one instead, which does neither. */}
      <DialogRoot modal={false} open>
        <Drawer.Portal>
          <Drawer.Content
            className={cn(
              "inset-x-0 bottom-0 z-30 mx-auto mb-0! flex w-full max-w-[440px] flex-col rounded-t-[28px] bg-white outline-none dark:bg-zinc-900",
              "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_-12px_40px_-12px_rgb(0_0_0/0.3)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_-12px_40px_-12px_rgb(0_0_0/0.7)]",
              onScreen ? "fixed" : "absolute"
            )}
            onEscapeKeyDown={() => setSnap(false)}
            onOpenAutoFocus={(event) => event.preventDefault()}
            onPointerCancel={clearDragStyles}
            onPointerMove={handlePointerMove}
            onPointerUp={clearDragStyles}
            style={{ height: sheetHeight }}
          >
            <SheetHandle
              expanded={expanded}
              onToggle={() => setSnap(!expanded)}
            />

            <div className="shrink-0 px-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Drawer.Title className="font-semibold text-[17px] text-zinc-950 leading-6 tracking-tight dark:text-zinc-50">
                    {title}
                  </Drawer.Title>
                  <Drawer.Description className="text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
                    {description ??
                      `${itemCount} ${itemCount === 1 ? "item" : "items"} · ${arrival}`}
                  </Drawer.Description>
                </div>
                {/* What's inside, until the list itself comes into view. */}
                <div
                  className={cn(
                    "flex shrink-0 -space-x-3 transition-opacity duration-200 ease-out",
                    expanded && "opacity-0"
                  )}
                  ref={thumbsRef}
                >
                  {items.slice(0, 3).map((item) => (
                    <Thumb
                      className="size-11 rounded-[14px] ring-2 ring-white dark:ring-zinc-900"
                      item={item}
                      key={item.id}
                    />
                  ))}
                </div>
              </div>

              <PayButton
                confirmedLabel={confirmedLabel}
                confirmLabel={confirmLabel}
                format={money(total)}
                onPay={handleConfirm}
                paid={paid}
                value={total}
              />

              <PullHint
                expanded={expanded}
                onToggle={() => setSnap(!expanded)}
              />
            </div>

            <div
              className={cn(
                "min-h-0 flex-1 px-5 pb-5",
                "transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:translate-y-0",
                expanded
                  ? "translate-y-0 overflow-y-auto opacity-100"
                  : "translate-y-3 overflow-hidden opacity-0"
              )}
              inert={!expanded}
              ref={detailsRef}
            >
              <ItemList items={items} money={money} />

              <DeliveryPicker
                money={money}
                onChange={setDelivery}
                value={delivery}
              />

              <Totals
                money={money}
                shipping={shipping}
                subtotal={subtotal}
                tax={tax}
                total={total}
              />
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </DialogRoot>
    </Drawer.Root>
  ) : null;

  if (onScreen) {
    return sheet;
  }
  return (
    <div
      {...props}
      className={cn(
        "relative isolate h-[640px] w-full max-w-[420px] overflow-hidden rounded-[32px] bg-zinc-200 dark:bg-zinc-800",
        className
      )}
      ref={setBox}
    >
      {children ?? (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 bottom-[150px] bg-center bg-cover"
          style={{ backgroundImage: `url(${SHOP_PHOTO})` }}
        />
      )}
      {sheet}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-40 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]"
      />
    </div>
  );
}
