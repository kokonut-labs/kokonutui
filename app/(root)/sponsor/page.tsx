import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CELL,
  EASE_COLORS,
  FOCUS,
  GRID,
  INK,
  LINE,
  META,
  SOFT,
} from "@/components/landing/home/styles";
import { DitherField } from "@/components/landing/products/dither-field";
import { KeptFreeBy } from "@/components/landing/products/kept-free-by";
import { CONTACT_EMAIL } from "@/components/layout/legal-page";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sponsor",
  description:
    "Put your product in the one sponsor line on Kokonut UI: under the homepage hero and at the end of every component page.",
  alternates: { canonical: "/sponsor" },
};

/** Per month. A placeholder until a price is set. */
const PRICE = "$400";

const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Sponsoring Kokonut UI")}`;

/**
 * kokonutui.com over the last 30 days, from Vercel Web Analytics. Filled in
 * by hand; null shows a dash until it is.
 */
const TRAFFIC: { visitors: string | null; pageviews: string | null } = {
  visitors: null,
  pageviews: null,
};

const FACTS = [
  { value: TRAFFIC.visitors ?? "—", label: "visitors a month" },
  { value: TRAFFIC.pageviews ?? "—", label: "page views a month" },
  { value: "100+", label: "component pages carry the line" },
  // Rounded down; 2.5K on 2026-12-01.
  { value: "2.5K+", label: "stars on GitHub" },
];

const INCLUDED = [
  "Your mark and name in the line, beside Kokonut UI Pro and Postrippl",
  "Your one-line pitch, shown in place when someone points at your logo",
  "A link with your own UTM tags, so you can count what it sends",
  "Month to month. Stop whenever you like",
];

/**
 * What "Your logo" in the sponsor line opens: the line itself, live, then
 * where it shows, what a sponsor gets, the price and how to ask. Drawn with
 * the catalog's hairlines and square corners, like the rest of the site.
 */
export default function SponsorPage() {
  return (
    <div className="mx-auto w-full max-w-[880px] px-5 pt-16 pb-28 sm:px-8 md:pt-24">
      <h1
        className={cn(
          "text-balance font-semibold text-[clamp(34px,6vw,56px)] leading-[1] tracking-[-0.045em]",
          INK
        )}
      >
        Put your product beside every component.
      </h1>
      <p
        className={cn(
          "mt-5 max-w-[580px] text-pretty text-[17px] leading-[1.55]",
          SOFT
        )}
      >
        Kokonut UI is free and open source. A few products pay for that, and
        they sit in one quiet line: under the homepage hero and at the end of
        every component page. There&apos;s room for yours.
      </p>

      <figure className={cn("mt-12 border", LINE)}>
        <div
          className={cn(
            "relative flex min-h-[300px] items-center justify-center overflow-hidden px-5 py-14",
            CELL
          )}
        >
          <DitherField className="text-black/25 dark:text-white/20" />
          <KeptFreeBy className="relative" placement="sponsor-page" />
        </div>
        <figcaption className={cn("border-t px-4 py-2.5", LINE, META)}>
          The line, live. Point at a logo to see its pitch.
        </figcaption>
      </figure>

      <ul
        className={cn(
          "mt-10 grid grid-cols-2 border md:grid-cols-4",
          GRID,
          LINE
        )}
      >
        {FACTS.map((fact) => (
          <li
            className={cn("flex flex-col gap-1 px-4 py-4", CELL)}
            key={fact.label}
          >
            <span
              className={cn(
                "font-semibold text-[22px] tracking-[-0.03em]",
                INK
              )}
            >
              {fact.value}
            </span>
            <span className={cn("text-[13.5px] leading-snug", SOFT)}>
              {fact.label}
            </span>
          </li>
        ))}
      </ul>

      <section className="mt-16 grid grid-cols-1 gap-10 md:grid-cols-[1fr_280px]">
        <div>
          <h2
            className={cn("font-semibold text-[22px] tracking-[-0.02em]", INK)}
          >
            What you get
          </h2>
          <ul className={cn("mt-4 border-t", LINE)}>
            {INCLUDED.map((item) => (
              <li
                className={cn(
                  "border-b py-3 text-[15px] leading-snug",
                  LINE,
                  SOFT
                )}
                key={item}
              >
                {item}
              </li>
            ))}
          </ul>
          <p className={cn("mt-6 text-[14px] leading-relaxed", SOFT)}>
            It fits tools people building React and AI apps would use anyway:
            hosting, databases, auth, email, AI APIs. No crypto or gambling.
          </p>
        </div>

        <aside className={cn("flex flex-col self-start border", LINE)}>
          <div className={cn("relative h-14 overflow-hidden", CELL)}>
            <DitherField
              className="text-black/25 dark:text-white/20"
              shape="fade"
            />
          </div>
          <div className={cn("flex flex-col gap-1 px-4 pt-2 pb-5", CELL)}>
            <span className={META}>One slot</span>
            <span
              className={cn(
                "font-semibold text-[32px] tracking-[-0.04em]",
                INK
              )}
            >
              {PRICE}
              <span
                className={cn("font-normal text-[15px] tracking-normal", SOFT)}
              >
                {" "}
                / month
              </span>
            </span>
          </div>
          <a
            className={cn(
              "flex h-11 items-center justify-between bg-black px-4 font-medium text-[14px] text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200",
              EASE_COLORS,
              FOCUS
            )}
            href={MAILTO}
          >
            Email {CONTACT_EMAIL}
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
          <Link
            className={cn(
              "flex h-10 items-center justify-between border-t px-4 text-[13.5px] hover:text-black dark:hover:text-white",
              CELL,
              LINE,
              SOFT,
              EASE_COLORS,
              FOCUS
            )}
            href={siteConfig.links.twitter}
            rel="noopener noreferrer"
            target="_blank"
          >
            Or message on X
            <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
        </aside>
      </section>
    </div>
  );
}
