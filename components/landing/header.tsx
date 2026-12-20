import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import GithubIcon from "@/components/icons/github-icon";
import XIcon from "@/components/icons/x-icon";
import { StarCount } from "@/components/star/star-count";
import { StarIcon } from "@/components/star/star-icon";
import { siteConfig } from "@/config/site";
import { getGithubStars } from "@/lib/github-stars";
import { PRO_TEMPLATES_PAGE } from "@/lib/pro-templates";
import { ThemeToggle } from "@/lib/theme-toggle";
import { cn } from "@/lib/utils";

const PRO_URL =
  "https://kokonutui.pro/?utm_source=kokonutui.com&utm_medium=header&utm_content=nav";
/** The Pro button on the right edge; its clicks are counted apart from the nav link's. */
const PRO_BUTTON_URL =
  "https://kokonutui.pro/?utm_source=kokonutui.com&utm_medium=header&utm_content=button";
const GITHUB_LINK = {
  href: siteConfig.links.github,
  rel: "noopener noreferrer",
  target: "_blank",
};
const STAR_WORD = (
  <span>
    Star<span className="sr-only"> on GitHub,</span>
  </span>
);

/** A pill that ends in a round key, the shape of the Pro site's Get Pro. */
const KEYED =
  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full pr-1 pl-3.5 font-medium text-[14px] tracking-[-0.01em] transition-[background-color,box-shadow] duration-150 ease-out";
const KEYED_WHITE =
  "group/star bg-white text-neutral-900 ring-1 ring-black/[0.1] ring-inset hover:bg-neutral-50 hover:ring-black/20 dark:bg-neutral-950 dark:text-neutral-100 dark:ring-white/[0.14] dark:hover:bg-neutral-900 dark:hover:ring-white/25";
const SWAP =
  "size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/**
 * The Pro site's Get Pro button at header size: ink, with a red key at the
 * end. Pointed at, the arrow leaves along its own direction and a second
 * one arrives behind it.
 */
function GetPro() {
  return (
    <a
      className={cn(
        KEYED,
        "group/pro gap-2.5 bg-neutral-900 text-white hover:bg-neutral-800 active:bg-neutral-700 dark:bg-white dark:text-neutral-950 dark:active:bg-neutral-300 dark:hover:bg-neutral-200"
      )}
      href={PRO_BUTTON_URL}
      rel="noopener"
      target="_blank"
    >
      Get Pro
      <span
        aria-hidden
        className="relative grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-[#FF2D55] text-white"
      >
        <ArrowUpRightIcon
          className={cn(
            SWAP,
            "group-hover/pro:translate-x-6 group-hover/pro:-translate-y-6"
          )}
        />
        <ArrowUpRightIcon
          className={cn(
            SWAP,
            "absolute -translate-x-6 translate-y-6 group-hover/pro:translate-x-0 group-hover/pro:translate-y-0"
          )}
        />
      </span>
    </a>
  );
}

