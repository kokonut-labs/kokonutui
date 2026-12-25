"use client";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChartLineIcon,
  MessageCircleIcon,
  ShoppingBagIcon,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import Accordion, {
  type AccordionItem,
} from "@/components/kokonutui/accordion";
import AnimatedBeam, {
  type BeamFlow,
} from "@/components/kokonutui/animated-beam";
import RotatingText from "@/components/kokonutui/rotating-text";
import ScrollTextReveal from "@/components/kokonutui/scroll-text-reveal";
import TextMarquee from "@/components/kokonutui/text-marquee";
import { cn } from "@/lib/utils";
import {
  Closing,
  Exhibit,
  Hero,
  IN_CHAT,
  Shelf,
  Tile,
  WallGrid,
} from "./gallery";
import type { CategoryLink, GalleryPart, Wall } from "./gallery-parts";
import {
  A_SHELF,
  A_WALLS,
  B_WALLS,
  C_GRIDS,
  C_STAGE,
  D_ROWS,
  E_WALLS,
  type LandingId,
} from "./landings-data";
import { LIVE, useNearViewport } from "./live";
import { ClaudeMark, CursorMark, OpenAIMark } from "./logos";
import { ProSection } from "./pro-section";
import { EASE_COLORS, enter, FOCUS, INK, LINK, SOFT } from "./styles";

interface LandingProps {
  parts: GalleryPart[];
  categories: CategoryLink[];
}

type Parts = Map<string, GalleryPart>;

/** The homepage proposals: today's look, with the new parts in it. */
export function Landing({
  id,
  parts,
  categories,
}: LandingProps & { id: LandingId }) {
  const byName: Parts = new Map(parts.map((part) => [part.name, part]));
  const Page = PAGES[id];
  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-[1320px] px-5 pb-24 sm:px-8">
        <Page categories={categories} parts={byName} />
        <Closing categories={categories} />
        <ProSection />
      </div>
    </MotionConfig>
  );
}

interface PageProps {
  parts: Parts;
  categories: CategoryLink[];
}

const PAGES: Record<LandingId, (props: PageProps) => ReactNode> = {
  a: NewParts,
  b: WhatYouBuild,
  c: BigParts,
  d: Shelves,
  e: OwnParts,
};

/** Puts each item's part on it, and drops the ones the docs don't have. */
function withParts<T extends { name: string }>(items: T[], parts: Parts) {
  return items.flatMap((item) => {
    const part = parts.get(item.name);
    return part && LIVE[item.name] ? [{ ...item, part }] : [];
  });
}

function Heading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2
      className={cn(
        "mb-14 text-balance text-center font-semibold text-[clamp(28px,4vw,40px)] leading-[1.05] tracking-[-0.045em] md:mb-20",
        INK
      )}
      id={id}
    >
      {children}
    </h2>
  );
}

function Walls({ walls, parts }: { walls: Wall[]; parts: Parts }) {
  return walls.map((wall) => (
    <section
      aria-labelledby={`${wall.id}-title`}
      className="pt-28 md:pt-40"
      key={wall.id}
    >
      <Heading id={`${wall.id}-title`}>{wall.title}</Heading>
      <WallGrid
        bleed
        columns={wall.columns.map((column) => withParts(column, parts))}
      />
    </section>
  ));
}

/** A: today's page, with the shelf and both walls restocked. */
function NewParts({ parts }: PageProps) {
  return (
    <>
      <Hero>
        <Shelf items={withParts(A_SHELF, parts)} />
      </Hero>
      <Walls parts={parts} walls={A_WALLS} />
    </>
  );
}

