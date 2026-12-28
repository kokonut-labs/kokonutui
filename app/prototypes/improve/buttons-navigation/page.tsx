import { Ticket, X } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import BellButton from "@/components/kokonutui/bell-button";
import CommandButton from "@/components/kokonutui/command-button";
import TearButton from "@/components/kokonutui/tear-button";
import BetterBellButton from "./bell-button";
import CommandButtonDemo from "./command-button-demo";
import BetterTearButton from "./tear-button";
import { ThemeToggle } from "./theme-toggle";

export const metadata: Metadata = {
  title: "Buttons and navigation: current and improved",
  robots: { index: false, follow: false },
};

function Side({
  tag,
  children,
}: {
  tag: "Current" | "Improved";
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <p
        className={
          tag === "Improved"
            ? "mb-3 font-medium text-orange-700 text-sm dark:text-orange-400"
            : "mb-3 text-sm text-zinc-500 dark:text-zinc-400"
        }
      >
        {tag}
      </p>
      <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center rounded-3xl bg-white p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-zinc-950 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]">
        {children}
      </div>
    </div>
  );
}

function Pair({
  letter,
  name,
  what,
  current,
  improved,
}: {
  letter: string;
  name: string;
  /** One line on what changed. */
  what: string;
  current: ReactNode;
  improved: ReactNode;
}) {
  return (
    <section className="mt-16" id={letter.toLowerCase()}>
      <h2 className="flex items-baseline gap-3 font-semibold text-xl text-zinc-950 tracking-tight dark:text-zinc-50">
        <span className="text-orange-700 dark:text-orange-400">{letter}</span>
        {name}
      </h2>
      <p className="mt-1.5 mb-6 max-w-[72ch] text-pretty text-base text-zinc-600 dark:text-zinc-400">
        {what}
      </p>
      <div className="grid gap-x-6 gap-y-8 lg:grid-cols-2">
        <Side tag="Current">{current}</Side>
        <Side tag="Improved">{improved}</Side>
      </div>
    </section>
  );
}

export default function Page() {
  return (
    <main className="min-h-dvh bg-zinc-50 px-4 py-10 sm:px-8 dark:bg-black">
      <div className="mx-auto max-w-[1440px]">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-balance font-semibold text-2xl text-zinc-950 tracking-tight dark:text-zinc-50">
              Buttons and navigation, current and improved
            </h1>
            <p className="mt-2 max-w-[64ch] text-pretty text-base text-zinc-600 dark:text-zinc-400">
              The three you wanted changed. The seven others you picked are now
              the real components.
            </p>
          </div>
          <ThemeToggle />
        </header>

        <Pair
          current={
            <div className="flex flex-col items-center gap-5">
              <TearButton />
              <TearButton
                confirmedDescription="20% off at checkout"
                confirmedLabel="Coupon redeemed"
                description="Tear off to use 20% off"
                icon={<Ticket aria-hidden="true" className="size-4" />}
                label="Redeem coupon"
                tone="muted"
              />
              <TearButton
                confirmedDescription="Active until January 31"
                confirmedLabel="Plan cancelled"
                description="Tear off to end your plan"
                icon={<X aria-hidden="true" className="size-4" />}
                label="Cancel Pro plan"
                tone="danger"
              />
            </div>
          }
          improved={
            <div className="flex flex-col items-center gap-5">
              <BetterTearButton />
              <BetterTearButton
                confirmedDescription="20% off at checkout"
                confirmedLabel="Coupon redeemed"
                description="Tear off to use 20% off"
                icon={<Ticket aria-hidden="true" className="size-[18px]" />}
                label="Redeem coupon"
                tone="green"
              />
              <BetterTearButton
                confirmedDescription="Active until January 31"
                confirmedLabel="Plan cancelled"
                description="Tear off to end your plan"
                icon={<X aria-hidden="true" className="size-[18px]" />}
                label="Cancel Pro plan"
                tone="danger"
              />
            </div>
          }
          letter="F"
          name="Tear Button"
          what="The same three tickets, with colour, bigger text and rounder corners. The stub lifts at the corner when you point at it, so you can see it tears."
        />
        <Pair
          current={
            <div className="flex flex-wrap items-center justify-center gap-4">
              <BellButton />
              <BellButton
                defaultSubscribed
                label="Follow"
                subscribedLabel="Following"
                variant="compact"
              />
              <BellButton label="Notifications" variant="icon" />
            </div>
          }
          improved={
            <div className="flex flex-wrap items-center justify-center gap-4">
              <BetterBellButton />
              <BetterBellButton defaultValue="all" variant="compact" />
              <BetterBellButton defaultValue="highlights" variant="icon" />
            </div>
          }
          letter="H"
          name="Bell Button"
          what="The three versions are back, in the new design: with a count, with a label, and the bell alone. Each one opens the choice of all, highlights only, or off."
        />
        <Pair
          current={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <CommandButton global={false} />
              <CommandButton shortcut="c">New issue</CommandButton>
              <CommandButton shortcut="shift+n">New project</CommandButton>
            </div>
          }
          improved={<CommandButtonDemo />}
          letter="I"
          name="Command Button"
          what="The buttons stay as they are. A small line below names a key to press, then says what it did."
        />
      </div>
    </main>
  );
}
