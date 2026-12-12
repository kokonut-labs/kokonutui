import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  INK,
  LINE,
  META,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { OUR_PRODUCTS, PRO_RED } from "@/lib/our-products";
import { cn } from "@/lib/utils";

/**
 * Proposal C. The foot of the docs sidebar, where the Pro card was: a short
 * "More from us" list with a row per product, drawn like catalog cells
 * (hairlines, square corners). It sits beside every component page, which is
 * where most visits are.
 */
export function SidebarProducts() {
  return (
    <div className="mt-2 flex flex-col gap-2" data-nosnippet>
      <span className={META}>More from us</span>
      <ul className={cn("flex flex-col border", LINE)}>
        {OUR_PRODUCTS.map((product, index) => (
          <li className={cn(index > 0 && "border-t", LINE)} key={product.name}>
            <Link
              className={cn(
                "group flex items-start gap-2.5 px-3 py-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.05]",
                CELL,
                EASE_COLORS,
                FOCUS_INSET
              )}
              href={product.url("sidebar")}
              rel="noopener"
              target="_blank"
            >
              <Image
                alt=""
                className="mt-px size-4 shrink-0"
                height={16}
                src={product.mark}
                width={16}
              />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span
                  className={cn(
                    "flex items-baseline gap-1.5 font-medium text-[13.5px] tracking-[-0.01em]",
                    INK
                  )}
                >
                  {product.name}
                  {product.code ? (
                    <span className={cn(MONO, "text-[10.5px]", PRO_RED)}>
                      {product.code}
                    </span>
                  ) : null}
                </span>
                <span className={cn("text-[12px] leading-snug", SOFT)}>
                  {product.pitch}
                </span>
              </span>
              <ArrowUpRight
                aria-hidden
                className="mt-0.5 size-3.5 shrink-0 text-black/30 group-hover:text-black dark:text-white/30 dark:group-hover:text-white"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