function formatNumber(value: number) {
  return Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function StarCountSkeleton() {
  return (
    <span
      aria-hidden
      className="inline-block h-[1em] w-7 animate-pulse rounded bg-zinc-200/70 dark:bg-zinc-800/70"
    />
  );
}

async function GithubStars() {
  const stars = await getGithubStars();
  if (stars === null) {
    return null;
  }
  return (
    <span className="font-light text-black tracking-tight hover:text-zinc-900 dark:text-white dark:hover:text-zinc-100">
      {formatNumber(stars)}
    </span>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 right-0 left-0 z-50">
      <div className="w-full bg-white dark:bg-black">
        <div className="flex w-full flex-col items-center justify-center">
          <div className="relative flex w-full items-center justify-between px-6 py-3.5">
            <div className="relative z-10 mx-auto flex w-full max-w-[1400px] items-center justify-between gap-2">
              <div className="flex items-center gap-3 sm:gap-6">
                <Link
                  aria-label="Kokonut UI home"
                  className="flex shrink-0 items-center gap-2"
                  href="/"
                >
                  <Image alt="" height={28} src="/logo.svg" width={28} />
                  <span className="hidden font-semibold text-lg sm:block">
                    Kokonut UI
                  </span>
                </Link>
                <span aria-hidden className="text-zinc-300 dark:text-zinc-700">
                  |
                </span>
                <nav
                  aria-label="Main"
                  className="hidden items-center gap-0.5 md:flex"
                >
                  <Link
                    className="flex items-center gap-1 rounded-lg px-3 py-1 font-medium text-[15px] text-black/80 tracking-tighter transition-colors duration-200 hover:bg-black/5 dark:text-white/80 dark:hover:bg-white/5"
                    href="/docs"
                  >
                    Components
                  </Link>
                  <Link
                    className="flex items-center gap-1 rounded-lg px-3 py-1 font-medium text-[15px] text-black/80 tracking-tighter transition-colors duration-200 hover:bg-black/5 dark:text-white/80 dark:hover:bg-white/5"
                    href="/docs/ai"
                  >
                    AI
                  </Link>
                  <Link
                    className="flex items-center gap-1 rounded-lg px-3 py-1 font-medium text-[15px] text-black/80 tracking-tighter transition-colors duration-200 hover:bg-black/5 dark:text-white/80 dark:hover:bg-white/5"
                    href="/docs/agents"
                  >
                    Agents
                  </Link>
                  <Link
                    className="flex items-center gap-1 rounded-lg px-3 py-1 font-medium text-[15px] text-black/80 tracking-tighter transition-colors duration-200 hover:bg-black/5 dark:text-white/80 dark:hover:bg-white/5"
                    href="/docs/changelog"
                  >
                    Changelog
                  </Link>
                  <Link
                    className="flex items-center gap-1 rounded-lg px-3 py-1 font-medium text-[15px] text-black/80 tracking-tighter transition-colors duration-200 hover:bg-black/5 dark:text-white/80 dark:hover:bg-white/5"
                    href={PRO_TEMPLATES_PAGE}
                  >
                    Templates
                  </Link>
                  <Link
                    className="ml-1 flex items-center gap-1 rounded-lg bg-[#FF2D55]/[0.08] px-3 py-1 font-medium text-[#FF2D55] text-[15px] tracking-tighter transition-colors duration-200 hover:bg-[#FF2D55]/[0.15] dark:bg-[#FF2D55]/[0.12] dark:hover:bg-[#FF2D55]/[0.2]"
                    data-star-current
                    href={PRO_URL}
                    rel="noopener"
                    target="_blank"
                  >
                    Pro
                    <ArrowUpRightIcon
                      aria-hidden
                      className="size-3.5 opacity-70"
                    />
                  </Link>
                </nav>
              </div>

              {/* PROTOTYPE: today's right side, hidden once a design is on. */}
              <div
                className="hidden items-center gap-3 md:flex"
                data-star-current
              >
                <Link
                  className="group relative inline-flex items-center gap-2 rounded-md border border-transparent px-3 py-1.5 text-sm text-zinc-600 transition-colors hover:border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-800 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  href={siteConfig.links.github}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <div className="relative flex w-full items-center gap-2">
                    <GithubIcon className="h-4 w-4 text-black dark:text-white" />
                    <span className="sr-only">GitHub</span>
                    <Suspense fallback={<StarCountSkeleton />}>
                      <GithubStars />
                    </Suspense>
                  </div>
                </Link>
                <Link
                  aria-label="Kokonut UI on X"
                  className="group relative inline-flex items-center gap-2 rounded-md border border-transparent px-2 py-2 text-sm text-zinc-600 transition-colors hover:border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-800 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  href="https://x.com/dorianbaffier"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <XIcon className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                </Link>
                <span aria-hidden className="text-zinc-300 dark:text-zinc-700">
                  |
                </span>
                <ThemeToggle />
              </div>

              {/* PROTOTYPE, header 1: the pair. Pro is the Get Pro button
                  from the Pro site, and GitHub is its twin in white: the
                  count, and a star in the end key that fills. */}
              <div
                className="hidden items-center gap-2 md:flex"
                data-head-v="1"
              >
                <ThemeToggle />
                <a className={cn(KEYED, KEYED_WHITE)} {...GITHUB_LINK}>
                  <GithubIcon className="size-4" />
                  {STAR_WORD}
                  <Suspense fallback={null}>
                    <StarCount className="font-normal text-neutral-500 dark:text-neutral-400" />
                  </Suspense>
                  <span
                    aria-hidden
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
                  >
                    <StarIcon className="size-3.5" />
                  </span>
                </a>
                <GetPro />
              </div>

              {/* PROTOTYPE, header 2: the quiet pair, two soft pills. */}
              <div
                className="hidden items-center gap-2 md:flex"
                data-head-v="2"
              >
                <ThemeToggle />
                <a
                  className="group/star inline-flex h-8 items-center gap-2 rounded-full bg-black/[0.05] px-3.5 font-medium text-[14px] text-neutral-900 tracking-[-0.01em] transition-colors duration-150 ease-out hover:bg-black/[0.09] dark:bg-white/[0.08] dark:text-neutral-100 dark:hover:bg-white/[0.14]"
                  {...GITHUB_LINK}
                >
                  <GithubIcon className="size-4" />
                  {STAR_WORD}
                  <Suspense fallback={null}>
                    <StarCount className="font-normal text-neutral-500 dark:text-neutral-400" />
                  </Suspense>
                </a>
                <a
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#FF2D55]/[0.08] pr-2.5 pl-3.5 font-medium text-[#FF2D55] text-[14px] tracking-[-0.01em] transition-colors duration-150 ease-out hover:bg-[#FF2D55]/[0.15] dark:bg-[#FF2D55]/[0.12] dark:hover:bg-[#FF2D55]/[0.2]"
                  href={PRO_BUTTON_URL}
                  rel="noopener"
                  target="_blank"
                >
                  Pro
                  <ArrowUpRightIcon
                    aria-hidden
                    className="size-3.5 opacity-70"
                  />
                </a>
              </div>

              {/* PROTOTYPE, header 3: only Pro is a button; GitHub is the
                  mark, a star and the count. */}
              <div
                className="hidden items-center gap-2 md:flex"
                data-head-v="3"
              >
                <ThemeToggle />
                <a
                  className="group/star mr-1 inline-flex h-9 items-center gap-2 rounded-full px-3 text-[14px] text-neutral-900 transition-colors duration-150 ease-out hover:bg-black/5 dark:text-neutral-100 dark:hover:bg-white/5"
                  {...GITHUB_LINK}
                >
                  <GithubIcon className="size-[18px]" />
                  <span className="sr-only">Star on GitHub,</span>
                  <span className="flex items-center gap-1 text-neutral-600 dark:text-neutral-400">
                    <StarIcon className="size-3.5" />
                    <Suspense fallback={null}>
                      <StarCount />
                    </Suspense>
                  </span>
                </a>
                <GetPro />
              </div>

              <nav
                aria-label="Main"
                className="flex items-center gap-1 md:hidden"
              >
                <Link
                  className="rounded-md border border-transparent px-2.5 py-1.5 text-sm text-zinc-600 transition-colors hover:border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-800 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  href="/docs"
                >
                  Components
                </Link>
                <Link
                  className="rounded-md border border-transparent px-2.5 py-1.5 text-sm text-zinc-600 transition-colors hover:border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-800 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  href={PRO_TEMPLATES_PAGE}
                >
                  Templates
                </Link>
                <Link
                  className="rounded-md px-2.5 py-1.5 font-medium text-[#FF2D55] text-sm transition-colors hover:bg-[#FF2D55]/[0.08]"
                  href={PRO_URL}
                  rel="noopener"
                  target="_blank"
                >
                  Pro
                </Link>
                <ThemeToggle />
              </nav>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
