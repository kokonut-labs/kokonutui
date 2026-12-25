"use client";

import type { ComponentType } from "react";
import MiniCart from "@/components/kokonutui/mini-cart";
import PricingTable from "@/components/kokonutui/pricing-table";
import ProductCard from "@/components/kokonutui/product-card";
import ReviewSummary from "@/components/kokonutui/review-summary";
import ScratchCard from "@/components/kokonutui/scratch-card";
import ShoppingCart from "@/components/kokonutui/shopping-cart";
import StarRating from "@/components/kokonutui/star-rating";

interface Entry {
  name: string;
  note: string;
  Demo: ComponentType;
}

const BUILT: Entry[] = [
  { name: "Product Card", note: "Pick a color.", Demo: ProductCard },
  { name: "Mini Cart", note: "Open the pill.", Demo: MiniCart },
  { name: "Shopping Cart", note: "Flip the switch.", Demo: ShoppingCart },
  { name: "Star Rating", note: "Slide across.", Demo: StarRating },
  { name: "Review Summary", note: "Add your stars.", Demo: ReviewSummary },
  { name: "Scratch Card", note: "Scratch the foil.", Demo: ScratchCard },
];

function Title({ name, note }: Omit<Entry, "Demo">) {
  return (
    <div className="mb-6">
      <h3 className="font-medium text-[16px]">{name}</h3>
      <p className="mt-0.5 text-[14px] text-zinc-600 dark:text-zinc-400">
        {note}
      </p>
    </div>
  );
}

/** Every shop and pricing component on one page, to look at before release. */
export function Board() {
  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
      <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-10">
        <h1 className="text-balance font-semibold text-[34px] leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
          Shop and pricing
        </h1>
        <div className="mt-12 mb-20">
          <Title name="Pricing Table" note="Press a color." />
          <PricingTable className="mx-auto" />
        </div>
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-16 lg:grid-cols-2 xl:grid-cols-3">
          {BUILT.map(({ name, note, Demo }) => (
            <div key={name}>
              <Title name={name} note={note} />
              <Demo />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
