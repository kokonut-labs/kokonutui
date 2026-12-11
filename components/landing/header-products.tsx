import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  EASE_COLORS,
  FOCUS,
  LINE,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";

const PRO_URL =
  "https://kokonutui.pro/?utm_source=kokonutui.com&utm_medium=header&utm_content=logo-row";
const POSTRIPPL_URL =
  "https://postrippl.com/?utm_source=kokonutui&utm_medium=header&utm_content=logo-row";

/**
 * The strip above the header: a quiet row of the other things the maker of
 * Kokonut UI sells, each as its own mark and name. It replaces a full-width
 * red banner, so the only colour left is in the marks themselves.
 */
export function HeaderProducts() {
  return (
    // data-nosnippet: Google quoted the old banner here as the homepage's
    // search snippet; this row shouldn't become one either.
    <div className={cn("w-full border-b", LINE)} data-nosnippet>
      <div className="mx-auto flex h-10 w-full max-w-[1400px] items-center justify-center gap-5 px-6 sm:gap-7">
        <span className={cn("hidden text-[13.5px] min-[400px]:inline", SOFT)}>
          More from us
        </span>
        <Product href={PRO_URL} label="Kokonut UI Pro">
          <Image
            alt=""
            className="size-4"
            height={16}
            src="/logo.svg"
            width={16}
          />
          <span>Kokonut UI</span>
          <span className={cn(MONO, "text-[#FF2D55] text-[11px]")}>PRO</span>
        </Product>
        <Product href={POSTRIPPL_URL} label="Postrippl">
          <Image
            alt=""
            className="size-4"
            height={16}
            src="/used-in/postrippl-icon.svg"
            width={16}
          />
          <span>Postrippl</span>
        </Product>
      </div>
    </div>
  );
}

function Product({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Link
      aria-label={label}
      className={cn(
        "flex items-center gap-2 rounded-sm font-medium text-[13.5px] text-black/75 tracking-[-0.01em] hover:text-black dark:text-white/75 dark:hover:text-white",
        EASE_COLORS,
        FOCUS
      )}
      href={href}
      rel="noopener"
      target="_blank"
    >
      {children}
    </Link>
  );
}
