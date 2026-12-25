"use client";

import type { ComponentType } from "react";
import { CartFan } from "./cart-fan";
import { CartLater } from "./cart-later";
import { CartParcels } from "./cart-parcels";
import { CouponInline } from "./coupon-inline";
import { CouponScratch } from "./coupon-scratch";
import { CouponTicket } from "./coupon-ticket";
import { PricingList } from "./pricing-list";
import { PricingSeats } from "./pricing-seats";
import { PricingTime } from "./pricing-time";
import { ProductColours } from "./product-colours";
import { ProductDetails } from "./product-details";
import { ProductSizes } from "./product-sizes";
import { StarsPaper } from "./stars-paper";
import { StarsSummary } from "./stars-summary";
import { StarsWave } from "./stars-wave";

interface Direction {
  name: string;
  note: string;
  Demo: ComponentType;
}

const SETS: { id: string; title: string; directions: Direction[] }[] = [
  {
    id: "product-card",
    title: "Product Card",
    directions: [
      {
        name: "Colours",
        note: "Pick a swatch. The colour floods the photo from there.",
        Demo: ProductColours,
      },
      {
        name: "Close-ups",
        note: "Slide across the photo. One photo does a gallery's work.",
        Demo: ProductDetails,
      },
      {
        name: "Sizes",
        note: "Press Add to bag. The sizes are inside the button.",
        Demo: ProductSizes,
      },
    ],
  },
  {
    id: "shopping-cart",
    title: "Shopping Cart",
    directions: [
      {
        name: "Pile",
        note: "Open the pill. The photos deal out into rows.",
        Demo: CartFan,
      },
      {
        name: "Parcels",
        note: "Flip the switch. Two parcels close into one box.",
        Demo: CartParcels,
      },
      {
        name: "Shelf",
        note: "Press Later, then tap the shelf to bring it back.",
        Demo: CartLater,
      },
    ],
  },
  {
    id: "pricing-table",
    title: "Pricing Table",
    directions: [
      {
        name: "Team size",
        note: "Drag the bars. The frame moves to the cheapest plan.",
        Demo: PricingSeats,
      },
      {
        name: "Short list",
        note: "Pick a row. It opens to show what you get.",
        Demo: PricingList,
      },
      {
        name: "How long",
        note: "Drag the time. The cheapest way to pay climbs up.",
        Demo: PricingTime,
      },
    ],
  },
  {
    id: "star-rating",
    title: "Star Rating",
    directions: [
      {
        name: "Wave",
        note: "Slide across. Half stars, and the row swells under you.",
        Demo: StarsWave,
      },
      {
        name: "Your vote",
        note: "Rate it. Your star joins its bar and moves the average.",
        Demo: StarsSummary,
      },
      {
        name: "Paper",
        note: "Pick a star. They turn over one after the other.",
        Demo: StarsPaper,
      },
    ],
  },
  {
    id: "coupon-code-input",
    title: "Coupon Code Input",
    directions: [
      {
        name: "Ticket",
        note: "Press Apply. Then try AUTUMN15, or anything else.",
        Demo: CouponTicket,
      },
      {
        name: "In the summary",
        note: "Add HELLO20. The field shrinks into a tag.",
        Demo: CouponInline,
      },
      { name: "Scratch card", note: "Scratch the foil.", Demo: CouponScratch },
    ],
  },
];

export function Board() {
  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
      <header className="mx-auto max-w-[1400px] px-5 pt-14 pb-4 sm:px-10">
        <h1 className="text-balance font-semibold text-[34px] leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
          Shop and pricing components
        </h1>
        <p className="mt-3 max-w-[58ch] text-[16px] text-zinc-600 leading-relaxed dark:text-zinc-400">
          Five components, three directions each. Everything works, so press,
          drag and type.
        </p>
        <nav aria-label="Components" className="mt-6 flex flex-wrap gap-2">
          {SETS.map((set) => (
            <a
              className="flex h-10 items-center rounded-full bg-white px-4 font-medium text-[14px] ring-1 ring-zinc-200 transition-colors hover:bg-zinc-100 dark:bg-white/5 dark:ring-white/10 dark:hover:bg-white/10"
              href={`#${set.id}`}
              key={set.id}
            >
              {set.title}
            </a>
          ))}
        </nav>
      </header>
      {SETS.map((set) => (
        <section
          className="mx-auto max-w-[1400px] px-5 py-14 sm:px-10"
          id={set.id}
          key={set.id}
        >
          <h2 className="font-semibold text-[26px] tracking-[-0.02em]">
            {set.title}
          </h2>
          <div
            className={
              set.id === "pricing-table"
                ? "mt-8 grid grid-cols-1 items-start gap-x-8 gap-y-14 lg:grid-cols-2"
                : "mt-8 grid grid-cols-1 items-start gap-x-8 gap-y-14 lg:grid-cols-2 xl:grid-cols-3"
            }
          >
            {set.directions.map(({ name, note, Demo }, i) => (
              <div data-direction={`${set.id}-${i + 1}`} key={name}>
                <div className="mb-5">
                  <h3 className="font-medium text-[16px]">
                    {String.fromCharCode(65 + i)}. {name}
                  </h3>
                  <p className="mt-0.5 max-w-[44ch] text-[14px] text-zinc-600 dark:text-zinc-400">
                    {note}
                  </p>
                </div>
                <Demo />
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
