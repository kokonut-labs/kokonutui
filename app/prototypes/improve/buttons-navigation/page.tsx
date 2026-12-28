import type { Metadata } from "next";
import type { ReactNode } from "react";
import BellButton from "@/components/kokonutui/bell-button";
import CommandButton from "@/components/kokonutui/command-button";
import GradientButton from "@/components/kokonutui/gradient-button";
import HoldButton from "@/components/kokonutui/hold-button";
import MorphicNavbar from "@/components/kokonutui/morphic-navbar";
import SmoothDrawer from "@/components/kokonutui/smooth-drawer";
import TearButton from "@/components/kokonutui/tear-button";
import Toolbar from "@/components/kokonutui/toolbar";
import ActionSearchBarDemo from "@/components/mdx/demos/action-search-bar-demo";
import ParticleButtonDemo from "@/components/mdx/demos/particle-button-demo";
import BetterActionSearchBar from "./action-search-bar";
import BellButtonDemo from "./bell-button-demo";
import CommandButtonDemo from "./command-button-demo";
import BetterGradientButton from "./gradient-button";
import HoldButtonDemo from "./hold-button-demo";
import BetterMorphicNavbar from "./morphic-navbar";
import BetterParticleButtonDemo from "./particle-button-demo";
import BetterSmoothDrawer from "./smooth-drawer";
import BetterTearButton from "./tear-button";
import { ThemeToggle } from "./theme-toggle";
import BetterToolbar from "./toolbar";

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
              Pay Button is not here: its new pictures already shipped with the
              bug fixes.
            </p>
          </div>
          <ThemeToggle />
        </header>

        <Pair
          current={<MorphicNavbar />}
          improved={<BetterMorphicNavbar />}
          letter="A"
          name="Split Nav"
          what="A real site header now: a logo, softer links and one button. On a phone it folds to the current page and opens over the full width."
        />
        <Pair
          current={<SmoothDrawer />}
          improved={<BetterSmoothDrawer />}
          letter="B"
          name="Smooth Drawer"
          what="Product pictures instead of letters, and the sheet is already there with its total. Drag it up to see the whole order."
        />
        <Pair
          current={<ActionSearchBarDemo />}
          improved={
            <div className="flex min-h-[500px] w-full justify-center pt-2 sm:px-4 sm:pt-6">
              <BetterActionSearchBar defaultOpen />
            </div>
          }
          letter="C"
          name="Command Palette"
          what="Finds settings and people, and offers to ask AI with the same words. Type “settings”, then “where is my invoice”."
        />
        <Pair
          current={
            <div className="flex flex-col items-center gap-3">
              <HoldButton />
              <HoldButton variant="green" />
              <HoldButton holdDuration={2000} variant="grey" />
            </div>
          }
          improved={<HoldButtonDemo />}
          letter="D"
          name="Hold Button"
          what="A solid fill crosses the button while the row it deletes is struck through and turns grey. Let go early and both come back."
        />
        <Pair
          current={<ParticleButtonDemo />}
          improved={<BetterParticleButtonDemo />}
          letter="E"
          name="Particle Button"
          what="Coloured dots are pulled into the button while it saves, and all of them burst out when it is done."
        />
        <Pair
          current={
            <div className="flex flex-col items-center gap-6">
              <TearButton />
              <TearButton
                confirmedDescription="20% off applied at checkout"
                confirmedLabel="Coupon redeemed"
                description="Tear off to use 20% off"
                label="Redeem coupon"
                tone="muted"
              />
            </div>
          }
          improved={<BetterTearButton />}
          letter="F"
          name="Tear Button"
          what="One concert ticket to tear at the door, stamped once the stub is off. No more deleting a workspace."
        />
        <Pair
          current={<Toolbar />}
          improved={<BetterToolbar />}
          letter="G"
          name="Tool Dock"
          what="Every tool works: draw shapes, lines and freehand, write, comment, move things and pan. Backspace deletes, ⌘Z undoes."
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
          improved={<BellButtonDemo />}
          letter="H"
          name="Bell Button"
          what="The choice people know from YouTube: all, highlights only, or off. Each one rings differently, already when you point at it."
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
          what="Clean buttons until you hold ⌘: then every one on the page shows its shortcut at once."
        />
        <Pair
          current={
            <div className="flex flex-col gap-2">
              <GradientButton label="Gradient Button" />
              <GradientButton label="Gradient Button" variant="orange" />
              <GradientButton variant="purple">Gradient Button</GradientButton>
            </div>
          }
          improved={
            <div className="flex flex-wrap items-center justify-center gap-4">
              <BetterGradientButton />
              <BetterGradientButton label="Upgrade plan" variant="orange" />
              <BetterGradientButton label="Join the beta" variant="purple" />
            </div>
          }
          letter="J"
          name="Gradient Button"
          what="One deep colour, bold white text, and a light that leans towards your pointer before you even reach the button."
        />
      </div>
    </main>
  );
}
