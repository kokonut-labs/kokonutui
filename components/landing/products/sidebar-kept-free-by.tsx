"use client";

import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useId, useState } from "react";
import { FOCUS } from "@/components/landing/home/styles";
import {
  LineCaption,
  LineTile,
} from "@/components/landing/products/line-motion";
import { OpenSeatMark } from "@/components/landing/sponsor/open-seat-mark";
import { OUR_PRODUCTS } from "@/lib/our-products";
import { cn } from "@/lib/utils";

const LABEL = "Kept free by";

interface Entry {
  key: string;
  name: string;
  href: string;
  external: boolean;
  mark: ReactNode;
}

/** Everything the line names: the products, then the open seat. */
const ENTRIES: Entry[] = [
  ...OUR_PRODUCTS.map((product) => ({
    key: product.name,
    name: product.code ? `${product.name} Pro` : product.name,
    href: product.url("sidebar"),
    external: true,
    mark: (
      <Image
        alt=""
        className="size-4"
        height={16}
        src={product.mark}
        width={16}
      />
    ),
  })),
  {
    key: "sponsor",
    name: "1 seat open",
    href: "/sponsor",
    external: false,
    mark: <OpenSeatMark />,
  },
];

const LINES = [LABEL, ...ENTRIES.map((entry) => entry.name)];

/**
 * "Kept free by" at the foot of the docs sidebar, under the icon bar: one
 * line, the label then the three marks at the size of the icons above.
 * Pointing at a mark glides the soft tile under it, and the label blurs over
 * to that mark's name, so the names are there without a second line.
 */
export function SidebarKeptFreeBy() {
  const group = useId();
  const [pointed, setPointed] = useState<string | null>(null);
  /** Mouse and keyboard only: a tap on a phone opens the link. */
  const point = (key: string) => ({
    onBlur: () => setPointed(null),
    onFocus: () => setPointed(key),
    onPointerEnter: (event: { pointerType: string }) => {
      if (event.pointerType === "mouse") {
        setPointed(key);
      }
    },
  });
  const shown = ENTRIES.find((entry) => entry.key === pointed);

  return (
    <section
      aria-label={LABEL}
      className="mt-3 flex items-center justify-between px-1"
      data-nosnippet
    >
      <LineCaption
        align="start"
        className="text-[12px]"
        lines={LINES}
        text={shown?.name ?? LABEL}
      />
      {/* Leaving the whole list, not one mark, clears it, so the tile
          glides across the gaps instead of dropping between marks. */}
      <ul
        className="-mr-1 flex items-center"
        onPointerLeave={() => setPointed(null)}
      >
        {ENTRIES.map((entry) => (
          <li className="relative" key={entry.key}>
            <LineTile
              active={pointed === entry.key}
              className="rounded-md"
              group={group}
            />
            <Link
              aria-label={entry.name}
              className={cn(
                "relative flex size-7 items-center justify-center rounded-md",
                entry.key === "sponsor" && "group/seat",
                FOCUS
              )}
              href={entry.href}
              {...(entry.external ? { rel: "noopener", target: "_blank" } : {})}
              {...point(entry.key)}
            >
              {entry.mark}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
