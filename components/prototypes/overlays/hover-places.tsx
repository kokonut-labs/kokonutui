"use client";

import { PreviewCard } from "@base-ui/react/preview-card";
import { Bookmark } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type PointerEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface Place {
  id: string;
  name: string;
  area: string;
  note: string;
  photo: string;
}

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=720&h=460&fit=crop&q=75`;

const PLACES: Record<string, Place> = {
  fushimi: {
    id: "fushimi",
    name: "Fushimi Inari",
    area: "Kyoto",
    note: "Go before eight and you have the gates to yourself.",
    photo: photo("1478436127897-769e1b3f0f36"),
  },
  yasaka: {
    id: "yasaka",
    name: "Yasaka Pagoda",
    area: "Kyoto",
    note: "The street is at its best just after sunset.",
    photo: photo("1493976040374-85c8e12f0c0e"),
  },
  fuji: {
    id: "fuji",
    name: "Lake Kawaguchi",
    area: "Yamanashi",
    note: "Clear mornings show the whole mountain.",
    photo: photo("1490806843957-31f4c9a91c65"),
  },
  meguro: {
    id: "meguro",
    name: "Meguro River",
    area: "Tokyo",
    note: "Four kilometres of cherry trees, lit until nine.",
    photo: photo("1524413840807-0c3cb6fa808d"),
  },
};

const SLIDE =
  "[&_[data-current]]:transition-[translate,opacity] [&_[data-current]]:duration-350 [&_[data-current]]:ease-[cubic-bezier(0.23,1,0.32,1)] [&_[data-previous]]:transition-[translate,opacity] [&_[data-previous]]:duration-350 [&_[data-previous]]:ease-[cubic-bezier(0.23,1,0.32,1)] data-[activation-direction~=left]:[&_[data-current][data-starting-style]]:-translate-x-full data-[activation-direction~=right]:[&_[data-current][data-starting-style]]:translate-x-full data-[activation-direction~=left]:[&_[data-previous][data-ending-style]]:translate-x-full data-[activation-direction~=right]:[&_[data-previous][data-ending-style]]:-translate-x-full motion-reduce:[&_[data-current]]:transition-none motion-reduce:[&_[data-previous]]:transition-none";

export function HoverPlacesDemo() {
  const [handle] = useState(() => PreviewCard.createHandle<Place>());
  const [saved, setSaved] = useState<string[]>([]);
  const popup = useRef<HTMLDivElement>(null);
  const warmed = useRef(false);

  // Fetch every photo once the reader reaches the text, so none slides in grey.
  const warm = () => {
    if (warmed.current) {
      return;
    }
    warmed.current = true;
    for (const place of Object.values(PLACES)) {
      new Image().src = place.photo;
    }
  };

  // The photo leans with the pointer as it moves along the link.
  const lean = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = (event.clientX - box.left) / box.width - 0.5;
    popup.current?.style.setProperty("--lean", at.toFixed(3));
  };

  const link = (id: string, text: string) => (
    <PreviewCard.Trigger
      className="whitespace-nowrap rounded font-medium text-zinc-900 underline decoration-[1.5px] decoration-zinc-300 underline-offset-[5px] transition-colors duration-150 hover:decoration-rose-500 focus-visible:ring-2 focus-visible:ring-zinc-400 data-popup-open:decoration-rose-500 dark:text-zinc-50 dark:decoration-zinc-600 dark:data-popup-open:decoration-rose-400 dark:hover:decoration-rose-400"
      delay={350}
      handle={handle}
      href="#"
      onClick={(event) => event.preventDefault()}
      onPointerMove={lean}
      payload={PLACES[id]}
    >
      {text}
      <AnimatePresence initial={false}>
        {saved.includes(id) && (
          <motion.span
            animate={{ width: 16, opacity: 1 }}
            className="inline-flex justify-end overflow-hidden align-[-1px]"
            exit={{ width: 0, opacity: 0 }}
            initial={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
          >
            <Bookmark
              aria-label="Saved"
              className="size-3.5 shrink-0 fill-rose-500 text-rose-500"
            />
          </motion.span>
        )}
      </AnimatePresence>
    </PreviewCard.Trigger>
  );

  return (
    <MotionConfig reducedMotion="user">
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: only starts loading the photos */}
      <p
        className="max-w-md text-[17px] text-zinc-600 leading-8 dark:text-zinc-400"
        onFocus={warm}
        onPointerEnter={warm}
      >
        Start in Kyoto. Walk up {link("fushimi", "Fushimi Inari")} early, then
        end the day under {link("yasaka", "Yasaka Pagoda")}. Take the slow train
        by {link("fuji", "Lake Kawaguchi")} and be at the{" "}
        {link("meguro", "Meguro River")} by dark.
      </p>
      <PreviewCard.Root handle={handle}>
        {({ payload }) => (
          <PreviewCard.Portal>
            <PreviewCard.Positioner
              className="z-50 h-(--positioner-height) w-(--positioner-width) transition-[top,left,right,bottom,transform] duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] data-instant:transition-none motion-reduce:transition-none"
              collisionPadding={12}
              side="top"
              sideOffset={8}
            >
              <PreviewCard.Popup
                className="w-72 origin-(--transform-origin) rounded-3xl bg-white p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_20px_48px_-16px_rgb(0_0_0/0.32)] outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.98] data-starting-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_20px_48px_-16px_rgb(0_0_0/0.8)]"
                ref={popup}
              >
                <PreviewCard.Viewport
                  className={cn("relative overflow-clip rounded-[18px]", SLIDE)}
                >
                  {payload && (
                    <div className="w-[276px]">
                      <div className="relative h-44 overflow-hidden rounded-[18px] bg-zinc-200 dark:bg-zinc-800">
                        {/* biome-ignore lint/performance/noImgElement: works in any React app */}
                        <img
                          alt={`${payload.name}, ${payload.area}`}
                          className="absolute inset-y-0 -left-3 h-full w-[calc(100%+24px)] max-w-none translate-x-[calc(var(--lean,0)*-20px)] object-cover transition-[translate] duration-300 ease-out motion-reduce:translate-x-0"
                          height={176}
                          src={payload.photo}
                          width={300}
                        />
                        <span className="pointer-events-none absolute inset-0 rounded-[18px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]" />
                      </div>
                      <div className="flex items-start gap-3 px-2.5 pt-3 pb-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[15px] leading-5 tracking-[-0.01em]">
                            {payload.name}
                            <span className="font-normal text-[13px] text-zinc-500 dark:text-zinc-400">
                              {"  "}
                              {payload.area}
                            </span>
                          </p>
                          <p className="mt-1 text-pretty text-[13px] text-zinc-600 leading-[18px] dark:text-zinc-300">
                            {payload.note}
                          </p>
                        </div>
                        <button
                          aria-label={`Save ${payload.name}`}
                          aria-pressed={saved.includes(payload.id)}
                          className="relative -mt-1 -mr-1 grid size-9 shrink-0 place-items-center rounded-xl text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 aria-pressed:text-rose-500 dark:text-zinc-400 dark:aria-pressed:text-rose-400 dark:hover:bg-zinc-800"
                          onClick={() =>
                            setSaved((list) =>
                              list.includes(payload.id)
                                ? list.filter((id) => id !== payload.id)
                                : [...list, payload.id]
                            )
                          }
                          type="button"
                        >
                          <Bookmark
                            aria-hidden="true"
                            className={cn(
                              "size-[18px]",
                              saved.includes(payload.id) && "fill-current"
                            )}
                          />
                        </button>
                      </div>
                    </div>
                  )}
                </PreviewCard.Viewport>
              </PreviewCard.Popup>
            </PreviewCard.Positioner>
          </PreviewCard.Portal>
        )}
      </PreviewCard.Root>
    </MotionConfig>
  );
}
