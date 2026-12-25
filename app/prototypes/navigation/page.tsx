import type { Metadata } from "next";
import type { ReactNode } from "react";
import BreadcrumbPath from "@/components/prototypes/navigation/breadcrumb-path";
import BreadcrumbSwitch from "@/components/prototypes/navigation/breadcrumb-switch";
import {
  DotsDemo,
  DragSidebarDemo,
  FoldCrumbsDemo,
  FoldTabsDemo,
  LineStepperDemo,
  NotchTabsDemo,
  RingStepperDemo,
  SegmentStepperDemo,
  SlideTabsDemo,
  SpacesSidebarDemo,
  TreeSidebarDemo,
} from "@/components/prototypes/navigation/demos";
import PaginationReel from "@/components/prototypes/navigation/pagination-reel";
import PaginationScrub from "@/components/prototypes/navigation/pagination-scrub";
import { ThemeSwitch } from "@/components/prototypes/navigation/theme-switch";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Navigation prototypes",
  robots: "noindex, nofollow",
};

interface Option {
  id: string;
  name: string;
  what: string;
  demo: ReactNode;
  /** Takes the full row. */
  wide?: boolean;
  pick?: boolean;
}

const GROUPS: { id: string; title: string; options: Option[] }[] = [
  {
    id: "sidebar",
    title: "Sidebar",
    options: [
      {
        id: "sidebar-a",
        name: "A. Drag to fold",
        what: "Drag the edge. Labels fade, counts ride onto their icons, and it settles as a rail. Double-click the edge to toggle.",
        demo: <DragSidebarDemo />,
        wide: true,
        pick: true,
      },
      {
        id: "sidebar-b",
        name: "B. Drawn tree",
        what: "For nested pages. One line runs from the section to the page you are on and redraws when you pick another.",
        demo: <TreeSidebarDemo />,
      },
      {
        id: "sidebar-c",
        name: "C. Spaces",
        what: "Swipe or scroll the sidebar sideways to change space. The color follows your finger.",
        demo: <SpacesSidebarDemo />,
      },
    ],
  },
  {
    id: "breadcrumb",
    title: "Breadcrumb",
    options: [
      {
        id: "breadcrumb-a",
        name: "A. Folding shelf",
        what: "Drag the handle. Middle folders fold to spines when room runs out; point at one and it opens in place.",
        demo: <FoldCrumbsDemo />,
        wide: true,
      },
      {
        id: "breadcrumb-b",
        name: "B. Switcher",
        what: "Every level is a menu that opens right on top of its crumb. The pick rolls in.",
        demo: <BreadcrumbSwitch />,
        pick: true,
      },
      {
        id: "breadcrumb-c",
        name: "C. Editable path",
        what: "Click the empty space and the same text becomes a path field that completes as you type.",
        demo: <BreadcrumbPath />,
      },
    ],
  },
  {
    id: "pagination",
    title: "Pagination",
    options: [
      {
        id: "pagination-a",
        name: "A. Number reel",
        what: "Numbers roll under a plate, so Next never moves. Hold Next to run, click the plate to type a page.",
        demo: <PaginationReel />,
        pick: true,
      },
      {
        id: "pagination-b",
        name: "B. Scrubber",
        what: "One tick per page. Run along them to read what each page holds before you go there.",
        demo: <PaginationScrub />,
      },
      {
        id: "pagination-c",
        name: "C. Carousel dots",
        what: "The current dot stretches and fills like a timer. Long rows scroll and taper.",
        demo: <DotsDemo />,
        wide: true,
      },
    ],
  },
  {
    id: "stepper",
    title: "Stepper",
    options: [
      {
        id: "stepper-a",
        name: "A. One line",
        what: "The line runs to the next step, circles its number and leaves a check and the answer. The first payment fails on purpose.",
        demo: <LineStepperDemo />,
        wide: true,
      },
      {
        id: "stepper-b",
        name: "B. Tiles",
        what: "The current step opens and fills as you answer, then closes to a check.",
        demo: <SegmentStepperDemo />,
        pick: true,
      },
      {
        id: "stepper-c",
        name: "C. Ring",
        what: "One row for phones. Open it and the ring uncoils into the rail of the full list.",
        demo: <RingStepperDemo />,
      },
    ],
  },
  {
    id: "tab-bar",
    title: "Mobile Tab Bar",
    options: [
      {
        id: "tab-bar-a",
        name: "A. Slide",
        what: "Tap, or slide a thumb across. Icons fill in as the plate passes over them.",
        demo: <SlideTabsDemo />,
      },
      {
        id: "tab-bar-b",
        name: "B. Notch",
        what: "The notch runs to the tab you tap while the ball dips and comes up under it.",
        demo: <NotchTabsDemo />,
      },
      {
        id: "tab-bar-c",
        name: "C. Fold on scroll",
        what: "Scroll the list. The tabs fold into the current one and the live order drops in beside it.",
        demo: <FoldTabsDemo />,
        wide: true,
        pick: true,
      },
    ],
  },
];

function Plate({ option }: { option: Option }) {
  return (
    <figure
      className={cn(
        "flex min-w-0 scroll-mt-6 flex-col rounded-3xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-black dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]",
        option.wide && "lg:col-span-2"
      )}
      id={option.id}
    >
      <figcaption className="px-6 pt-5">
        <span className="font-semibold text-[15px] text-zinc-950 dark:text-zinc-50">
          {option.name}
        </span>
        {option.pick ? (
          <span className="ml-2 text-[13px] text-orange-700 dark:text-orange-400">
            My pick
          </span>
        ) : null}
        <span className="mt-0.5 block max-w-[62ch] text-pretty text-[13px] text-zinc-600 leading-5 dark:text-zinc-400">
          {option.what}
        </span>
      </figcaption>
      <div
        className="flex min-h-[260px] flex-1 items-center justify-center p-4 sm:p-6"
        data-demo={option.id}
      >
        {option.demo}
      </div>
    </figure>
  );
}

/** Three directions for each navigation component, to compare and pick. */
export default function NavigationPrototypes() {
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-16 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-semibold text-[28px] text-zinc-950 tracking-tight dark:text-zinc-50">
          Navigation prototypes
        </h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
          {GROUPS.map((group) => (
            <a
              className="text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
              href={`#${group.id}`}
              key={group.id}
            >
              {group.title}
            </a>
          ))}
          <ThemeSwitch />
        </div>
      </header>
      {GROUPS.map((group) => (
        <section className="scroll-mt-6" id={group.id} key={group.id}>
          <h2 className="mb-4 font-semibold text-[20px] text-zinc-950 tracking-tight dark:text-zinc-50">
            {group.title}
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {group.options.map((option) => (
              <Plate key={option.id} option={option} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
