import type { Metadata } from "next";
import { GlassButton } from "./button";
import { GlassCard } from "./card";
import { GlassLens } from "./lens";

export const metadata: Metadata = {
  title: "Liquid Glass prototypes",
  robots: { index: false },
};

const OPTIONS = [
  {
    name: "A. Card",
    how: "Hover the card, or tap the caption.",
    Demo: GlassCard,
  },
  {
    name: "B. Button",
    how: "Press Share, then pick a row.",
    Demo: GlassButton,
  },
  { name: "C. Zoom lens", how: "Move over the watch.", Demo: GlassLens },
];

export default function Page() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[1260px] content-center gap-x-8 gap-y-14 px-5 py-14 lg:grid-cols-3">
      {OPTIONS.map(({ name, how, Demo }) => (
        <section className="flex flex-col items-center gap-5" key={name}>
          <header className="w-full max-w-[380px]">
            <h2 className="font-semibold text-lg tracking-tight">{name}</h2>
            <p className="text-neutral-600 text-sm dark:text-neutral-400">
              {how}
            </p>
          </header>
          <Demo />
        </section>
      ))}
    </main>
  );
}
