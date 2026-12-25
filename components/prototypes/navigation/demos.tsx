"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import BreadcrumbFold from "./breadcrumb-fold";
import PaginationDots from "./pagination-dots";
import SidebarDrag from "./sidebar-drag";
import SidebarSpaces from "./sidebar-spaces";
import SidebarTree from "./sidebar-tree";
import StepperLine from "./stepper-line";
import StepperRing from "./stepper-ring";
import StepperSegments from "./stepper-segments";
import TabBarFold from "./tab-bar-fold";
import TabBarNotch from "./tab-bar-notch";
import TabBarSlide from "./tab-bar-slide";

const PRIMARY =
  "flex h-10 cursor-pointer items-center justify-center rounded-full bg-zinc-900 px-5 font-medium text-[14px] text-white outline-none transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 disabled:cursor-default disabled:bg-zinc-200 disabled:text-zinc-500 dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500 dark:focus-visible:ring-offset-zinc-950 dark:hover:bg-zinc-300";
const QUIET =
  "flex h-10 cursor-pointer items-center justify-center rounded-full px-4 font-medium text-[14px] text-zinc-600 outline-none transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:invisible dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50";

const PLACES = [
  ["Hand-pulled noodles", "Noodle house · 0.4 km", 12],
  ["Charcoal chicken", "Grill · 0.9 km", 18],
  ["Tofu stew set", "Korean · 1.1 km", 16],
  ["Smoked brisket roll", "Sandwiches · 1.3 km", 20],
  ["Miso eggplant bowl", "Japanese · 1.6 km", 24],
  ["Green papaya salad", "Thai · 1.8 km", 22],
  ["Brown butter gnocchi", "Italian · 2.0 km", 28],
  ["Mapo tofu", "Sichuan · 2.2 km", 26],
  ["Lamb skewers", "Grill · 2.4 km", 31],
  ["Black sesame latte", "Cafe · 2.5 km", 19],
  ["Soft shell tacos", "Mexican · 2.7 km", 34],
  ["Buckwheat crepe", "French · 2.9 km", 30],
] as const;

function Screen({ children, bar }: { children: ReactNode; bar: ReactNode }) {
  return (
    <div className="relative h-[540px] w-full max-w-[360px] overflow-hidden rounded-[36px] bg-zinc-50 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-zinc-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-60% from-zinc-50 to-transparent dark:from-zinc-950"
      />
      <div className="absolute inset-x-3 bottom-3 z-10">{bar}</div>
    </div>
  );
}

export function FoldTabsDemo() {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <Screen bar={<TabBarFold scrollRef={scroller} />}>
      <div
        className="h-full overflow-y-auto overscroll-contain px-5 pt-7 pb-44 [scrollbar-width:none]"
        ref={scroller}
      >
        <p className="font-semibold text-[24px] text-zinc-950 tracking-tight dark:text-zinc-50">
          Near you
        </p>
        <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {PLACES.map(([name, place, minutes]) => (
            <li className="flex items-center gap-3 py-3.5" key={name}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-[15px] text-zinc-900 dark:text-zinc-50">
                  {name}
                </span>
                <span className="block truncate text-[13px] text-zinc-500 dark:text-zinc-400">
                  {place}
                </span>
              </span>
              <span className="text-[13px] text-zinc-600 tabular-nums dark:text-zinc-400">
                {minutes} min
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Screen>
  );
}

export function SlideTabsDemo() {
  return (
    <div className="flex w-full max-w-[360px] flex-col items-center">
      <TabBarSlide />
    </div>
  );
}

export function NotchTabsDemo() {
  return (
    <div className="flex w-full max-w-[360px] flex-col items-center">
      <TabBarNotch />
    </div>
  );
}

const SLIDES = [
  "photo-1501785888041-af3ef285b470",
  "photo-1506905925346-21bda4d32df4",
  "photo-1469474968028-56623f02e42e",
  "photo-1490806843957-31f4c9a91c65",
  "photo-1478436127897-769e1b3f0f36",
  "photo-1503899036084-c55cdd92da26",
  "photo-1466637574441-749b8f19452f",
  "photo-1501785888041-af3ef285b470&sat=-100",
  "photo-1506905925346-21bda4d32df4&sat=-100",
];

export function DotsDemo() {
  const [index, setIndex] = useState(0);
  const [over, setOver] = useState(false);
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <div
        className="relative aspect-[3/2] w-full overflow-hidden rounded-3xl bg-zinc-200 dark:bg-zinc-800"
        onPointerEnter={() => setOver(true)}
        onPointerLeave={() => setOver(false)}
      >
        {SLIDES.map((id, i) => (
          <div
            className={cn(
              "absolute inset-0 bg-center bg-cover transition-opacity duration-500 ease-out",
              i === index ? "opacity-100" : "opacity-0"
            )}
            key={id}
            style={{
              backgroundImage:
                `url(https://images.unsplash.com/${id}${id.includes("&") ? "&" : "?"}w=900&q=75)`.replace(
                  "&sat=-100&",
                  "?sat=-100&"
                ),
            }}
          />
        ))}
        <span className="absolute inset-0 rounded-3xl outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10" />
      </div>
      <PaginationDots
        count={SLIDES.length}
        onValueChange={setIndex}
        paused={over}
        value={index}
      />
    </div>
  );
}

/** A handle on the right edge, to try the breadcrumb at any width. */
export function FoldCrumbsDemo() {
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [width, setWidth] = useState(470);
  return (
    <div className="w-full max-w-[680px]">
      <div
        className="relative max-w-full rounded-2xl bg-white py-3 pr-7 pl-3 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]"
        ref={boxRef}
        style={{ width }}
      >
        <BreadcrumbFold />
        <div
          aria-hidden
          className="group absolute inset-y-0 -right-2 flex w-8 cursor-ew-resize touch-none items-center justify-center"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              x: e.clientX,
              w: boxRef.current?.offsetWidth ?? width,
            };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) {
              setWidth(Math.min(680, Math.max(280, d.w + e.clientX - d.x)));
            }
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        >
          <span className="h-6 w-1 rounded-full bg-zinc-300 transition-colors duration-150 group-hover:bg-zinc-500 dark:bg-zinc-600 dark:group-hover:bg-zinc-400" />
        </div>
      </div>
    </div>
  );
}