/** B: the page asks what you're building and shows the parts for it. */
function WhatYouBuild({ parts }: PageProps) {
  const [open, setOpen] = useState(B_WALLS[0].id);
  const wall = B_WALLS.find((w) => w.id === open) ?? B_WALLS[0];
  return (
    <>
      <Hero />
      <section aria-labelledby="build-title" className="pt-16 md:pt-20">
        <h2
          className={cn(
            "home-enter text-center font-semibold text-[clamp(24px,3vw,30px)] leading-[1.05] tracking-[-0.04em]",
            INK
          )}
          id="build-title"
          style={enter(4)}
        >
          What are you building?
        </h2>
        <div
          className="home-enter -mx-5 mt-6 mb-14 flex justify-start overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:justify-center sm:px-0 md:mb-16 [&::-webkit-scrollbar]:hidden"
          style={enter(5)}
        >
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't be a flex row in Safari */}
          <div
            aria-labelledby="build-title"
            className="flex gap-1"
            role="group"
          >
            {B_WALLS.map((w) => (
              <button
                aria-pressed={w.id === open}
                className={cn(
                  "relative h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-[15px] tracking-[-0.01em]",
                  EASE_COLORS,
                  FOCUS,
                  w.id === open
                    ? "text-white dark:text-black"
                    : "text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white"
                )}
                key={w.id}
                onClick={() => setOpen(w.id)}
                onPointerEnter={() => {
                  // Its parts are loading by the time it's pressed.
                  for (const item of w.columns.flat()) {
                    LIVE[item.name]?.preload();
                  }
                }}
                type="button"
              >
                {w.id === open ? (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-neutral-900 dark:bg-white"
                    layoutId="build-pill"
                    transition={{
                      type: "spring",
                      visualDuration: 0.3,
                      bounce: 0,
                    }}
                  />
                ) : null}
                <span className="relative">{w.title}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="home-enter" key={wall.id}>
          <WallGrid
            bleed
            columns={wall.columns.map((column) => withParts(column, parts))}
          />
        </div>
      </section>
    </>
  );
}

/** C: fewer thirds, more parts at the size people will use them. */
function BigParts({ parts }: PageProps) {
  const [left, center, right] = withParts(C_STAGE, parts);
  return (
    <>
      <Hero>
        <div className="flex w-full items-end justify-center gap-12">
          {[left, center, right].map((item, i) =>
            item ? (
              <div
                className={cn("shrink-0", i !== 1 && "hidden xl:block")}
                key={item.name}
                style={{ width: `min(${item.width}px, 88vw)` }}
              >
                <Exhibit
                  order={i === 1 ? 0 : 1}
                  part={item.part}
                  room={item.room}
                />
              </div>
            ) : null
          )}
        </div>
      </Hero>
      {C_GRIDS.map((grid) => (
        <section
          aria-labelledby={`${grid.id}-title`}
          className="pt-28 md:pt-40"
          key={grid.id}
        >
          <Heading id={`${grid.id}-title`}>{grid.title}</Heading>
          <div className="grid grid-flow-dense grid-cols-1 gap-x-10 gap-y-16 md:grid-cols-2 md:gap-y-[72px] lg:grid-cols-3 xl:gap-x-14">
            {withParts(grid.items, parts).map((item) => (
              <div
                className={cn("min-w-0", item.wide && "md:col-span-2")}
                key={item.name}
              >
                <Tile
                  bleed
                  card={IN_CHAT.has(item.name)}
                  narrow={item.narrow}
                  part={item.part}
                  room={item.room}
                />
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

/** D: the hero's shelf, once per category. */
function Shelves({ parts, categories }: PageProps) {
  return (
    <>
      <Hero />
      <div className="flex flex-col gap-24 pt-16 md:gap-32 md:pt-20">
        {D_ROWS.map((row) => (
          <Row
            href={
              categories.find((c) => c.url.endsWith(`/${row.slug}`))?.url ??
              "/docs"
            }
            items={withParts(row.items, parts)}
            key={row.slug}
            title={row.title}
          />
        ))}
      </div>
    </>
  );
}

/** Lines the first part up with the page's left edge, and the last with its right. */
const EDGE = "max(20px, calc((100vw - 1256px) / 2))";

function Row({
  title,
  href,
  items,
}: {
  title: string;
  href: string;
  items: { name: string; room: number; width: number; part: GalleryPart }[];
}) {
  const { ref, near } = useNearViewport<HTMLElement>();
  const scroller = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  const id = `row-${title.toLowerCase().replaceAll(" ", "-")}`;

  useEffect(() => {
    const el = scroller.current;
    if (!el) {
      return;
    }
    const read = () => {
      const start = el.scrollLeft < 8;
      const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
      setEnds((was) =>
        was.start === start && was.end === end ? was : { start, end }
      );
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      el.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);

  const go = (direction: 1 | -1) => {
    const el = scroller.current;
    el?.scrollBy({
      left: direction * el.clientWidth * 0.7,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  return (
    <section aria-labelledby={id} ref={ref}>
      <div className="flex items-baseline gap-4">
        <h2
          className={cn(
            "font-semibold text-[clamp(26px,3vw,32px)] leading-[1.05] tracking-[-0.045em]",
            INK
          )}
          id={id}
        >
          {title}
        </h2>
        <Link
          aria-label={`See all ${title}`}
          className={cn("text-[15px]", SOFT, LINK)}
          href={href}
        >
          See all
        </Link>
        <div className="ml-auto hidden gap-1 self-center md:flex">
          <RowButton
            disabled={ends.start}
            label={`Back in ${title}`}
            onClick={() => go(-1)}
          >
            <ArrowLeftIcon className="size-[18px]" />
          </RowButton>
          <RowButton
            disabled={ends.end}
            label={`More in ${title}`}
            onClick={() => go(1)}
          >
            <ArrowRightIcon className="size-[18px]" />
          </RowButton>
        </div>
      </div>
      <div
        className="mt-2 ml-[calc(50%-50vw)] flex w-screen snap-x items-end gap-14 overflow-x-auto pt-8 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={scroller}
        style={{ paddingInline: EDGE, scrollPaddingInline: EDGE }}
      >
        {items.map((item) => (
          <div
            className="shrink-0 snap-start"
            key={item.name}
            style={{ width: `min(${item.width}px, 100vw - 56px)` }}
          >
            <Exhibit
              card={IN_CHAT.has(item.name)}
              eager={near}
              order={0}
              part={item.part}
              room={item.room}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function RowButton({
  children,
  label,
  disabled,
  onClick,
}: {
  children: ReactNode;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-full text-black/70 hover:bg-black/[0.05] hover:text-black disabled:pointer-events-none disabled:text-black/20 dark:text-white/70 dark:disabled:text-white/20 dark:hover:bg-white/[0.08] dark:hover:text-white",
        EASE_COLORS,
        FOCUS
      )}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

/** The logo's dark-mode colors, for the beam's hub, which is dark in both themes. */
function KokonutMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 32 32">
      <path
        clipRule="evenodd"
        d="M12.3648 24.1405C14.6064 28.0604 20.8103 29.697 24.6929 27.4339C27.8845 25.5736 29.3086 21.2027 28.4693 17.5285C28.1096 15.9541 27.1074 14.6134 25.8747 13.5825C25.6863 13.425 25.4956 13.2735 25.3027 13.1283C25.774 13.6388 26.1977 14.2131 26.5602 14.8471C28.9673 19.0563 27.7712 24.3031 23.8886 26.5662C20.006 28.8294 14.9072 27.2517 12.5001 23.0425C11.8755 21.9504 11.4935 20.7884 11.3381 19.6268C11.2795 21.2244 11.6024 22.8074 12.3648 24.1405Z"
        fill="white"
        fillRule="evenodd"
      />
      <path
        d="M25.9168 19.2687C25.9168 22.5942 23.2465 25.2901 19.9526 25.2901C16.6586 25.2901 13.9883 22.5942 13.9883 19.2687C13.9883 15.9431 16.6586 13.2472 19.9526 13.2472C23.2465 13.2472 25.9168 15.9431 25.9168 19.2687Z"
        fill="white"
      />
      <path
        d="M10.5093 17.5201C10.4205 16.8417 5.69462 7.16362 10.5094 5.17374C15.3243 3.18386 18.1576 2.81449 18.1576 2.81449C18.1576 2.81449 21.164 2.36224 23.329 0.281899C25.4941 -1.79844 22.3677 8.24902 21.164 10.3294C19.9603 12.4097 17.4636 12.1383 16.037 13.5403C14.6104 14.9423 13.3087 17.5201 13.3087 17.5201C13.3087 17.5201 12.6435 15.4945 12.6435 13.5403C12.6435 11.5861 17.4191 6.16869 17.4191 6.16869C19.5143 4.72151 13.9863 7.71925 12.0247 11.6409C10.4521 14.7848 10.4842 17.1024 10.5129 17.5484C10.5259 17.6546 10.5195 17.6504 10.5129 17.5484C10.5119 17.5397 10.5107 17.5303 10.5093 17.5201Z"
        fill="#3BB44B"
      />
      <path
        d="M10.9942 20.2939C10.5685 20.3508 4.49534 23.3781 3.24664 20.2939C1.99795 17.2096 1.76616 15.3947 1.76616 15.3947C1.76616 15.3947 1.48236 13.4689 0.176898 12.082C-1.12857 10.6952 5.17645 12.6979 6.48191 13.4689C7.78736 14.24 7.61708 15.8393 8.49684 16.7531C9.37661 17.6669 10.9942 18.5007 10.9942 18.5007C10.9942 18.5007 9.72314 18.9269 8.49684 18.9269C7.27054 18.9269 3.871 15.8677 3.871 15.8677C2.96285 14.5256 4.84401 18.0667 7.30491 19.3232C9.27778 20.3306 10.7321 20.31 11.012 20.2916C11.0786 20.2833 11.076 20.2874 11.012 20.2916C11.0066 20.2923 11.0006 20.2931 10.9942 20.2939Z"
        fill="#3BB44B"
      />
    </svg>
  );
}

const icon = "size-full";

const FLOWS: BeamFlow[] = [
  {
    from: {
      name: "Claude",
      logo: <ClaudeMark className={cn(icon, "text-[#D97757]")} />,
    },
    to: {
      name: "Your chat",
      logo: <MessageCircleIcon className={cn(icon, "text-[#7c4dff]")} />,
    },
    event: "Let people pay in the chat",
    result: "AI Checkout added",
    colors: ["#D97757", "#7c4dff"],
  },
  {
    from: {
      name: "Cursor",
      logo: <CursorMark className={cn(icon, INK)} />,
    },
    to: {
      name: "Your shop",
      logo: <ShoppingBagIcon className={cn(icon, "text-[#f0562b]")} />,
    },
    event: "We need a product card",
    result: "Product Card added",
    colors: ["#737373", "#f0562b"],
  },
  {
    from: {
      name: "ChatGPT",
      logo: <OpenAIMark className={cn(icon, INK)} />,
    },
    to: {
      name: "Your dashboard",
      logo: <ChartLineIcon className={cn(icon, "text-[#0ea56b]")} />,
    },
    event: "Chart the last six months",
    result: "Line Chart added",
    colors: ["#737373", "#0ea56b"],
  },
];

const QUESTIONS: AccordionItem[] = [
  {
    id: "free",
    question: "Is it free?",
    answer:
      "Yes. Every component here is open source under the MIT license, for personal and commercial work. Kokonut UI Pro is a separate, paid set.",
  },
  {
    id: "add",
    question: "How do I add a component?",
    answer:
      "Copy the command from its page. The shadcn CLI puts the file in your project and installs the packages it needs.",
  },
  {
    id: "agent",
    question: "Can my agent do it for me?",
    answer:
      "Yes. Kokonut UI has an MCP server and is a plugin in ChatGPT and Claude, so you can ask for a component in your own words.",
  },
  {
    id: "need",
    question: "What does my project need?",
    answer: "React, Tailwind CSS and shadcn/ui. TypeScript helps.",
  },
  {
    id: "change",
    question: "Can I change the code?",
    answer:
      "All of it. Once the file is in your project it's yours, and nothing we ship later will touch it.",
  },
];

/** One line under a part of the page, saying which component it is. */
function Made({
  children,
  part,
  className,
}: {
  children: ReactNode;
  part?: GalleryPart;
  className?: string;
}) {
  return part ? (
    <p className={cn("text-center text-[14px]", SOFT, className)}>
      {children}{" "}
      <Link className={LINK} href={part.url}>
        {part.title}
      </Link>
    </p>
  ) : null;
}

/** E: the headline, the pitch and the questions are components too. */
function OwnParts({ parts }: PageProps) {
  return (
    <>
      <Hero
        title={
          // Both lines at the drum's size, which is 7.4vw at most.
          <span className="block text-[length:min(1em,7.4vw)]">
            UI and AI components
            <RotatingText
              className="-my-[0.12em] py-[0.12em] text-left text-[length:inherit] text-inherit tracking-[inherit] [mask-image:linear-gradient(transparent,black_0.12em,black_calc(100%-0.12em),transparent)] dark:text-inherit"
              mode="auto"
              prefix="for building"
              words={[
                "chat apps.",
                "web shops.",
                "AI agents.",
                "websites.",
                "SaaS apps.",
              ]}
            />
          </span>
        }
      >
        <div className="flex w-full flex-col items-center">
          <AnimatedBeam
            className="max-w-[1040px]"
            flows={FLOWS}
            hub={<KokonutMark className="size-full" />}
          />
          <Made className="mt-8" part={parts.get("animated-beam")}>
            Drawn with
          </Made>
        </div>
      </Hero>
      <Walls parts={parts} walls={E_WALLS} />
      <section aria-label="How it works" className="pt-20">
        <ScrollTextReveal
          mode="page"
          text="*Copy the file.* One command puts it in your project, next to the code you already have. Read it, rename it, change the colors, delete the half you don't need. There is no package to update and no theme to fight. *It's yours.*"
        />
        <Made part={parts.get("scroll-text-reveal")}>Edited down by</Made>
      </section>
      <section
        aria-labelledby="questions-title"
        className="flex flex-col items-center pt-28 md:pt-40"
      >
        <Heading id="questions-title">Questions</Heading>
        <Accordion defaultValue={["free"]} items={QUESTIONS} />
        <Made className="mt-8" part={parts.get("accordion")}>
          Answered in an
        </Made>
      </section>
      <section aria-label="Kokonut UI" className="pt-28 md:pt-36">
        <div className="ml-[calc(50%-50vw)] w-screen overflow-hidden">
          <TextMarquee
            phrases={[
              "Free and open source",
              "Copy the file, keep the code",
              "Works with your agent",
            ]}
          />
        </div>
        <Made className="mt-8" part={parts.get("text-marquee")}>
          Tied with a
        </Made>
      </section>
    </>
  );
}
