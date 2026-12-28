import type { Metadata } from "next";
import type { ReactNode } from "react";
import MarkingMenu from "@/components/kokonutui/marking-menu";
import SlideTextButton from "@/components/kokonutui/slide-text-button";
import V0Button from "@/components/kokonutui/v0-button";
import CopyButton from "./copy-button";
import NavigationMenu from "./navigation-menu";
import OpenInAIButton from "./open-in-ai-button";
import { ThemeToggle } from "./theme-toggle";

export const metadata: Metadata = {
  title: "Buttons and navigation: before and after",
  robots: { index: false, follow: false },
};

function Side({
  tag,
  name,
  children,
}: {
  tag: "Now" | "New";
  name: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <p className="mb-3 flex items-baseline gap-2 text-sm">
        <span
          className={
            tag === "New"
              ? "font-medium text-orange-700 dark:text-orange-400"
              : "text-zinc-500 dark:text-zinc-400"
          }
        >
          {tag}
        </span>
        <span className="font-medium text-zinc-900 dark:text-zinc-100">
          {name}
        </span>
      </p>
      <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center rounded-3xl bg-white p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-zinc-950 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]">
        {children}
      </div>
    </div>
  );
}

function Pair({ why, children }: { why: string; children: ReactNode }) {
  return (
    <section className="mt-16">
      <p className="mb-6 max-w-[64ch] text-pretty text-base text-zinc-600 dark:text-zinc-400">
        {why}
      </p>
      <div className="grid gap-x-6 gap-y-8 lg:grid-cols-2">{children}</div>
    </section>
  );
}

export default function Page() {
  return (
    <main className="min-h-dvh bg-zinc-50 px-4 py-10 sm:px-8 dark:bg-black">
      <div className="mx-auto max-w-[1440px]">
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-balance font-semibold text-2xl text-zinc-950 tracking-tight dark:text-zinc-50">
            Buttons and navigation, before and after
          </h1>
          <ThemeToggle />
        </header>

        <Pair why="Every site needs a header menu, and almost nobody needs a radial one. Move across the names: one panel follows and resizes to fit.">
          <Side name="Marking Menu" tag="Now">
            <MarkingMenu />
          </Side>
          <Side name="Navigation Menu" tag="New">
            <div className="mb-auto w-full pb-[260px]">
              <NavigationMenu />
            </div>
          </Side>
        </Pair>

        <Pair why="The free site has no copy button. Click it: the letters pass the value along to the icon, which becomes a check.">
          <Side name="Slide Text Button" tag="Now">
            <SlideTextButton hoverText="Click to see more" />
          </Side>
          <Side name="Copy Button" tag="New">
            <CopyButton />
            <div className="mt-6 flex items-center gap-3">
              <CopyButton label="Copy invite link" />
              <CopyButton iconOnly />
            </div>
          </Side>
        </Pair>

        <Pair why="It opens the page in the assistant people already use, not only v0. Open the list and point at a name: the logo in the button rolls to it, and the choice is remembered.">
          <Side name="V0 Button" tag="Now">
            <V0Button />
          </Side>
          <Side name="Open in AI Button" tag="New">
            <OpenInAIButton url="https://kokonutui.com/docs/cards/now-playing" />
          </Side>
        </Pair>
      </div>
    </main>
  );
}
