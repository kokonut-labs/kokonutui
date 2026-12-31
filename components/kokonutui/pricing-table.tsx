"use client";

/**
 * @author: @dorianbaffier
 * @description: Pricing Table
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowRight } from "lucide-react";
import {
  type ComponentProps,
  type CSSProperties,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface PricingPlan {
  id: string;
  name: string;
  /** Who the plan is for, in a few words. */
  description?: string;
  /** A number is shown as money. Text, such as "Custom", is shown as it is. */
  price: number | string;
  /** Shown after the price. Pass "" for none. */
  period?: string;
  features: string[];
  /** Label of the button. */
  action?: string;
  /** Turns the button into a link. */
  href?: string;
  /** Color of the panel, any light CSS color. Text on it is dark. */
  color?: string;
}

export interface PricingTableProps
  extends Omit<ComponentProps<"section">, "children" | "defaultValue"> {
  plans?: PricingPlan[];
  /** Id of the open plan. Leave out to let the table keep its own. */
  value?: string;
  /** Id of the plan that starts open. The second one if left out. */
  defaultValue?: string;
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts, such as "fr-FR". */
  locale?: string;
  onValueChange?: (id: string) => void;
  /** The button of the open plan was pressed. */
  onChoose?: (plan: PricingPlan) => void;
  className?: string;
}

const COLORS = ["#d5dfc3", "#f6b99d", "#b8cdeb", "#e6cfe3", "#bfdcd6"];
const GAP = 8;

const DEFAULT_PLANS: PricingPlan[] = [
  {
    id: "solo",
    name: "Solo",
    description: "For your own projects.",
    price: 0,
    features: ["3 projects", "1 GB of files", "Share by link"],
    action: "Start free",
  },
  {
    id: "studio",
    name: "Studio",
    description: "For people who do this for a living.",
    price: 18,
    features: [
      "Unlimited projects",
      "100 GB of files",
      "Your own domain",
      "Client comments",
    ],
  },
  {
    id: "agency",
    name: "Agency",
    description: "For a team with many clients.",
    price: 54,
    features: [
      "Everything in Studio",
      "10 people included",
      "Roles and approvals",
      "Same-day support",
    ],
  },
];

const CURRENCY_CODE = /^[a-z]{3}$/i;

