import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { EASE_COLORS, enter, FOCUS, MONO, SOFT } from "./styles";

const UTM = "utm_medium=logo-row&utm_content=home";
const PRO_URL = `https://kokonutui.pro/?utm_source=kokonutui.com&${UTM}`;
const POSTRIPPL_URL = `https://postrippl.com/?utm_source=kokonutui&${UTM}`;

/**
 * A quiet row under the hero naming the other things the maker of Kokonut UI
 * sells, each as its own mark and name, like a "powered by" line. The only
 * colour is in the marks themselves.
 */
export function MoreFromUs() {
  return (
    // data-nosnippet: Google quoted the old Pro banner as the homepage's
    // search snippet; this row shouldn't become one either.
    <div
      className="home-enter mt-16 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-7 md:mt-20"
      data-nosnippet
      style={enter(5)}
    >
      <span className={cn("text-[14px]", SOFT)}>More from us</span>
      <div className="flex items-center gap-7">
        <Product href={PRO_URL} label="Kokonut UI Pro">
          <Image
            alt=""
            className="size-[18px]"
            height={18}
            src="/logo.svg"
            width={18}
          />
          <span>Kokonut UI</span>
          <span className={cn(MONO, "text-[#FF2D55] text-[11.5px]")}>PRO</span>
        </Product>
        <Product href={POSTRIPPL_URL} label="Postrippl">
          <Image
            alt=""
            className="size-[18px]"
            height={18}
            src="/used-in/postrippl-icon.svg"
            width={18}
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
        "flex items-center gap-2 rounded-sm font-medium text-[14.5px] text-black/75 tracking-[-0.01em] hover:text-black dark:text-white/75 dark:hover:text-white",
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
