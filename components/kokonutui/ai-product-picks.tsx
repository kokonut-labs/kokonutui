"use client";

/**
 * @author: @kokonutui
 * @description: AI Product Picks
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ProductFact {
  /** What the card says, such as "Tomorrow". */
  label: string;
  /** What it's sorted by. The lowest comes first. */
  rank: number;
}

export interface ProductPick {
  id: string;
  name: string;
  /** Already formatted, such as "$249". */
  price: string;
  image: string;
  alt: string;
  /** One fact for each thing you can sort by, under its id. */
  facts: Record<string, ProductFact>;
  /** Shown once it's chosen, such as ["Delivery", "Tomorrow, free"]. */
  details: [name: string, value: string][];
}

export interface AIProductPicksProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The user's message, drawn as a bubble. Only the demo draws one by default. */
  prompt?: string;
  /** What the assistant says above the products. */
  message?: string;
  /** Two or three products. A demo shows chairs when omitted. */
  products?: ProductPick[];
  /** What people can sort by. The first one is the assistant's own order. */
  sorts?: { id: string; label: string }[];
  onChoose?: (product: ProductPick | null) => void;
  /** Open your checkout here. Resolve once it has the product. */
  onCheckout?: (product: ProductPick) => Promise<void> | void;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const GLIDE = { type: "spring", stiffness: 380, damping: 36 } as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=480&h=560&fit=crop&fm=webp&q=78`;

const DEMO_SORTS = [
  { id: "match", label: "Best match" },
  { id: "price", label: "Price" },
  { id: "delivery", label: "Delivery" },
];

const DEMO: ProductPick[] = [
  {
    id: "alder",
    name: "Alder",
    price: "$279",
    image: photo("1598300042247-d088f8ab3a91"),
    alt: "Grey padded chair with a high back and oak legs",
    facts: {
      match: { label: "Highest back", rank: 1 },
      price: { label: "$21 under", rank: 279 },
      delivery: { label: "In 6 days", rank: 6 },
    },
    details: [
      ["Arrives", "In 6 days, free"],
      ["Returns", "30 days"],
    ],
  },
  {
    id: "fen",
    name: "Fen",
    price: "$249",
    image: photo("1580480055273-228ff5388ef8"),
    alt: "Low beige chair on a wooden swivel base",
    facts: {
      match: { label: "Widest seat", rank: 2 },
      price: { label: "$51 under", rank: 249 },
      delivery: { label: "Tomorrow", rank: 1 },
    },
    details: [
      ["Arrives", "Tomorrow, free"],
      ["Returns", "30 days"],
    ],
  },
  {
    id: "noor",
    name: "Noor",
    price: "$129",
    image: photo("1592078615290-033ee584e267"),
    alt: "Black shell chair with beech legs",
    facts: {
      match: { label: "Easy to move", rank: 3 },
      price: { label: "$171 under", rank: 129 },
      delivery: { label: "In 3 days", rank: 3 },
    },
    details: [
      ["Arrives", "In 3 days, free"],
      ["Returns", "14 days"],
    ],
  },
];

const DEMO_TEXT = {
  prompt: "A chair for reading, under $300",
  message: "Three fit. I’d take the Alder, its back is high enough to lean on.",
};

const demoCheckout = () => new Promise<void>((done) => setTimeout(done, 900));

type Order = "open" | "sending" | "sent";

export default function AIProductPicks({
  prompt,
  message,
  products = DEMO,
  sorts = DEMO_SORTS,
  onChoose,
  onCheckout = demoCheckout,
  className,
  ...props
}: AIProductPicksProps) {
  const isDemo = products === DEMO;
  const said = prompt ?? (isDemo ? DEMO_TEXT.prompt : undefined);
  const reply = message ?? (isDemo ? DEMO_TEXT.message : undefined);

  const [sort, setSort] = useState(sorts[0]?.id ?? "");
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [order, setOrder] = useState<Order>("open");
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const checkout = useRef<HTMLButtonElement>(null);
  const thumb = useId();

  const ranked = useMemo(
    () =>
      [...products].sort(
        (a, b) => (a.facts[sort]?.rank ?? 0) - (b.facts[sort]?.rank ?? 0)
      ),
    [products, sort]
  );
  const chosen = products.find((product) => product.id === chosenId) ?? null;
  const shown = chosen ? [chosen] : ranked;

  // Focus follows the choice: to the way out, then back to the same card.
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (chosenId) {
      checkout.current?.focus({ preventScroll: true });
    } else if (last.current) {
      cards.current.get(last.current)?.focus({ preventScroll: true });
    }
    last.current = chosenId;
  }, [chosenId]);

  const choose = (product: ProductPick | null) => {
    setChosenId(product?.id ?? null);
    setOrder("open");
    onChoose?.(product);
  };

  const pay = async () => {
    if (!chosen || order !== "open") {
      return;
    }
    setOrder("sending");
    try {
      await onCheckout(chosen);
      setOrder("sent");
    } catch {
      setOrder("open");
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn("flex w-full max-w-[460px] flex-col gap-4", className)}
      >
        {said && (
          <p className="max-w-[85%] self-end rounded-[20px] rounded-br-md bg-zinc-100 px-4 py-2.5 text-[15px] text-zinc-900 leading-6 dark:bg-white/[0.08] dark:text-zinc-100">
            {said}
          </p>
        )}
        {reply && (
          <p className="text-pretty text-[15px] text-zinc-800 leading-6 dark:text-zinc-200">
            {reply}
          </p>
        )}

        <div className="rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]">
          <fieldset
            className={cn(
              "flex gap-1 transition-opacity duration-200",
              chosen && "pointer-events-none opacity-40"
            )}
            disabled={Boolean(chosen)}
          >
            <legend className="sr-only">Sort by</legend>
            {sorts.map((one) => (
              <button
                aria-pressed={one.id === sort}
                className={cn(
                  "relative h-9 rounded-full px-3.5 font-medium text-[13px] text-zinc-500 transition-colors duration-150 hover:text-zinc-900 aria-pressed:text-zinc-900 dark:text-zinc-400 dark:aria-pressed:text-zinc-100 dark:hover:text-zinc-100",
                  FOCUS
                )}
                key={one.id}
                onClick={() => setSort(one.id)}
                type="button"
              >
                {one.id === sort && (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-zinc-100 dark:bg-white/[0.08]"
                    layoutId={thumb}
                    transition={GLIDE}
                  />
                )}
                <span className="relative">{one.label}</span>
              </button>
            ))}
          </fieldset>

          <div className="relative mt-3 grid grid-cols-3 gap-2">
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((product, i) => (
                <motion.button
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  aria-label={`${product.name}, ${product.price}, ${product.facts[sort]?.label ?? ""}`}
                  aria-pressed={product.id === chosenId}
                  className={cn("group rounded-[18px] text-left", FOCUS)}
                  exit={{
                    opacity: 0,
                    filter: "blur(4px)",
                    transition: { duration: 0.16 },
                  }}
                  initial={{ opacity: 0, filter: "blur(4px)" }}
                  key={product.id}
                  layout="position"
                  onClick={() => choose(chosen ? null : product)}
                  ref={(el) => {
                    if (el) {
                      cards.current.set(product.id, el);
                    } else {
                      cards.current.delete(product.id);
                    }
                  }}
                  transition={{ duration: 0.25, ease: EASE_OUT, layout: GLIDE }}
                  type="button"
                >
                  <span className="relative block h-[152px] overflow-hidden rounded-[18px] bg-zinc-100 after:absolute after:inset-0 after:rounded-[18px] after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] after:transition-shadow after:duration-150 hover:after:shadow-[inset_0_0_0_1.5px_rgb(0_0_0/0.4)] dark:bg-white/[0.06] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)] dark:hover:after:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.5)]">
                    {/* biome-ignore lint/performance/noImgElement: works without an image host in next.config */}
                    <img
                      alt={product.alt}
                      className="absolute inset-0 size-full object-cover"
                      height={560}
                      src={product.image}
                      width={480}
                    />
                  </span>
                  <span className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-2 px-1 font-medium text-[14px] text-zinc-900 leading-5 dark:text-zinc-100">
                    {product.name}
                    <span className="tabular-nums">{product.price}</span>
                  </span>
                  <Fact
                    lead={i === 0}
                    text={product.facts[sort]?.label ?? ""}
                  />
                </motion.button>
              ))}
              {chosen && (
                <motion.div
                  animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
                  className="col-span-2 flex flex-col pl-2"
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  initial={{ opacity: 0, filter: "blur(4px)", x: 10 }}
                  key="order"
                  transition={{ duration: 0.3, delay: 0.1, ease: EASE_OUT }}
                >
                  <dl className="pt-1 text-[14px]">
                    {[
                      ...chosen.details,
                      ["Total", chosen.price] as [string, string],
                    ].map(([name, value]) => (
                      <div
                        className="flex justify-between gap-3 border-zinc-950/[0.07] border-b py-2.5 leading-5 last:border-0 last:font-medium dark:border-white/[0.08]"
                        key={name}
                      >
                        <dt className="text-zinc-500 dark:text-zinc-400">
                          {name}
                        </dt>
                        <dd className="text-right text-zinc-900 tabular-nums dark:text-zinc-100">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-auto flex flex-col gap-1">
                    <button
                      aria-disabled={order !== "open"}
                      className={cn(
                        "grid h-10 place-items-center overflow-hidden rounded-full px-4 font-medium text-[14px] transition-colors duration-200",
                        order === "sent"
                          ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300"
                          : "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
                        FOCUS
                      )}
                      onClick={pay}
                      ref={checkout}
                      type="button"
                    >
                      <Label order={order} />
                    </button>
                    <button
                      className={cn(
                        "h-9 rounded-full px-4 font-medium text-[13px] text-zinc-500 transition-colors duration-150 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
                        FOCUS
                      )}
                      onClick={() => choose(null)}
                      type="button"
                    >
                      Back to all {products.length}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

/** The one fact that matters now. The best of the three is tinted. */
function Fact({ text, lead }: { text: string; lead: boolean }) {
  return (
    <span className="mt-0.5 grid px-1 pb-1 text-[13px] leading-5">
      <AnimatePresence initial={false}>
        <motion.span
          animate={{ opacity: 1, filter: "blur(0px)" }}
          className={cn(
            "col-start-1 row-start-1 truncate transition-colors duration-300",
            lead
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-zinc-500 dark:text-zinc-400"
          )}
          exit={{ opacity: 0, filter: "blur(3px)" }}
          initial={{ opacity: 0, filter: "blur(3px)" }}
          key={text}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const LABEL: Record<Order, string> = {
  open: "Check out",
  sending: "Opening checkout",
  sent: "In your checkout",
};

function Label({ order }: { order: Order }) {
  return (
    <AnimatePresence initial={false}>
      <motion.span
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        aria-live="polite"
        className="col-start-1 row-start-1 flex items-center gap-1.5 whitespace-nowrap"
        exit={{ opacity: 0, filter: "blur(3px)", y: -8 }}
        initial={{ opacity: 0, filter: "blur(3px)", y: 8 }}
        key={order}
        transition={{ duration: 0.22, ease: EASE_OUT }}
      >
        {order === "sent" && <Check aria-hidden="true" className="size-4" />}
        {LABEL[order]}
      </motion.span>
    </AnimatePresence>
  );
}