/** Formats money for a currency code ("EUR"), or a symbol ("€") put in front. */
function moneyFormatter(currency: string, locale: string) {
  const isCode = CURRENCY_CODE.test(currency);
  return (value: number) => {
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
}

/** A closed panel: a name, a price, and all of it is the button. */
function Closed({
  open,
  onOpen,
  plan,
  price,
}: {
  open: boolean;
  onOpen: () => void;
  plan: PricingPlan;
  price: string;
}) {
  return (
    <button
      aria-expanded={open}
      aria-label={`${plan.name}, ${price} ${plan.period ?? "a month"}`.trim()}
      className={cn(
        "absolute inset-0 z-10 flex cursor-pointer items-center justify-between gap-4 rounded-[inherit] px-7 text-left transition-[opacity,background-color] hover:bg-black/[0.04]",
        "@xl/pricing:flex-col @xl/pricing:items-start @xl/pricing:px-5 @xl/pricing:py-7",
        "outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset",
        open
          ? "pointer-events-none opacity-0 duration-100"
          : "opacity-100 delay-150 duration-250"
      )}
      inert={open}
      onClick={onOpen}
      type="button"
    >
      <span className="max-w-full truncate font-medium text-[17px]">
        {plan.name}
      </span>
      <span className="@xl/pricing:text-(length:--small-wide) text-(length:--small) whitespace-nowrap font-semibold tabular-nums leading-none tracking-[-0.04em]">
        {price}
      </span>
    </button>
  );
}

function Action({
  plan,
  onChoose,
}: {
  plan: PricingPlan;
  onChoose?: (plan: PricingPlan) => void;
}) {
  const label = plan.action ?? `Choose ${plan.name}`;
  const shared = {
    "aria-label": label,
    className:
      "flex size-13 shrink-0 items-center justify-center gap-2 rounded-full bg-zinc-900 font-medium text-[15px] text-white outline-hidden transition-colors hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 @lg/plan:w-auto @lg/plan:max-w-52 @lg/plan:px-5",
    onClick: () => onChoose?.(plan),
  };
  const content = (
    <>
      <span className="@max-lg/plan:hidden truncate">{label}</span>
      <ArrowRight aria-hidden="true" className="size-[18px] shrink-0" />
    </>
  );
  return plan.href ? (
    <a href={plan.href} {...shared}>
      {content}
    </a>
  ) : (
    <button type="button" {...shared}>
      {content}
    </button>
  );
}

/** Everything about one plan, laid out at the width it will have once open. */
function Details({
  open,
  plan,
  price,
  headingRef,
  onChoose,
}: {
  open: boolean;
  plan: PricingPlan;
  price: string;
  headingRef: Ref<HTMLHeadingElement>;
  onChoose?: (plan: PricingPlan) => void;
}) {
  const period = plan.period ?? "a month";
  return (
    <div className="@container/plan h-full @xl/pricing:w-(--open) w-[100cqw]">
      <div
        className={cn(
          "flex @xl/pricing:h-full @xl/pricing:min-h-[484px] min-h-[432px] flex-col justify-between gap-10 @xl/pricing:p-9 p-7 transition-opacity motion-reduce:transition-none",
          open ? "opacity-100 delay-100 duration-350" : "opacity-0 duration-100"
        )}
      >
        <div>
          <h3
            className="font-semibold text-[28px] leading-none tracking-[-0.03em] outline-hidden"
            ref={headingRef}
            tabIndex={-1}
          >
            {plan.name}
          </h3>
          {plan.description && (
            <p className="mt-2 text-pretty text-[16px] text-zinc-900/75">
              {plan.description}
            </p>
          )}
          <ul className="@xl/pricing:mt-8 mt-6 text-[15px]">
            {plan.features.map((feature, i) => (
              <li
                className={cn(
                  "border-zinc-900/15 border-t py-2.5 transition-[opacity,translate] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                  open
                    ? "translate-x-0 opacity-100 duration-400"
                    : "translate-x-4 opacity-0 duration-100"
                )}
                key={feature}
                style={{
                  transitionDelay: open
                    ? `${140 + Math.min(i, 8) * 40}ms`
                    : undefined,
                }}
              >
                {feature}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-end justify-between gap-4">
          <p className="flex min-w-0 flex-1 flex-wrap items-end gap-x-2 gap-y-3">
            <span className="text-(length:--price) @lg/plan:text-(length:--price-wide) whitespace-nowrap font-semibold leading-[0.78] tracking-[-0.06em]">
              {price}
            </span>
            {period && (
              <span className="whitespace-nowrap text-[14px] text-zinc-900/75 leading-none">
                {period}
              </span>
            )}
          </p>
          <Action onChoose={onChoose} plan={plan} />
        </div>
      </div>
    </div>
  );
}

/**
 * Plans as panels of color. The open one says everything in big type, the
 * others wait at the side with a name and a price. Press one and it opens
 * while the rest step aside. In a narrow space the panels stack.
 */
export default function PricingTable({
  plans = DEFAULT_PLANS,
  value,
  defaultValue,
  currency = "USD",
  locale = "en-US",
  onValueChange,
  onChoose,
  className,
  style,
  ...props
}: PricingTableProps) {
  const [own, setOwn] = useState(
    defaultValue ?? (plans[1] ?? plans[0])?.id ?? ""
  );
  const headings = useRef(new Map<string, HTMLElement>());
  const moveFocus = useRef(false);

  const active = value ?? own;
  const money = moneyFormatter(currency, locale);
  const others = Math.max(1, plans.length - 1);
  // The open plan always keeps close to half of the row.
  const closed = `${Math.min(17, 56 / others)}cqw`;

  // The button you pressed is gone once its panel opens, so focus goes in.
  useEffect(() => {
    if (moveFocus.current) {
      moveFocus.current = false;
      headings.current.get(active)?.focus({ preventScroll: true });
    }
  }, [active]);

  const show = (id: string) => {
    moveFocus.current = true;
    setOwn(id);
    onValueChange?.(id);
  };

  return (
    <section
      aria-label="Plans"
      {...props}
      className={cn("@container/pricing w-full max-w-[920px]", className)}
      style={style}
    >
      <div
        className="flex @xl/pricing:flex-row flex-col text-zinc-900"
        style={
          {
            gap: GAP,
            "--closed": closed,
            "--open": `calc(100cqw - ${others} * (${closed} + ${GAP}px))`,
          } as CSSProperties
        }
      >
        {plans.map((plan, i) => {
          const open = plan.id === active;
          const price =
            typeof plan.price === "number" ? money(plan.price) : plan.price;
          // About how wide the price is, in ems.
          const chars = (price.length * 0.62).toFixed(2);
          return (
            <article
              className={cn(
                "relative grid min-h-[84px] @xl/pricing:grid-rows-[1fr] overflow-hidden rounded-[32px] transition-[grid-template-rows,width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
                open
                  ? "@xl/pricing:w-(--open) grid-rows-[1fr]"
                  : "@xl/pricing:w-(--closed) grid-rows-[0fr]"
              )}
              key={plan.id}
              style={
                {
                  backgroundColor: plan.color ?? COLORS[i % COLORS.length],
                  // Long prices shrink to fit their panel, beside the button.
                  "--price": `min(72px, calc((100cqw - 124px) / ${chars}))`,
                  "--price-wide": `min(104px, calc((100cqw - 300px) / ${chars}))`,
                  "--small": `min(34px, calc((55cqw - 32px) / ${chars}))`,
                  "--small-wide": `min(34px, calc((var(--closed) - 40px) / ${chars}))`,
                } as CSSProperties
              }
            >
              <Closed
                onOpen={() => show(plan.id)}
                open={open}
                plan={plan}
                price={price}
              />
              <div className="min-h-0 overflow-hidden" inert={!open}>
                <Details
                  headingRef={(el) => {
                    if (el) {
                      headings.current.set(plan.id, el);
                    } else {
                      headings.current.delete(plan.id);
                    }
                  }}
                  onChoose={onChoose}
                  open={open}
                  plan={plan}
                  price={price}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
