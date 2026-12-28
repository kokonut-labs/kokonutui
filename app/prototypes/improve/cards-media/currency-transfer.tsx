"use client";

/**
 * @author: @dorianbaffier
 * @description: Currency Transfer
 * @version: 3.0.0
 * @date: 2026-10-15
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  CheckIcon,
  CopyIcon,
  LandmarkIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * A Notionists face by Zoish (CC0), drawn by DiceBear from the name. It sits
 * over the initials, so they still show if the image can't load.
 */
const face = (name: string) =>
  `url("https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5")`;

export type TransferStatus = "processing" | "completed" | "failed";

export interface TransferAccount {
  /** Amount sent from / received into this account. */
  amount: number;
  /** ISO currency code, e.g. "USD". */
  currency: string;
  /** Short symbol, e.g. "$". Defaults to the currency's own symbol. */
  symbol?: string;
  /** Bank or account name, e.g. "Chase Bank". */
  bank: string;
  /** Last digits of the account number, shown masked. */
  last4?: string;
  /** Account holder, shown on the receiving side, e.g. "Lena Fischer". */
  name?: string;
  /** The bank's logo, in place of the plain icon. */
  logo?: ReactNode;
  /** What's struck on the coin, in place of the currency's flag. */
  coin?: ReactNode;
}

export interface CurrencyTransferProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Sending account and amount. */
  from?: TransferAccount;
  /** Receiving account and amount. Its `name` labels the card. */
  to?: TransferAccount;
  /** Units of `to.currency` per one unit of `from.currency`. */
  rate?: number;
  /** Transaction reference, copyable from the footer. */
  txnId?: string;
  /** When the rate was locked, e.g. "10:45 AM". */
  timestamp?: string;
  /**
   * Controlled status. While "processing" the steps run up to the last
   * one and wait there. Leave unset for a demo that completes on its own.
   */
  status?: TransferStatus;
  /** BCP 47 locale for amounts, symbols and the rate. */
  locale?: string;
  /** Shows a Retry button when the transfer has failed. */
  onRetry?: () => void;
  className?: string;
}

const DEFAULT_FROM: TransferAccount = {
  amount: 500,
  currency: "USD",
  symbol: "$",
  bank: "Chase",
  last4: "4589",
};

const DEFAULT_TO: TransferAccount = {
  amount: 460,
  currency: "EUR",
  symbol: "€",
  bank: "Deutsche Bank",
  last4: "7823",
  name: "Lena Fischer",
};

const EASE_OUT_CSS = "cubic-bezier(0.23, 1, 0.32, 1)";
const EASE_IN_OUT_CSS = "cubic-bezier(0.77, 0, 0.175, 1)";
// Each step takes this long in the demo, and while processing.
const STEP_MS = 1100;
// Steps done at first render: the payment has already been taken.
const FIRST_DONE = 1;
// While processing, the run waits on the last step (arrival).
const WAIT_AT = 3;
const DIGIT_STAGGER_MS = 30;
// Longer than a UI transition on purpose: it is the one moment the card
// explains (the money changing currency), and it happens once.
const DIGIT_ROLL_MS = 550;
// How long the rail takes to reach the next step; that step's spinner
// waits for it, so progress reads as flowing down the line.
const RAIL_MS = 350;
const COPIED_MS = 1500;
const NOT_LETTER = /[^\p{L}]+/u;

function formatNumber(value: number, locale: string, digits: number) {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Decimals the currency is written with: 2 for most, 0 for yen or won. */
function currencyDigits(currency: string, locale: string) {
  try {
    return (
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
      }).resolvedOptions().maximumFractionDigits ?? 2
    );
  } catch {
    // Not an ISO 4217 code.
    return 2;
  }
}

const formatAmount = (account: TransferAccount, locale: string) =>
  formatNumber(
    account.amount,
    locale,
    currencyDigits(account.currency, locale)
  );