const ROWS: [string, string, string][] = [
  ["Noor Haddad", "The new landing copy is ready for a look", "9:41"],
  ["Tomas Lind", "Moved the review to Thursday, same room", "9:12"],
  ["Ines Moreau", "Three photos left to pick from Lisbon", "8:55"],
  ["Jun Park", "Budget approved, you can book the studio", "Mon"],
  ["Rosa Vega", "Notes from the call with Northwind", "Mon"],
];

const face = (name: string) =>
  `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;

function PageBody({ title, lead }: { title: string; lead: string }) {
  return (
    <div className="px-5 py-6 sm:px-7">
      <p className="truncate font-semibold text-[20px] text-zinc-950 tracking-tight dark:text-zinc-50">
        {title}
      </p>
      <p className="mt-1 truncate text-[14px] text-zinc-500 dark:text-zinc-400">
        {lead}
      </p>
      <ul className="mt-5 flex flex-col">
        {ROWS.map(([name, text, time]) => (
          <li
            className="flex h-16 items-center gap-3 border-zinc-100 border-t dark:border-white/[0.06]"
            key={name}
          >
            <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-100 font-medium text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {name
                .split(" ")
                .map((w) => w[0])
                .join("")}
              <span
                className="absolute inset-0 rounded-full bg-center bg-cover"
                style={{ backgroundImage: face(name) }}
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-[14px] text-zinc-900 dark:text-zinc-100">
                {name}
              </span>
              <span className="block truncate text-[13px] text-zinc-500 dark:text-zinc-400">
                {text}
              </span>
            </span>
            <span className="text-[12px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {time}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PAGES: Record<string, [string, string]> = {
  home: ["Home", "Drag the edge of the sidebar to fold it."],
  inbox: ["Inbox", "4 new since this morning."],
  calendar: ["Calendar", "Two meetings today."],
  people: ["People", "18 members in 3 teams."],
  library: ["Library", "Files shared with everyone."],
  atlas: ["Atlas redesign", "Due on January 16."],
  summer: ["Summer campaign", "2 reviews waiting for you."],
  podcast: ["Podcast season 3", "Episode 4 is in the edit."],
};

export function DragSidebarDemo() {
  const [id, setId] = useState("inbox");
  const [title, lead] = PAGES[id];
  return (
    <SidebarDrag className="rounded-3xl" onValueChange={setId} value={id}>
      <PageBody lead={lead} title={title} />
    </SidebarDrag>
  );
}

export function TreeSidebarDemo() {
  return (
    <div className="flex min-h-[520px] w-full justify-center pt-2">
      <SidebarTree />
    </div>
  );
}

export function SpacesSidebarDemo() {
  const [space, setSpace] = useState("work");
  const copy: Record<string, [string, string]> = {
    work: ["Standup notes", "Swipe the sidebar to change space."],
    studio: ["Festival poster", "Third round, two comments."],
    personal: ["Seoul in March", "Flights booked, hotel to find."],
  };
  const [title, lead] = copy[space];
  return (
    <SidebarSpaces className="rounded-3xl" onSpaceChange={setSpace}>
      <PageBody lead={lead} title={title} />
    </SidebarSpaces>
  );
}

export function LineStepperDemo() {
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState<"idle" | "pending" | "error">("idle");
  const tried = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const label = ["Continue", "Continue", "Pay ₩48,000", "Place order"][step];

  const next = () => {
    if (step !== 2) {
      setStep((s) => s + 1);
      return;
    }
    setStatus("pending");
    timer.current = setTimeout(() => {
      // The first card fails, so the error state shows up on the way.
      if (tried.current) {
        setStatus("idle");
        setStep(3);
      } else {
        tried.current = true;
        setStatus("error");
      }
    }, 1200);
  };

  return (
    <div className="flex w-full max-w-xl flex-col gap-8">
      <StepperLine
        onValueChange={(i) => {
          setStatus("idle");
          setStep(i);
        }}
        status={status}
        value={step}
      />
      <div className="flex justify-between">
        <button
          className={QUIET}
          disabled={step === 0}
          onClick={() => {
            clearTimeout(timer.current);
            setStatus("idle");
            setStep((s) => Math.min(s, 4) - 1);
          }}
          type="button"
        >
          Back
        </button>
        <button
          className={PRIMARY}
          disabled={step > 3 || status === "pending"}
          onClick={next}
          type="button"
        >
          {status === "error" ? "Try again" : (label ?? "Order placed")}
        </button>
      </div>
    </div>
  );
}

const QUESTIONS: [string, string[]][][] = [
  [
    ["Coffee", ["Flat white", "Cortado", "Filter"]],
    ["Milk", ["Whole", "Oat", "None"]],
  ],
  [
    ["Cup", ["Small", "Medium", "Large"]],
    ["Temperature", ["Hot", "Iced"]],
  ],
  [
    ["Extra shot", ["No", "One", "Two"]],
    ["Syrup", ["None", "Vanilla", "Hazelnut"]],
  ],
  [
    ["Where", ["Sinchon", "Hongdae", "Mapo"]],
    ["When", ["Now", "In 15 min", "In 30 min"]],
  ],
];

export function SegmentStepperDemo() {
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({
    Coffee: "Flat white",
    Milk: "Oat",
    Cup: "Medium",
  });
  const asked = QUESTIONS[Math.min(step, 3)];
  const answered = asked.filter(([q]) => answers[q]).length;
  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <StepperSegments
        onValueChange={setStep}
        progress={answered / asked.length}
        value={step}
      />
      <div className="flex flex-col gap-4">
        {asked.map(([question, options]) => (
          <div
            className="flex flex-wrap items-center justify-between gap-2"
            key={question}
          >
            <span className="text-[14px] text-zinc-900 dark:text-zinc-100">
              {question}
            </span>
            <div className="flex gap-1.5">
              {options.map((option) => (
                <button
                  aria-pressed={answers[question] === option}
                  className={cn(
                    "h-9 cursor-pointer rounded-full px-3.5 text-[13px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-emerald-600",
                    answers[question] === option
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  )}
                  key={option}
                  onClick={() =>
                    setAnswers((a) => ({ ...a, [question]: option }))
                  }
                  type="button"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <button
          className={PRIMARY}
          disabled={answered < asked.length || step > 3}
          onClick={() => setStep((s) => s + 1)}
          type="button"
        >
          {["Continue", "Continue", "Continue", "Order"][step] ?? "Ordered"}
        </button>
      </div>
    </div>
  );
}

export function RingStepperDemo() {
  const [step, setStep] = useState(2);
  return (
    <div className="flex min-h-[440px] w-full max-w-sm flex-col gap-4">
      <StepperRing onValueChange={setStep} value={step} />
      <div className="flex justify-between">
        <button
          className={QUIET}
          disabled={step === 0}
          onClick={() => setStep((s) => s - 1)}
          type="button"
        >
          Back
        </button>
        <button
          className={PRIMARY}
          disabled={step > 4}
          onClick={() => setStep((s) => s + 1)}
          type="button"
        >
          {step > 4 ? "Done" : "Finish this step"}
        </button>
      </div>
    </div>
  );
}
