import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import GithubIcon from "@/components/icons/github-icon";
import { StarCount } from "@/components/star/star-count";
import { StarIcon } from "@/components/star/star-icon";
import { siteConfig } from "@/config/site";
import { PRO_TEMPLATES_PAGE } from "@/lib/pro-templates";
import { ThemeToggle } from "@/lib/theme-toggle";
import { cn } from "@/lib/utils";

const PRO_URL =
  "https://kokonutui.pro/?utm_source=kokonutui.com&utm_medium=header&utm_content=nav";
/** The Get Pro button on the right edge; the phone nav keeps the plain link. */
const PRO_BUTTON_URL =
  "https://kokonutui.pro/?utm_source=kokonutui.com&utm_medium=header&utm_content=button";
/**
 * The two buttons at the header's right edge share one shape: a pill that
 * ends in a round key. Pointed at, the pill changes shade and the key
 * answers (the star fills, the arrow swaps); pressed, the whole pill sinks a
 * pixel and darkens, so the click is felt. Nothing scales.
 */
const KEYED = cn(
  "inline-flex h-9 shrink-0 select-none items-center gap-2 rounded-full pr-1 pl-3.5 font-medium text-[14px] tracking-[-0.01em]",
  "transition-[background-color,box-shadow,translate] duration-150 ease-out active:translate-y-px active:duration-75 motion-reduce:active:translate-y-0",
  "outline-none focus-visible:ring-2 focus-visible:ring-black/25 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/35 dark:focus-visible:ring-offset-black"
);
const KEY =
  "relative grid size-7 shrink-0 place-items-center overflow-hidden rounded-full transition-colors duration-150 ease-out";
const SWAP =
  "size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/** GitHub, with the star count: the white twin of Get Pro. */
function StarOnGithub({ quiet = false }: { quiet?: boolean }) {
  if (quiet) {
    // PROTOTYPE (hero B): GitHub steps back to a plain link so Get Pro is
    // the only filled button in the header.
    return (
      <a
        className="inline-flex h-9 items-center gap-2 rounded-full px-3 font-medium text-[14px] text-neutral-600 tracking-[-0.01em] outline-none transition-colors duration-150 ease-out hover:bg-black/5 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-black/25 dark:text-neutral-400 dark:focus-visible:ring-white/35 dark:hover:bg-white/5 dark:hover:text-white"
        href={siteConfig.links.github}
        rel="noopener noreferrer"
        target="_blank"
      >
        <GithubIcon className="size-4" />
        <span>
          Star<span className="sr-only"> on GitHub,</span>
        </span>
        <Suspense fallback={null}>
          <StarCount className="font-normal text-neutral-400 tabular-nums dark:text-neutral-500" />
        </Suspense>
      </a>
    );
  }
  return (
    <a
      className={cn(
        KEYED,
        "group/star bg-white text-neutral-900 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] hover:bg-neutral-100 hover:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.16)] active:bg-neutral-200 dark:bg-neutral-950 dark:text-neutral-100 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] dark:active:bg-neutral-700 dark:hover:bg-neutral-800 dark:hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22)]"
      )}
      href={siteConfig.links.github}
      rel="noopener noreferrer"
      target="_blank"
    >
      <GithubIcon className="size-4" />
      <span>
        Star<span className="sr-only"> on GitHub,</span>
      </span>
      <Suspense fallback={null}>
        <StarCount className="font-normal text-neutral-500 tabular-nums dark:text-neutral-400" />
      </Suspense>
      <span
        aria-hidden
        className={cn(
          KEY,
          "bg-neutral-100 text-neutral-900 group-hover/star:bg-neutral-900 group-hover/star:text-white dark:bg-neutral-800 dark:text-neutral-100 dark:group-hover/star:bg-white dark:group-hover/star:text-neutral-950"
        )}
      >
        <StarIcon className="size-3.5" />
      </span>
    </a>
  );
}

/**
 * The Pro site's Get Pro button at header size: ink, with a red key at the
 * end. Pointed at, the pill lightens, the key turns a brighter red, and its
 * arrow leaves along its own direction while a second one arrives behind
 * it; pressed, the key goes dark red.
 */
function GetPro({ size = "sm" }: { size?: "sm" | "md" | "lg" }) {
  return (
    <a
      className={cn(
        KEYED,
        // PROTOTYPE (hero A/B/C): a bigger Get Pro.
        size === "md" && "h-10 gap-3 pl-4 text-[15px]",
        size === "lg" && "h-11 gap-3 pl-5 text-[15.5px]",
        "group/pro gap-2.5 bg-neutral-900 text-white hover:bg-neutral-700 active:bg-black dark:bg-white dark:text-neutral-950 dark:active:bg-neutral-400 dark:hover:bg-neutral-300"
      )}
      href={PRO_BUTTON_URL}
      rel="noopener"
      target="_blank"
    >
      Get Pro
      <span
        aria-hidden
        className={cn(
          KEY,
          size === "md" && "size-8",
          size === "lg" && "size-9",
          "bg-[#FF2D55] text-white group-hover/pro:bg-[#FF4D6D] group-active/pro:bg-[#C81E3E]"
        )}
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

/**
 * PROTOTYPE (hero lab): `lab` picks one of three header layouts for
 * /prototypes/hero/[id]. All three run the bar edge to edge so the nav sits
 * further left; they differ in how big Get Pro gets and how GitHub sits.
 */
const PRO_SIZE = { now: "sm", a: "md", b: "lg", c: "md" } as const;

export function Header({ lab }: { lab?: "a" | "b" | "c" }) {
  const wide = lab !== undefined;
  return (
    <header className="sticky top-0 right-0 left-0 z-50">
      <div className="w-full bg-white dark:bg-black">
        <div className="flex w-full flex-col items-center justify-center">
          <div
            className={cn(
              "relative flex w-full items-center justify-between px-6 py-3.5",
              wide && "lg:px-8",
              lab === "b" && "md:py-4"
            )}
          >
            <div
              className={cn(
                "relative z-10 mx-auto flex w-full max-w-[1400px] items-center justify-between gap-2",
                wide && "max-w-none"
              )}
            >
              <div
                className={cn(
                  "flex items-center gap-3 sm:gap-6",
                  lab === "a" && "sm:gap-8"
                )}
              >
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
                {lab === "a" ? null : (
                  <span
                    aria-hidden
                    className="text-zinc-300 dark:text-zinc-700"
                  >
                    |
                  </span>
                )}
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
                </nav>
              </div>

              <div
                className={cn(
                  "hidden items-center gap-2 md:flex",
                  lab === "b" && "gap-1.5"
                )}
              >
                <ThemeToggle />
                <StarOnGithub quiet={lab === "b"} />
                <GetPro size={PRO_SIZE[lab ?? "now"]} />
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