/** Four decimals, or four digits that matter when the rate is tiny. */
const formatRate = (rate: number, locale: string) =>
  rate >= 0.01
    ? formatNumber(rate, locale, 4)
    : new Intl.NumberFormat(locale, { maximumSignificantDigits: 4 }).format(
        rate
      );

function getCurrencySymbol(currency: string, locale: string) {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0);
    return (
      parts.find((part) => part.type === "currency")?.value ??
      currency.charAt(0)
    );
  } catch {
    // Not an ISO 4217 code.
    return currency.charAt(0);
  }
}

const symbolOf = (account: TransferAccount, locale: string) =>
  account.symbol ?? getCurrencySymbol(account.currency, locale);

const initialsOf = (name: string) =>
  name
    .split(NOT_LETTER)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => ([...part][0] ?? "").toUpperCase())
    .join("");

/**
 * An odometer: each digit is a 0-9 strip in a one-digit window, moved with
 * translateY. Columns are keyed from the right so a changing length keeps
 * them aligned, and the right-most column moves first.
 */
function RollingNumber({ value }: { value: string }) {
  const chars = Array.from(value);
  return (
    <span aria-hidden="true" className="inline-flex select-none tabular-nums">
      {chars.map((char, index) => {
        const fromRight = chars.length - index;
        const digit = Number.parseInt(char, 10);
        if (Number.isNaN(digit)) {
          return <span key={`s-${fromRight}`}>{char}</span>;
        }
        return (
          <span
            className="relative inline-block h-[1lh] overflow-hidden"
            key={`d-${fromRight}`}
          >
            {/* Sizes the window to one digit. */}
            <span className="invisible">0</span>
            <span
              // Reduced motion is handled in CSS, so the server and the
              // client render the same markup.
              className="absolute inset-x-0 top-0 flex flex-col motion-reduce:transition-none!"
              style={{
                transform: `translateY(${-digit * 10}%)`,
                transition: `transform ${DIGIT_ROLL_MS}ms ${EASE_OUT_CSS} ${(fromRight - 1) * DIGIT_STAGGER_MS}ms`,
              }}
            >
              {"0123456789".split("").map((n) => (
                <span className="h-[1lh]" key={n}>
                  {n}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

const starAt = (cx: number, cy: number, r: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const reach = i % 2 ? r * 0.4 : r;
    return `${(cx + Math.cos(angle) * reach).toFixed(2)} ${(cy + Math.sin(angle) * reach).toFixed(2)}`;
  }).join("L")}Z`;

const bands = (colors: string[], sizes: number[], upright = false) =>
  colors.map((color, i) => {
    const at = sizes.slice(0, i).reduce((sum, size) => sum + size, 0);
    return (
      <rect
        fill={color}
        height={upright ? 40 : sizes[i]}
        key={`${color}-${at}`}
        width={upright ? sizes[i] : 40}
        x={upright ? at : 0}
        y={upright ? 0 : at}
      />
    );
  });

/** Flags drawn for a round coin, on a 40 x 40 grid. */
const FLAGS: Record<string, ReactNode> = {
  USD: (
    <>
      <rect fill="#fff" height="40" width="40" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect
          fill="#C8313E"
          height={40 / 13}
          key={i}
          width="40"
          y={(i * 40) / 13}
        />
      ))}
      <rect fill="#2F3E75" height={(40 / 13) * 7} width="21" />
      {[5, 11, 17].flatMap((x) =>
        [5.5, 11, 16.5].map((y) => (
          <path d={starAt(x, y, 2)} fill="#fff" key={`${x}-${y}`} />
        ))
      )}
    </>
  ),
  EUR: (
    <>
      <rect fill="#1E45A8" height="40" width="40" />
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i * Math.PI) / 6;
        const x = 20 + Math.sin(angle) * 12;
        const y = 20 - Math.cos(angle) * 12;
        return <path d={starAt(x, y, 2.3)} fill="#FFD84D" key={x + y * 40} />;
      })}
    </>
  ),
  GBP: (
    <>
      <rect fill="#1F3A7D" height="40" width="40" />
      <path d="M0 0 40 40M40 0 0 40" stroke="#fff" strokeWidth="7" />
      <path d="M0 0 40 40M40 0 0 40" stroke="#C8313E" strokeWidth="2.5" />
      <path d="M20 0V40M0 20H40" stroke="#fff" strokeWidth="12" />
      <path d="M20 0V40M0 20H40" stroke="#C8313E" strokeWidth="7" />
    </>
  ),
  JPY: (
    <>
      <rect fill="#fff" height="40" width="40" />
      <circle cx="20" cy="20" fill="#BC2A3A" r="10" />
    </>
  ),
  KRW: (
    <>
      <rect fill="#fff" height="40" width="40" />
      <g transform="rotate(33.7 20 20)">
        <path d="M10 20a10 10 0 0 1 20 0z" fill="#CD2E3A" />
        <path d="M10 20a10 10 0 0 0 20 0z" fill="#1D4AA6" />
        <circle cx="15" cy="20" fill="#CD2E3A" r="5" />
        <circle cx="25" cy="20" fill="#1D4AA6" r="5" />
      </g>
    </>
  ),
  THB: bands(
    ["#A51931", "#fff", "#2D2A4A", "#fff", "#A51931"],
    [6.6, 6.7, 13.4, 6.7, 6.6]
  ),
  CHF: (
    <>
      <rect fill="#DA291C" height="40" width="40" />
      <path d="M20 9V31M9 20H31" stroke="#fff" strokeWidth="7" />
    </>
  ),
  SEK: (
    <>
      <rect fill="#1467A8" height="40" width="40" />
      <path d="M15 0V40M0 20H40" stroke="#FFD84D" strokeWidth="7" />
    </>
  ),
  CAD: (
    <>
      {bands(["#D52B1E", "#fff", "#D52B1E"], [10, 20, 10], true)}
      <path
        d="M20 9l2.200 4.200 2.600-1.300-1 5.600 3-2.600.8 2.200 3-.4-1.200 3 1.600 1-5.200 4.400.6 2.200-5.400-.8V31h-2v-4.500l-5.400.8.6-2.200L9 20.700l1.600-1-1.200-3 3 .4.8-2.200 3 2.600-1-5.600 2.600 1.300z"
        fill="#D52B1E"
      />
    </>
  ),
};

/** One side of the coin: its flag, or the currency's symbol. */
function CoinFace({
  account,
  locale,
  back = false,
}: {
  account: TransferAccount;
  locale: string;
  back?: boolean;
}) {
  const flag = account.coin ?? FLAGS[account.currency.toUpperCase()];
  return (
    <span
      className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-zinc-800 font-semibold text-2xl text-white [backface-visibility:hidden] dark:border-zinc-200"
      style={{ transform: `${back ? "rotateY(180deg) " : ""}translateZ(3px)` }}
    >
      {flag ? (
        <svg aria-hidden="true" className="size-full" viewBox="0 0 40 40">
          {flag}
        </svg>
      ) : (
        symbolOf(account, locale)
      )}
      {/* The struck edge, lit from above. */}
      <span className="absolute inset-0 rounded-full shadow-[inset_0_2px_2px_rgb(255_255_255/0.35),inset_0_-3px_5px_rgb(0_0_0/0.25)]" />
    </span>
  );
}

const EDGE = [-2, -1, 0, 1, 2];

// Where the coin is, across the card, and its size there: with the sender,
// in the middle while it converts, on its way, then on the recipient's face.
const COIN_AT = {
  back: "translateX(calc(-31cqw + 12px)) translateY(17px) scale(0.3)",
  middle: "translateX(0) translateY(0) scale(1)",
  leaving: "translateX(14cqw) translateY(0) scale(0.72)",
  home: "translateX(calc(31cqw + 29px)) translateY(17px) scale(0.32)",
};

/**
 * The money as a coin: it flips from one currency to the other, then crosses
 * to the recipient and stays on their picture.
 */
function Coin({
  from,
  to,
  at,
  converted,
  locale,
}: {
  from: TransferAccount;
  to: TransferAccount;
  at: keyof typeof COIN_AT;
  converted: boolean;
  locale: string;
}) {
  return (
    <span
      aria-hidden="true"
      className="absolute top-0 left-1/2 z-10 -ml-9 block size-18 [perspective:500px] motion-reduce:transition-none!"
      style={{
        transform: COIN_AT[at],
        transition: `transform 700ms ${EASE_IN_OUT_CSS}`,
      }}
    >
      <span
        className={cn(
          "block size-full [transform-style:preserve-3d]",
          converted &&
            "animate-[kokonutui-ct-hop_900ms_both] motion-reduce:animate-none"
        )}
      >
        <span
          className="relative block size-full [transform-style:preserve-3d] motion-reduce:transition-none!"
          style={{
            transform: `rotateY(${converted ? 900 : 0}deg)`,
            transition: `transform 1000ms ${EASE_OUT_CSS}`,
          }}
        >
          {EDGE.map((z) => (
            <span
              className="absolute inset-0 rounded-full bg-zinc-300 dark:bg-zinc-400"
              key={z}
              style={{ transform: `translateZ(${z}px)` }}
            />
          ))}
          <CoinFace account={from} locale={locale} />
          <CoinFace account={to} back locale={locale} />
        </span>
      </span>
    </span>
  );
}

/** One end of the transfer: who or where, and the account. */
function End({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <div className="flex w-[31%] flex-col items-center text-center">
      <span
        aria-hidden="true"
        className="relative flex size-13 items-center justify-center overflow-hidden rounded-full bg-white font-medium text-sm text-zinc-700 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-zinc-700 dark:text-zinc-200"
      >
        {children}
      </span>
      <p
        className="mt-2.5 w-full truncate font-medium text-[13px] text-zinc-900 leading-4 dark:text-zinc-100"
        title={title}
      >
        {title}
      </p>
      <p className="mt-0.5 h-4 w-full truncate text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
        {detail}
      </p>
    </div>
  );
}

const LINE_AT = { back: 0, middle: 0.5, leaving: 0.8, home: 1 };

const coinPlace = (status: TransferStatus, done: number) => {
  if (status === "failed") {
    return "back";
  }
  if (status === "completed") {
    return "home";
  }
  return done >= 3 ? "leaving" : "middle";
};

/** Two symbols in one cell, crossfading, so the amount never shifts. */
function SwapSymbol({
  from,
  to,
  showTo,
}: {
  from: string;
  to: string;
  showTo: boolean;
}) {
  const face =
    "col-start-1 row-start-1 text-right transition-[opacity,filter] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-[opacity]";
  return (
    <span aria-hidden="true" className="inline-grid">
      <span className={cn(face, showTo && "opacity-0 blur-[3px]")}>{from}</span>
      <span className={cn(face, !showTo && "opacity-0 blur-[3px]")}>{to}</span>
    </span>
  );
}

type StepState = "done" | "active" | "pending" | "failed";

function StepNode({ state }: { state: StepState }) {
  return (
    <span className="relative flex size-5 shrink-0 items-center justify-center">
      {/* Pending: an empty ring. Active: the ring with a turning arc. */}
      <span
        className={cn(
          "absolute inset-0 rounded-full border-[1.5px] transition-colors duration-200 ease-out",
          (state === "pending" || state === "active") &&
            "border-zinc-200 dark:border-zinc-700",
          state === "done" &&
            "border-zinc-900 bg-zinc-900 dark:border-zinc-100 dark:bg-zinc-100",
          state === "failed" && "border-red-500 bg-red-500"
        )}
      />
      {state === "active" && (
        // Fades in once the rail has arrived, then turns. A quick turn
        // reads as fast progress; reduced motion keeps the still arc.
        <span
          className="absolute inset-0 animate-[kokonutui-ct-in_200ms_ease-out_both] motion-reduce:animate-none"
          style={{ animationDelay: `${RAIL_MS - 100}ms` }}
        >
          <svg
            aria-hidden="true"
            className="size-full animate-spin text-zinc-900 [animation-duration:750ms] motion-reduce:animate-none dark:text-zinc-100"
            fill="none"
            viewBox="0 0 20 20"
          >
            <path
              d="M10 1.25A8.75 8.75 0 0 1 18.75 10"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.5"
            />
          </svg>
        </span>
      )}
      {state === "done" && (
        <svg
          aria-hidden="true"
          className="relative size-3 text-white dark:text-zinc-900"
          fill="none"
          viewBox="0 0 12 12"
        >
          {/* The tick draws once, as the step finishes. */}
          <path
            className="animate-[kokonutui-ct-draw_300ms_cubic-bezier(0.23,1,0.32,1)_both] motion-reduce:animate-none"
            d="M2.5 6.25 5 8.5l4.5-5"
            pathLength={1}
            stroke="currentColor"
            strokeDasharray="1"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.75"
          />
        </svg>
      )}
      {state === "failed" && (
        <XIcon
          aria-hidden="true"
          className="relative size-3 text-white"
          strokeWidth={3}
        />
      )}
    </span>
  );
}

/** The reference, with a copy button that confirms in place. */
function TxnId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const icon =
    "col-start-1 row-start-1 size-3 transition-[opacity,filter] duration-150 ease-out";
  return (
    <button
      aria-label={copied ? "Reference copied" : `Copy reference ${id}`}
      className="-mx-1.5 -my-1 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 font-mono text-zinc-600 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-400/50 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      onClick={() => {
        navigator.clipboard
          ?.writeText(id)
          .then(() => setCopied(true))
          .catch(() => {
            // Clipboard blocked (permissions, insecure origin): no tick.
          });
      }}
      type="button"
    >
      {id}
      <span aria-hidden="true" className="grid size-3 place-items-center">
        <CopyIcon
          className={cn(icon, copied ? "opacity-0 blur-[2px]" : "opacity-60")}
        />
        <CheckIcon
          className={cn(
            icon,
            "text-emerald-700 dark:text-emerald-400",
            copied ? "opacity-100" : "opacity-0 blur-[2px]"
          )}
          strokeWidth={3}
        />
      </span>
    </button>
  );
}

const STATUSES: TransferStatus[] = ["processing", "completed", "failed"];

const PILL: Record<TransferStatus, { label: string; className: string }> = {
  processing: {
    label: "In progress",
    className: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
  completed: {
    label: "Arrived",
    className:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  failed: {
    label: "Failed",
    className:
      "bg-red-500/10 text-red-700 dark:bg-red-400/10 dark:text-red-300",
  },
};

/**
 * Steps done so far. Runs a step at a time while processing and waits on
 * the last one; a fresh "processing" (a retry) starts over.
 */
function useProgress(status: TransferStatus) {
  const [progress, setProgress] = useState(FIRST_DONE);
  const [runFor, setRunFor] = useState(status);
  if (runFor !== status) {
    setRunFor(status);
    if (status === "processing") {
      setProgress(FIRST_DONE);
    }
  }
  useEffect(() => {
    if (status !== "processing" || progress >= WAIT_AT) {
      return;
    }
    const timer = setTimeout(() => setProgress((p) => p + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [status, progress]);
  return status === "completed" ? 4 : progress;
}

export default function CurrencyTransfer({
  from = DEFAULT_FROM,
  to = DEFAULT_TO,
  rate = 0.92,
  txnId = "TXN-DAB3UL494",
  timestamp = "10:45 AM",
  status,
  locale = "en-US",
  onRetry,
  className,
  ...props
}: CurrencyTransferProps = {}) {
  const isControlled = status !== undefined;
  const [demoStatus, setDemoStatus] = useState<TransferStatus>("processing");
  const current = status ?? demoStatus;
  const done = useProgress(current);

  // Demo only: once the run reaches the last step, the money arrives.
  useEffect(() => {
    if (isControlled || current !== "processing" || done < WAIT_AT) {
      return;
    }
    const timer = setTimeout(() => setDemoStatus("completed"), STEP_MS);
    return () => clearTimeout(timer);
  }, [isControlled, current, done]);

  // A failed transfer gives the money back in its own currency.
  const converted = done >= 2 && current !== "failed";
  const shown = converted ? to : from;
  const recipient = to.name ?? to.bank;
  const toAccount = `${to.bank}${to.last4 ? ` ••${to.last4}` : ""}`;
  const fromAccount = `${from.bank}${from.last4 ? ` ••${from.last4}` : ""}`;
  const rateText = `1 ${from.currency} = ${formatRate(rate, locale)} ${to.currency}`;
  const arrived = current === "completed";

  const steps = [
    { id: "paid", title: "Payment received", detail: `From ${fromAccount}` },
    { id: "converted", title: `Converted to ${to.currency}`, detail: rateText },
    { id: "sent", title: `Sent to ${to.bank}`, detail: toAccount },
    {
      id: "arrived",
      title: arrived ? "Arrived" : "Arriving",
      detail: arrived
        ? `${recipient} can use it now`
        : "Usually within a minute",
    },
  ];

  const stateOf = (index: number): StepState => {
    if (index < done) {
      return "done";
    }
    if (index === done) {
      return current === "failed" ? "failed" : "active";
    }
    return "pending";
  };

  return (
    <div
      {...props}
      className={cn(
        "mx-auto w-full max-w-sm rounded-[28px] bg-white p-5 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-800",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)]",
        className
      )}
    >
      {/* Tick draw and text blur-in; prefixed so they cannot clash with app
          CSS, and hoisted once however many cards are on the page. */}
      <style href="kokonutui-currency-transfer" precedence="default">
        {
          "@keyframes kokonutui-ct-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes kokonutui-ct-hop{0%,100%{transform:none}35%{transform:translateY(-14px)}}@keyframes kokonutui-ct-in{from{opacity:0;filter:blur(2px)}}"
        }
      </style>
      <output aria-live="polite" className="sr-only">
        {arrived &&
          `Transfer arrived. ${formatAmount(to, locale)} ${to.currency} to ${recipient}.`}
        {current === "failed" && `Transfer failed. Refunded to ${fromAccount}.`}
        {current === "processing" && steps[Math.min(done, 3)].title}
      </output>

      {/* The two ends, with the money between them. */}
      <div className="@container relative rounded-[20px] bg-zinc-100 px-2 pt-6 pb-4 dark:bg-zinc-800/60">
        <div className="relative flex justify-between">
          <span
            aria-hidden="true"
            className="absolute inset-x-[24%] top-[25px] h-0.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700"
          >
            <span
              className="absolute inset-0 origin-left bg-zinc-900 motion-reduce:transition-none! dark:bg-zinc-100"
              style={{
                transform: `scaleX(${LINE_AT[coinPlace(current, done)]})`,
                transition: `transform 700ms ${EASE_IN_OUT_CSS}`,
              }}
            />
          </span>
          <End
            detail={from.last4 ? `••${from.last4}` : from.currency}
            title={from.bank}
          >
            {from.logo ?? (
              <LandmarkIcon className="size-5" strokeWidth={1.75} />
            )}
          </End>
          <End
            detail={to.last4 ? `••${to.last4}` : to.currency}
            title={recipient}
          >
            {initialsOf(recipient)}
            {to.name ? (
              <span
                className="absolute inset-0 rounded-full bg-center bg-cover"
                style={{ backgroundImage: face(to.name) }}
              />
            ) : null}
          </End>
          <span className="absolute inset-x-0 -top-2.5">
            <Coin
              at={coinPlace(current, done)}
              converted={converted}
              from={from}
              locale={locale}
              to={to}
            />
          </span>
        </div>
      </div>

      {/* The amount converts in place, along with the coin. */}
      <div className="mt-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-4xl text-zinc-900 tracking-tight dark:text-zinc-50">
            <span className="sr-only">
              {formatAmount(shown, locale)} {shown.currency}
            </span>
            <SwapSymbol
              from={symbolOf(from, locale)}
              showTo={converted}
              to={symbolOf(to, locale)}
            />
            <RollingNumber value={formatAmount(shown, locale)} />
          </p>
        </div>
        {/* Every label sits in one cell, so the pill keeps its width and
            the words crossfade instead of snapping. */}
        <span
          className={cn(
            "mt-2 inline-grid h-6 shrink-0 items-center rounded-full px-2 font-medium text-[11px] transition-colors duration-200 ease-out",
            PILL[current].className
          )}
        >
          {STATUSES.map((key) => (
            <span
              aria-hidden={key !== current}
              className={cn(
                "col-start-1 row-start-1 text-center transition-[opacity,filter] duration-200 ease-out motion-reduce:transition-[opacity]",
                key === current ? "opacity-100" : "opacity-0 blur-[2px]"
              )}
              key={key}
            >
              {PILL[key].label}
            </span>
          ))}
        </span>
      </div>
      <p className="mt-1 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
        {formatAmount(from, locale)} {from.currency} sent ·{" "}
        {formatAmount(to, locale)} {to.currency} received
      </p>

      <ol className="mt-6">
        {steps.map((step, index) => {
          const state = stateOf(index);
          const last = index === steps.length - 1;
          return (
            <li className="flex gap-3" key={step.id}>
              <div className="flex flex-col items-center">
                <StepNode state={state} />
                {!last && (
                  // When a step finishes, the rail runs down to the next one.
                  <span className="relative my-1 w-[1.5px] flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <span
                      className={cn(
                        "absolute inset-0 origin-top bg-zinc-900 transition-[scale] motion-reduce:transition-none dark:bg-zinc-100",
                        index < done ? "scale-y-100" : "scale-y-0"
                      )}
                      style={{
                        transitionDuration: `${RAIL_MS}ms`,
                        transitionTimingFunction: EASE_IN_OUT_CSS,
                      }}
                    />
                  </span>
                )}
              </div>
              <div className={cn("min-w-0 flex-1", !last && "pb-4")}>
                <p
                  className={cn(
                    "text-sm leading-5 transition-colors duration-200 ease-out",
                    state === "pending"
                      ? "text-zinc-500 dark:text-zinc-400"
                      : "text-zinc-900 dark:text-zinc-100",
                    state === "failed" && "text-red-600 dark:text-red-400"
                  )}
                >
                  {/* Keyed, so changed words blur in rather than snap. */}
                  <span
                    className="block animate-[kokonutui-ct-in_200ms_ease-out_both] motion-reduce:animate-none"
                    key={state === "failed" ? "failed" : step.title}
                  >
                    {state === "failed" ? "Couldn't complete" : step.title}
                  </span>
                </p>
                <p
                  className={cn(
                    "mt-0.5 text-xs tabular-nums transition-colors duration-200 ease-out",
                    state === "pending"
                      ? "text-zinc-500 dark:text-zinc-400"
                      : "text-zinc-500 dark:text-zinc-400"
                  )}
                >
                  <span
                    className="block animate-[kokonutui-ct-in_200ms_ease-out_both] motion-reduce:animate-none"
                    key={state === "failed" ? "failed" : step.detail}
                  >
                    {state === "failed"
                      ? `Refunded to ${fromAccount}`
                      : step.detail}
                  </span>
                </p>
                {state === "failed" && onRetry && (
                  <button
                    className="mt-2 inline-flex h-7 animate-[kokonutui-ct-in_200ms_ease-out_150ms_both] items-center gap-1.5 rounded-md bg-zinc-900 px-2.5 font-medium text-white text-xs transition-colors duration-150 hover:bg-zinc-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-400/50 motion-reduce:animate-none dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                    onClick={onRetry}
                    type="button"
                  >
                    <RotateCcwIcon aria-hidden="true" className="size-3" />
                    Retry
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex items-center justify-between border-zinc-100 border-t pt-4 text-xs dark:border-zinc-800">
        <TxnId id={txnId} />
        <span className="text-zinc-500 dark:text-zinc-400">
          Rate locked {timestamp}
        </span>
      </div>
    </div>
  );
}
