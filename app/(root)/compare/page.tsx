import "@/components/landing/home/home.css";
import type { Metadata } from "next";
import Link from "next/link";
import {
  EASE_COLORS,
  FOCUS,
  INK,
  LINE,
  META,
  SOFT,
} from "@/components/landing/home/styles";
import { compareSource } from "@/lib/source";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Kokonut UI compared with other React UI libraries" },
  description:
    "How Kokonut UI compares with AI Elements, Aceternity UI, React Bits and Magic UI, plus the best AI chat, animated React and shadcn libraries by job.",
  alternates: { canonical: "/compare" },
};

/** Every comparison and "best of" page, one row each. */
export default function CompareIndexPage() {
  // The head-to-head pages first, then the roundups.
  const pages = compareSource
    .getPages()
    .toSorted(
      (a, b) =>
        Number(!a.url.includes("-vs-")) - Number(!b.url.includes("-vs-"))
    );

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 pt-16 pb-28 sm:px-8 md:pt-24">
      <p className={META}>Compare</p>
      <h1
        className={cn(
          "mt-3 text-balance font-semibold text-[32px] leading-[1.1] tracking-[-0.035em] sm:text-[40px]",
          INK
        )}
      >
        How Kokonut UI compares
      </h1>
      <p
        className={cn(
          "mt-4 max-w-[62ch] text-pretty text-[17px] leading-relaxed",
          SOFT
        )}
      >
        We make Kokonut UI, so read these with that in mind. Each page says
        plainly where another library is the better pick.
      </p>
      <ul className={cn("mt-10 border-t", LINE)}>
        {pages.map((page) => (
          <li className={cn("border-b", LINE)} key={page.url}>
            <Link
              className={cn("group block py-5", EASE_COLORS, FOCUS)}
              href={page.url}
            >
              <span
                className={cn(
                  "font-medium text-[15.5px] decoration-black/30 underline-offset-4 group-hover:underline dark:decoration-white/40",
                  INK
                )}
              >
                {page.data.title}
              </span>
              <span
                className={cn(
                  "mt-1.5 block max-w-[62ch] text-[14px] leading-relaxed",
                  SOFT
                )}
              >
                {page.data.description}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
