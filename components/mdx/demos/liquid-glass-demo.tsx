"use client";

import {
  Bookmark,
  Building2,
  MountainSnow,
  TreePine,
  Waves,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import LiquidGlassTabBar, {
  LiquidGlass,
} from "@/components/kokonutui/liquid-glass";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "coast", label: "Coast", icon: Waves },
  { id: "peaks", label: "Peaks", icon: MountainSnow },
  { id: "city", label: "City", icon: Building2 },
  { id: "forest", label: "Forest", icon: TreePine },
];

const PLACES: Record<string, { name: string; photo: string }[]> = {
  coast: [
    { name: "Low tide", photo: "1505142468610-359e7d316be0" },
    { name: "First light", photo: "1507525428034-b723cf961d3e" },
    { name: "Open water", photo: "1518837695005-2083093ee35b" },
  ],
  peaks: [
    { name: "Above the clouds", photo: "1506905925346-21bda4d32df4" },
    { name: "North face", photo: "1454496522488-7a8e488e8606" },
    { name: "Night on the ridge", photo: "1519681393784-d120267933ba" },
  ],
  city: [
    { name: "Shinjuku, late", photo: "1503899036084-c55cdd92da26" },
    { name: "Tokyo Tower", photo: "1513407030348-c983a97b98d8" },
    { name: "Sunrise downtown", photo: "1480714378408-67cf0d13bc1b" },
  ],
  forest: [
    { name: "The old path", photo: "1441974231531-c6227db76b6e" },
    { name: "Still lake", photo: "1473448912268-2022ce9509d8" },
    { name: "Last sun", photo: "1511497584788-876760111969" },
  ],
};

/** Docs demo only: a page of photos for the glass to float over. */
export default function LiquidGlassDemo() {
  const [tab, setTab] = useState("coast");
  const [saved, setSaved] = useState<string[]>([]);
  const isSaved = saved.includes(tab);

  return (
    <div className="relative h-[560px] w-full max-w-[440px] overflow-hidden rounded-[36px] bg-neutral-200 dark:bg-neutral-900">
      {TABS.map(({ id, label }) => (
        // Every page stays mounted, so a new tab never flashes empty.
        <section
          aria-label={`${label} photos`}
          className={cn(
            "absolute inset-0 overflow-y-auto overscroll-contain transition-[opacity,visibility] duration-200 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-neutral-500 focus-visible:-outline-offset-2",
            id === tab ? "visible opacity-100" : "invisible opacity-0"
          )}
          key={id}
        >
          {PLACES[id].map(({ name, photo }, i) => (
            <figure className="relative h-[520px]" key={photo}>
              <Image
                alt=""
                className="object-cover"
                fill
                loading={i === 0 ? "eager" : "lazy"}
                sizes="440px"
                src={`https://images.unsplash.com/photo-${photo}?w=900&h=1080&fit=crop&q=80`}
              />
              <figcaption className="absolute top-6 left-7 font-semibold text-[28px] text-white leading-none tracking-tight [text-shadow:0_1px_12px_rgb(0_0_0/0.45)]">
                {name}
              </figcaption>
            </figure>
          ))}
        </section>
      ))}

      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center gap-2 *:pointer-events-auto">
        <LiquidGlassTabBar
          items={TABS}
          label="Kinds of places"
          onValueChange={setTab}
          value={tab}
        />
        <LiquidGlass className="size-16 shrink-0" radius={32}>
          <button
            aria-label="Save"
            aria-pressed={isSaved}
            className="absolute inset-0 grid cursor-pointer place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-inset"
            onClick={() =>
              setSaved((ids) =>
                isSaved ? ids.filter((id) => id !== tab) : [...ids, tab]
              )
            }
            type="button"
          >
            <Bookmark
              className={cn(
                "size-[22px] transition-[fill] duration-150",
                isSaved ? "fill-current" : "fill-transparent"
              )}
            />
          </button>
        </LiquidGlass>
      </div>
    </div>
  );
}
