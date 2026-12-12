"use client";

import { Menu } from "@base-ui/react/menu";
import { ArrowUpRightIcon, ChevronDownIcon } from "lucide-react";
import Image from "next/image";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  LINE,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { OUR_PRODUCTS, PRO_RED } from "@/lib/our-products";
import { cn } from "@/lib/utils";

/**
 * Proposal B. A "Products" item in the header's nav that opens a small panel
 * of the maker's other products: mark, name and one line each. Nothing shows
 * until it's asked for, and it's there on every page that has the header.
 */
export function ProductsMenu({ className }: { className?: string }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        className={cn(
          "group flex items-center gap-1 rounded-lg px-3 py-1 font-medium text-[15px] text-black/80 tracking-tighter transition-colors duration-200 hover:bg-black/5 data-popup-open:bg-black/5 dark:text-white/80 dark:data-popup-open:bg-white/5 dark:hover:bg-white/5",
          className
        )}
        openOnHover
      >
        Products
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 opacity-60 transition-transform duration-150 ease-out group-data-popup-open:rotate-180"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="start" className="z-[60]" sideOffset={8}>
          <Menu.Popup
            className={cn(
              "w-[300px] border shadow-[0_8px_24px_-12px_rgba(0,0,0,0.18)] outline-none dark:shadow-none",
              "transition-[opacity,translate] duration-150 ease-out data-starting-style:-translate-y-1 data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100",
              LINE,
              CELL
            )}
          >
            <p className={cn(MONO, "px-3.5 pt-3 pb-2 text-[11px]", SOFT)}>
              More from us
            </p>
            {OUR_PRODUCTS.map((product) => (
              <Menu.LinkItem
                className={cn(
                  "group/item flex items-start gap-3 border-t px-3.5 py-3 data-highlighted:bg-black/[0.04] dark:data-highlighted:bg-white/[0.06]",
                  LINE,
                  EASE_COLORS,
                  FOCUS_INSET
                )}
                href={product.url("header-menu")}
                key={product.name}
                rel="noopener"
                target="_blank"
              >
                <Image
                  alt=""
                  className="mt-0.5 size-5 shrink-0"
                  height={20}
                  src={product.mark}
                  width={20}
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-baseline gap-2 font-medium text-[14px] text-black tracking-[-0.01em] dark:text-white">
                    {product.name}
                    {product.code ? (
                      <span className={cn(MONO, "text-[11px]", PRO_RED)}>
                        {product.code}
                      </span>
                    ) : null}
                  </span>
                  <span className={cn("text-[12.5px] leading-snug", SOFT)}>
                    {product.pitch}
                  </span>
                </span>
                <ArrowUpRightIcon
                  aria-hidden
                  className="mt-1 size-3.5 shrink-0 text-black/35 group-data-highlighted/item:text-black dark:text-white/35 dark:group-data-highlighted/item:text-white"
                />
              </Menu.LinkItem>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
