"use client";

import { ArrowDownLeft, ArrowUpRight, Check } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { prefersReduced, Roll } from "./shared";

const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const PENDING = [
  { id: "a", from: "Acme Studio", note: "Invoice 1042", amount: 2480 },
  { id: "b", from: "Vercel", note: "Monthly plan", amount: -20 },
  { id: "c", from: "Mina Park", note: "Logo refresh", amount: 865.5 },
];

export default function BalanceDemo() {
  const [balance, setBalance] = useState(9312.48);
  const [up, setUp] = useState(true);
  const [done, setDone] = useState<string[]>([]);
  const card = useRef<HTMLDivElement>(null);
  const total = useRef<HTMLParagraphElement>(null);

  const settle = (id: string, amount: number, source: HTMLElement) => {
    setDone((d) => [...d, id]);
    const land = () => {
      setUp(amount > 0);
      setBalance((b) => Math.round((b + amount) * 100) / 100);
    };
    const root = card.current;
    if (!(root && total.current) || prefersReduced()) {
      land();
      return;
    }
    // Lift a copy of the amount off its row and drop it into the total.
    const box = root.getBoundingClientRect();
    const a = source.getBoundingClientRect();
    const b = total.current.getBoundingClientRect();
    const ghost = source.cloneNode(true) as HTMLElement;
    ghost.setAttribute("aria-hidden", "true");
    Object.assign(ghost.style, {
      position: "absolute",
      left: `${a.left - box.left}px`,
      top: `${a.top - box.top}px`,
      margin: "0",
      pointerEvents: "none",
      zIndex: "2",
    });
    root.append(ghost);
    const dx = b.left + b.width * 0.62 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const flight = ghost.animate(
      [
        { transform: "none", filter: "blur(0)", opacity: 1 },
        {
          transform: `translate(${dx * 0.35}px, ${dy * 0.72}px) scale(1.35)`,
          filter: "blur(0)",
          opacity: 1,
          offset: 0.62,
        },
        {
          transform: `translate(${dx}px, ${dy}px) scale(1.9)`,
          filter: "blur(6px)",
          opacity: 0,
        },
      ],
      { duration: 460, easing: "cubic-bezier(0.5, 0, 0.2, 1)" }
    );
    setTimeout(land, 330);
    flight.onfinish = () => ghost.remove();
  };

  return (
    <div
      className="relative w-full max-w-[380px] rounded-[28px] bg-white p-2 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-12px_rgb(0_0_0/0.16)] ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
      ref={card}
    >
      <div className="px-5 pt-5 pb-6">
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Available balance
        </p>
        <p
          className="mt-1 w-fit font-semibold text-[42px] text-zinc-900 leading-[1.15] tracking-[-0.035em] dark:text-white"
          ref={total}
        >
          <Roll
            text={money(balance)}
            tint={
              up
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }
            up={up}
          />
        </p>
      </div>
      <ul className="rounded-[20px] bg-zinc-100/80 p-1 dark:bg-zinc-800/60">
        {PENDING.map((row) => {
          const settled = done.includes(row.id);
          const Icon = row.amount > 0 ? ArrowDownLeft : ArrowUpRight;
          return (
            <li key={row.id}>
              <button
                className="group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-white focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset disabled:hover:bg-transparent dark:focus-visible:ring-white/50 dark:hover:bg-zinc-700/60 dark:disabled:hover:bg-transparent"
                disabled={settled}
                onClick={(e) => {
                  const amount =
                    e.currentTarget.querySelector<HTMLElement>("[data-amount]");
                  if (amount) {
                    settle(row.id, row.amount, amount);
                  }
                }}
                type="button"
              >
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-300",
                    settled
                      ? "bg-zinc-200 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400"
                      : "bg-white text-zinc-900 ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:text-white dark:ring-white/10"
                  )}
                >
                  {settled ? (
                    <Check className="size-4" />
                  ) : (
                    <Icon className="size-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate font-medium text-[14px] transition-colors duration-300",
                      settled
                        ? "text-zinc-500 dark:text-zinc-400"
                        : "text-zinc-900 dark:text-white"
                    )}
                  >
                    {row.from}
                  </span>
                  <span className="block truncate text-[12.5px] text-zinc-500 dark:text-zinc-400">
                    {settled ? "Settled" : row.note}
                  </span>
                </span>
                <span
                  className={cn(
                    "font-medium text-[14px] tabular-nums",
                    row.amount > 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-zinc-900 dark:text-white",
                    settled && "opacity-0"
                  )}
                  data-amount
                >
                  {row.amount > 0 ? "+" : "−"}
                  {money(Math.abs(row.amount))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex h-11 items-center justify-between px-4 text-[12.5px] text-zinc-500 dark:text-zinc-400">
        <span>
          {done.length === PENDING.length
            ? "All settled"
            : `${PENDING.length - done.length} waiting`}
        </span>
        <button
          className="relative rounded font-medium text-zinc-900 transition-opacity duration-150 after:absolute after:-inset-3 focus-visible:ring-2 focus-visible:ring-zinc-900/40 disabled:opacity-0 dark:text-white"
          disabled={done.length === 0}
          onClick={() => {
            setUp(false);
            setBalance(9312.48);
            setDone([]);
          }}
          type="button"
        >
          Start over
        </button>
      </div>
    </div>
  );
}
