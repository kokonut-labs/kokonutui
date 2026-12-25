"use client";

import { useState } from "react";
import NestedSidebar from "@/components/kokonutui/nested-sidebar";

const PAGES: Record<string, [title: string, text: string]> = {
  quickstart: ["Quickstart", "Take a first test payment in five minutes."],
  install: ["Installation", "Add the package and set your two keys."],
  keys: ["API keys", "One key for the browser, one for your server."],
  payments: ["Accept a payment", "Send people to checkout and get them back."],
  plans: ["Plans and prices", "One plan can carry several prices."],
  trials: ["Free trials", "Start a subscription today and charge it later."],
  proration: ["Proration", "What people owe when they switch mid-month."],
  refunds: ["Refunds", "Give back all of a payment, or part of it."],
  invoices: ["Invoices", "Every charge leaves a PDF behind."],
  node: ["Node.js", "The server library, with types included."],
  python: ["Python", "Works with sync and async code."],
  react: ["React", "Checkout as a component on your own page."],
  events: ["Event types", "Everything we can tell your server about."],
  signatures: ["Verify signatures", "Make sure an event came from us."],
  support: ["Support", "Write to us, a person answers within a day."],
};

/** The sidebar beside a docs page, which takes the room when it folds. */
export default function NestedSidebarDemo() {
  const [page, setPage] = useState("trials");
  const [title, text] = PAGES[page];
  return (
    <div className="@container flex w-full max-w-3xl">
      <NestedSidebar onValueChange={setPage} value={page} />
      <article className="@xl:block hidden min-w-0 flex-1 border-zinc-200 border-l px-10 py-8 dark:border-zinc-800">
        <h3 className="text-balance font-semibold text-[24px] text-zinc-950 tracking-tight dark:text-zinc-50">
          {title}
        </h3>
        <p className="mt-2 text-pretty text-[15px] text-zinc-600 leading-7 dark:text-zinc-400">
          {text}
        </p>
      </article>
    </div>
  );
}
