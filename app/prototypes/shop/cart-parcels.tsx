"use client";

import { MotionConfig, motion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  FOCUS,
  INK,
  MUTED,
  PHOTOS,
  photo,
  Rolling,
  Stepper,
  Swap,
} from "./shared";

const MERGE = { type: "spring", stiffness: 300, damping: 34 } as const;
const PARCEL = 9;

const PARCELS = [
  {
    id: "now",
    date: "Tue, Jan 6",
    lines: [
      {
        id: "mug",
        name: "Everyday mug",
        detail: "White, 350 ml",
        price: 18,
        photo: PHOTOS.mug,
      },
      {
        id: "lamp",
        name: "Reading lamp",
        detail: "Graphite",
        price: 89,
        photo: PHOTOS.lamp,
      },
    ],
  },
  {
    id: "later",
    date: "Fri, Jan 16",
    lines: [
      {
        id: "chair",
        name: "Alder chair",
        detail: "Made to order",
        price: 185,
        photo: PHOTOS.chair,
      },
    ],
  },
];

/**
 * The cart, already packed. Things that arrive on different days sit in their
 * own parcels; one switch closes them into a single box and a single fee.
 */
export function CartParcels() {
  const [together, setTogether] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({
    mug: 2,
    lamp: 1,
    chair: 1,
  });

  const parcels = PARCELS.map((parcel) => ({
    ...parcel,
    lines: parcel.lines.filter((line) => quantities[line.id] > 0),
  })).filter((parcel) => parcel.lines.length > 0);
  const split = parcels.length > 1;
  const merged = together && split;
  const items = parcels
    .flatMap((parcel) => parcel.lines)
    .reduce((sum, line) => sum + line.price * quantities[line.id], 0);
  const boxes = merged ? 1 : parcels.length;
  const lastDate = parcels.at(-1)?.date ?? "";

  return (
    <MotionConfig reducedMotion="user" transition={MERGE}>
      <section
        aria-label="Shopping cart"
        className={cn("w-full max-w-[400px] rounded-[28px] p-5", CARD)}
      >
        <div className="flex h-8 items-center justify-between">
          <h3 className="font-semibold text-[17px] tracking-tight">
            Your cart
          </h3>
          <span className={cn("text-[14px]", MUTED)}>
            <Swap id={String(boxes)}>
              {boxes === 1 ? "1 parcel" : `${boxes} parcels`}
            </Swap>
          </span>
        </div>

        <div className="mt-4">
          {parcels.map((parcel, i) => {
            const isFirst = i === 0;
            const isLast = i === parcels.length - 1;
            const top = merged && !isFirst ? 0 : 18;
            const bottom = merged && !isLast ? 0 : 18;
            return (
              <motion.div
                animate={{
                  marginTop: isFirst || merged ? 0 : 10,
                  borderTopLeftRadius: top,
                  borderTopRightRadius: top,
                  borderBottomLeftRadius: bottom,
                  borderBottomRightRadius: bottom,
                }}
                className="relative overflow-hidden bg-[#f1e7da] px-3.5 dark:bg-[#352c22]"
                initial={false}
                key={parcel.id}
              >
                {/* Packing tape, down from the lid. */}
                <motion.span
                  animate={{ scaleY: merged && !isFirst ? 0 : 1 }}
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 h-4 w-9 origin-top -translate-x-1/2 bg-[#dcc8ab] dark:bg-[#57483a]"
                  initial={false}
                  style={{
                    clipPath:
                      "polygon(0 0,100% 0,100% 82%,90% 100%,80% 82%,70% 100%,60% 82%,50% 100%,40% 82%,30% 100%,20% 82%,10% 100%,0 82%)",
                  }}
                />
                <motion.p
                  animate={{
                    height: merged && !isFirst ? 0 : 46,
                    opacity: merged && !isFirst ? 0 : 1,
                  }}
                  className="flex items-end overflow-hidden pb-1.5 text-[#6b5840] text-[13px] dark:text-[#cdb99d]"
                  initial={false}
                >
                  <Swap
                    className="font-medium"
                    id={merged ? lastDate : parcel.date}
                  >
                    Arrives {merged ? lastDate : parcel.date}
                  </Swap>
                </motion.p>
                <ul>
                  {parcel.lines.map((line) => (
                    <li
                      className="flex h-[68px] items-center gap-3"
                      key={line.id}
                    >
                      <span className="relative size-[52px] shrink-0 overflow-hidden rounded-[12px]">
                        <Image
                          alt=""
                          className="object-cover"
                          fill
                          src={photo(line.photo, 200, 200)}
                          unoptimized
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-[14px]">
                          {line.name}
                        </span>
                        <span className="block truncate text-[#6b5840] text-[13px] dark:text-[#cdb99d]">
                          {line.detail}
                        </span>
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        <Rolling
                          className="font-medium text-[14px]"
                          value={line.price * quantities[line.id]}
                        />
                        <span className="rounded-full bg-white/60 dark:bg-black/20">
                          <Stepper
                            name={line.name}
                            onChange={(quantity) =>
                              setQuantities((all) => ({
                                ...all,
                                [line.id]: quantity,
                              }))
                            }
                            value={quantities[line.id]}
                          />
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="h-2" />
              </motion.div>
            );
          })}
        </div>

        {split && (
          <button
            aria-checked={together}
            className={cn(
              "mt-3 flex w-full items-center gap-3 rounded-[14px] py-2.5 text-left",
              FOCUS
            )}
            onClick={() => setTogether((on) => !on)}
            role="switch"
            type="button"
          >
            <span className="flex-1">
              <span className="block font-medium text-[14px]">
                Send it all in one box
              </span>
              <span className={cn("block text-[13px]", MUTED)}>
                Saves ${PARCEL}, everything lands {PARCELS[1].date}
              </span>
            </span>
            <span
              className={cn(
                "flex h-7 w-12 shrink-0 items-center rounded-full p-[3px] transition-colors duration-200",
                together
                  ? "justify-end bg-emerald-600"
                  : "justify-start bg-zinc-200 dark:bg-white/15"
              )}
            >
              <motion.span
                className="size-[22px] rounded-full bg-white shadow-sm"
                layout
                transition={{ type: "spring", stiffness: 600, damping: 40 }}
              />
            </span>
          </button>
        )}

        <dl className="mt-3 space-y-1.5 border-zinc-200 border-t pt-4 text-[14px] dark:border-white/10">
          <div className="flex justify-between">
            <dt className={MUTED}>Items</dt>
            <dd>
              <Rolling value={items} />
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className={MUTED}>Delivery</dt>
            <dd>
              <Rolling value={boxes * PARCEL} />
            </dd>
          </div>
        </dl>
        <button
          className={cn(
            "mt-4 flex h-12 w-full items-center justify-between rounded-[14px] px-4 font-medium text-[15px] transition-colors disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500 dark:disabled:bg-white/5",
            INK,
            FOCUS
          )}
          disabled={!items}
          type="button"
        >
          Check out
          <Rolling value={items + boxes * PARCEL} />
        </button>
      </section>
    </MotionConfig>
  );
}
