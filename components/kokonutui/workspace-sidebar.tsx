"use client";

/**
 * @author: @dorianbaffier
 * @description: Workspace Sidebar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AudioLines,
  Briefcase,
  CalendarDays,
  FileText,
  Folder,
  Heart,
  Image as ImageIcon,
  type LucideIcon,
  Palette,
  Plane,
  Receipt,
  Users,
} from "lucide-react";
import {
  animate,
  type MotionValue,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface SpaceLink {
  id: string;
  label: string;
  icon: LucideIcon;
  count?: number;
}

export interface Space {
  id: string;
  name: string;
  icon: LucideIcon;
  /** The wash behind the sidebar, in light and in dark, as hex. */
  tint: [light: string, dark: string];
  /** Up to four apps pinned as tiles. */
  pinned: { name: string; logo: ReactNode }[];
  sections: { title: string; links: SpaceLink[] }[];
}

export interface WorkspaceSidebarProps
  extends Omit<ComponentProps<"div">, "defaultValue"> {
  spaces?: Space[];
  /** Id of the space on screen at the start. */
  defaultSpace?: string;
  onSpaceChange?: (id: string) => void;
  /** Called with the space and the link picked in it. */
  onNavigate?: (space: string, link: string) => void;
  /** Start as a rail of icons. */
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
  /** The page beside the sidebar. Leave it out to see a sample note. */
  children?: ReactNode;
}

/** Brand marks from SVGL. */
const LOGOS = {
  GitHub: (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 1024 1024">
      <path
        clipRule="evenodd"
        d="M512 0C229.12 0 0 229.12 0 512c0 226.56 146.56 417.92 350.08 485.76 25.6 4.48 35.2-10.88 35.2-24.32 0-12.16-.64-52.48-.64-95.36-128.64 23.68-161.92-31.36-172.16-60.16-5.76-14.72-30.72-60.16-52.48-72.32-17.92-9.6-43.52-33.28-.64-33.92 40.32-.64 69.12 37.12 78.72 52.48 46.08 77.44 119.68 55.68 149.12 42.24 4.48-33.28 17.92-55.68 32.64-68.48-113.92-12.8-232.96-56.96-232.96-252.8 0-55.68 19.84-101.76 52.48-137.6-5.12-12.8-23.04-65.28 5.12-135.68 0 0 42.88-13.44 140.8 52.48 40.96-11.52 84.48-17.28 128-17.28s87.04 5.76 128 17.28c97.92-66.56 140.8-52.48 140.8-52.48 28.16 70.4 10.24 122.88 5.12 135.68 32.64 35.84 52.48 81.28 52.48 137.6 0 196.48-119.68 240-233.6 252.8 18.56 16 34.56 46.72 34.56 94.72 0 68.48-.64 123.52-.64 140.8 0 13.44 9.6 29.44 35.2 24.32C877.44 929.92 1024 737.92 1024 512 1024 229.12 794.88 0 512 0"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  ),
  Figma: (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 54 80">
      <path
        d="M13.3333 80.0002C20.6933 80.0002 26.6667 74.0268 26.6667 66.6668V53.3335H13.3333C5.97333 53.3335 0 59.3068 0 66.6668C0 74.0268 5.97333 80.0002 13.3333 80.0002Z"
        fill="#0ACF83"
      />
      <path
        d="M0 39.9998C0 32.6398 5.97333 26.6665 13.3333 26.6665H26.6667V53.3332H13.3333C5.97333 53.3332 0 47.3598 0 39.9998Z"
        fill="#A259FF"
      />
      <path
        d="M0 13.3333C0 5.97333 5.97333 0 13.3333 0H26.6667V26.6667H13.3333C5.97333 26.6667 0 20.6933 0 13.3333Z"
        fill="#F24E1E"
      />
      <path
        d="M26.6667 0H40.0001C47.3601 0 53.3334 5.97333 53.3334 13.3333C53.3334 20.6933 47.3601 26.6667 40.0001 26.6667H26.6667V0Z"
        fill="#FF7262"
      />
      <path
        d="M53.3334 39.9998C53.3334 47.3598 47.3601 53.3332 40.0001 53.3332C32.6401 53.3332 26.6667 47.3598 26.6667 39.9998C26.6667 32.6398 32.6401 26.6665 40.0001 26.6665C47.3601 26.6665 53.3334 32.6398 53.3334 39.9998Z"
        fill="#1ABCFE"
      />
    </svg>
  ),
  Slack: (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 2447.6 2452.5">
      <g clipRule="evenodd" fillRule="evenodd">
        <path
          d="m897.4 0c-135.3.1-244.8 109.9-244.7 245.2-.1 135.3 109.5 245.1 244.8 245.2h244.8v-245.1c.1-135.3-109.5-245.1-244.9-245.3.1 0 .1 0 0 0m0 654h-652.6c-135.3.1-244.9 109.9-244.8 245.2-.2 135.3 109.4 245.1 244.7 245.3h652.7c135.3-.1 244.9-109.9 244.8-245.2.1-135.4-109.5-245.2-244.8-245.3z"
          fill="#36c5f0"
        />
        <path
          d="m2447.6 899.2c.1-135.3-109.5-245.1-244.8-245.2-135.3.1-244.9 109.9-244.8 245.2v245.3h244.8c135.3-.1 244.9-109.9 244.8-245.3zm-652.7 0v-654c.1-135.2-109.4-245-244.7-245.2-135.3.1-244.9 109.9-244.8 245.2v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.3z"
          fill="#2eb67d"
        />
        <path
          d="m1550.1 2452.5c135.3-.1 244.9-109.9 244.8-245.2.1-135.3-109.5-245.1-244.8-245.2h-244.8v245.2c-.1 135.2 109.5 245 244.8 245.2zm0-654.1h652.7c135.3-.1 244.9-109.9 244.8-245.2.2-135.3-109.4-245.1-244.7-245.3h-652.7c-135.3.1-244.9 109.9-244.8 245.2-.1 135.4 109.4 245.2 244.7 245.3z"
          fill="#ecb22e"
        />
        <path
          d="m0 1553.2c-.1 135.3 109.5 245.1 244.8 245.2 135.3-.1 244.9-109.9 244.8-245.2v-245.2h-244.8c-135.3.1-244.9 109.9-244.8 245.2zm652.7 0v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.2v-653.9c.2-135.3-109.4-245.1-244.7-245.3-135.4 0-244.9 109.8-244.8 245.1 0 0 0 .1 0 0"
          fill="#e01e5a"
        />
      </g>
    </svg>
  ),
  Notion: (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 256 268">
      <path
        d="M16.092 11.538 164.09.608c18.179-1.56 22.85-.508 34.28 7.801l47.243 33.282C253.406 47.414 256 48.975 256 55.207v182.527c0 11.439-4.155 18.205-18.696 19.24L65.44 267.378c-10.913.517-16.11-1.043-21.825-8.327L8.826 213.814C2.586 205.487 0 199.254 0 191.97V29.726c0-9.352 4.155-17.153 16.092-18.188Z"
        fill="#FFF"
      />
      <path d="M164.09.608 16.092 11.538C4.155 12.573 0 20.374 0 29.726v162.245c0 7.284 2.585 13.516 8.826 21.843l34.789 45.237c5.715 7.284 10.912 8.844 21.825 8.327l171.864-10.404c14.532-1.035 18.696-7.801 18.696-19.24V55.207c0-5.911-2.336-7.614-9.21-12.66l-1.185-.856L198.37 8.409C186.94.1 182.27-.952 164.09.608ZM69.327 52.22c-14.033.945-17.216 1.159-25.186-5.323L23.876 30.778c-2.06-2.086-1.026-4.69 4.163-5.207l142.274-10.395c11.947-1.043 18.17 3.12 22.842 6.758l24.401 17.68c1.043.525 3.638 3.637.517 3.637L71.146 52.095l-1.819.125Zm-16.36 183.954V81.222c0-6.767 2.077-9.887 8.3-10.413L230.02 60.93c5.724-.517 8.31 3.12 8.31 9.879v153.917c0 6.767-1.044 12.49-10.387 13.008l-161.487 9.361c-9.343.517-13.489-2.594-13.489-10.921ZM212.377 89.53c1.034 4.681 0 9.362-4.681 9.897l-7.783 1.542v114.404c-6.758 3.637-12.981 5.715-18.18 5.715-8.308 0-10.386-2.604-16.609-10.396l-50.898-80.079v77.476l16.1 3.646s0 9.362-12.989 9.362l-35.814 2.077c-1.043-2.086 0-7.284 3.63-8.318l9.351-2.595V109.823l-12.98-1.052c-1.044-4.68 1.55-11.439 8.826-11.965l38.426-2.585 52.958 81.113v-71.76l-13.498-1.552c-1.043-5.733 3.111-9.896 8.3-10.404l35.84-2.087Z" />
    </svg>
  ),
  Linear: (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 100 100">
      <path
        d="M1.225 61.523c-.222-.949.908-1.546 1.597-.857l36.512 36.512c.69.69.092 1.82-.857 1.597-18.425-4.323-32.93-18.827-37.252-37.252ZM.002 46.889a.99.99 0 0 0 .29.76L52.35 99.71c.201.2.478.307.76.29 2.37-.149 4.695-.46 6.963-.927.765-.157 1.03-1.096.478-1.648L2.576 39.448c-.552-.551-1.491-.286-1.648.479a50.067 50.067 0 0 0-.926 6.962ZM4.21 29.705a.988.988 0 0 0 .208 1.1l64.776 64.776c.289.29.726.375 1.1.208a49.908 49.908 0 0 0 5.185-2.684.981.981 0 0 0 .183-1.54L8.436 24.336a.981.981 0 0 0-1.541.183 49.896 49.896 0 0 0-2.684 5.185Zm8.448-11.631a.986.986 0 0 1-.045-1.354C21.78 6.46 35.111 0 49.952 0 77.592 0 100 22.407 100 50.048c0 14.84-6.46 28.172-16.72 37.338a.986.986 0 0 1-1.354-.045L12.659 18.074Z"
        fill="#5E6AD2"
      />
    </svg>
  ),
  Spotify: (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 256 256">
      <path
        d="M128 0C57.308 0 0 57.309 0 128c0 70.696 57.309 128 128 128 70.697 0 128-57.304 128-128C256 57.314 198.697.007 127.998.007l.001-.006Zm58.699 184.614c-2.293 3.76-7.215 4.952-10.975 2.644-30.053-18.357-67.885-22.515-112.44-12.335a7.981 7.981 0 0 1-9.552-6.007 7.968 7.968 0 0 1 6-9.553c48.76-11.14 90.583-6.344 124.323 14.276 3.76 2.308 4.952 7.215 2.644 10.975Zm15.667-34.853c-2.89 4.695-9.034 6.178-13.726 3.289-34.406-21.148-86.853-27.273-127.548-14.92-5.278 1.594-10.852-1.38-12.454-6.649-1.59-5.278 1.386-10.842 6.655-12.446 46.485-14.106 104.275-7.273 143.787 17.007 4.692 2.89 6.175 9.034 3.286 13.72v-.001Zm1.345-36.293C162.457 88.964 94.394 86.71 55.007 98.666c-6.325 1.918-13.014-1.653-14.93-7.978-1.917-6.328 1.65-13.012 7.98-14.935C93.27 62.027 168.434 64.68 215.929 92.876c5.702 3.376 7.566 10.724 4.188 16.405-3.362 5.69-10.73 7.565-16.4 4.187h-.006Z"
        fill="#1ED760"
      />
    </svg>
  ),
  YouTube: (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 256 180">
      <path
        d="M250.346 28.075A32.18 32.18 0 0 0 227.69 5.418C207.824 0 127.87 0 127.87 0S47.912.164 28.046 5.582A32.18 32.18 0 0 0 5.39 28.24c-6.009 35.298-8.34 89.084.165 122.97a32.18 32.18 0 0 0 22.656 22.657c19.866 5.418 99.822 5.418 99.822 5.418s79.955 0 99.82-5.418a32.18 32.18 0 0 0 22.657-22.657c6.338-35.348 8.291-89.1-.164-123.134Z"
        fill="red"
      />
      <path d="m102.421 128.06 66.328-38.418-66.328-38.418z" fill="#FFF" />
    </svg>
  ),
  Gmail: (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 192 192">
      <path
        d="M146 44h38v110c0 6.627-5.373 12-12 12h-20a6 6 0 0 1-6-6z"
        fill="url(#gmail-a)"
      />
      <path
        d="M46 44H8v110c0 6.627 5.373 12 12 12h20a6 6 0 0 0 6-6z"
        fill="#fc413d"
      />
      <path
        d="M39.226 30.456c-8.033-6.752-20.018-5.714-26.77 2.319-6.752 8.032-5.714 20.017 2.319 26.77l76.078 63.949a8 8 0 0 0 10.295 0l76.078-63.95c8.032-6.752 9.07-18.737 2.318-26.77-6.752-8.032-18.737-9.07-26.769-2.318L96 78.18z"
        fill="url(#gmail-b)"
      />
      <defs>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id="gmail-a"
          x1="165"
          x2="165"
          y1="44"
          y2="166"
        >
          <stop stopColor="#60d673" />
          <stop offset=".17" stopColor="#42c868" />
          <stop offset=".39" stopColor="#0ebc5f" />
          <stop offset=".62" stopColor="#00a9bb" />
          <stop offset=".86" stopColor="#3c90ff" />
          <stop offset="1" stopColor="#3186ff" />
        </linearGradient>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id="gmail-b"
          x1="8"
          x2="184"
          y1="46.13"
          y2="46.13"
        >
          <stop offset=".08" stopColor="#ff63a0" />
          <stop offset=".3" stopColor="#fc413d" />
          <stop offset=".5" stopColor="#fc413d" />
          <stop offset=".65" stopColor="#fc413d" />
          <stop offset=".72" stopColor="#fc5c30" />
          <stop offset=".86" stopColor="#feb10c" />
          <stop offset=".91" stopColor="#fec700" />
          <stop offset=".96" stopColor="#ffdb0f" />
        </linearGradient>
      </defs>
    </svg>
  ),
};

const pin = (...names: (keyof typeof LOGOS)[]) =>
  names.map((name) => ({ name, logo: LOGOS[name] }));

const DEFAULT_SPACES: Space[] = [
  {
    id: "work",
    name: "Work",
    icon: Briefcase,
    tint: ["#d4e4f5", "#152638"],
    pinned: pin("Slack", "Linear", "Notion", "GitHub"),
    sections: [
      {
        title: "Today",
        links: [
          { id: "standup", label: "Standup notes", icon: FileText },
          { id: "roadmap", label: "Q1 roadmap", icon: CalendarDays },
          { id: "hiring", label: "Hiring pipeline", icon: Users, count: 6 },
        ],
      },
      {
        title: "Folders",
        links: [
          { id: "contracts", label: "Contracts", icon: Folder },
          { id: "reports", label: "Board reports", icon: Folder },
        ],
      },
    ],
  },
  {
    id: "studio",
    name: "Studio",
    icon: Palette,
    tint: ["#f7dccb", "#38200f"],
    pinned: pin("Figma", "YouTube", "Notion", "Spotify"),
    sections: [
      {
        title: "Projects",
        links: [
          { id: "poster", label: "Festival poster", icon: ImageIcon },
          { id: "episode", label: "Episode 14 edit", icon: AudioLines },
          { id: "moodboard", label: "Lisbon moodboard", icon: Palette },
        ],
      },
      {
        title: "Clients",
        links: [
          { id: "halfmoon", label: "Halfmoon", icon: Folder, count: 2 },
          { id: "northwind", label: "Northwind", icon: Folder },
        ],
      },
    ],
  },
  {
    id: "personal",
    name: "Personal",
    icon: Heart,
    tint: ["#d2e9d5", "#13291a"],
    pinned: pin("Gmail", "Spotify", "YouTube", "GitHub"),
    sections: [
      {
        title: "Soon",
        links: [
          { id: "seoul", label: "Seoul in March", icon: Plane },
          { id: "dinner", label: "Friday dinner", icon: Users, count: 5 },
          { id: "taxes", label: "Tax receipts", icon: Receipt },
        ],
      },
      {
        title: "Kept",
        links: [
          { id: "recipes", label: "Recipes", icon: Folder },
          { id: "photos", label: "Film scans", icon: Folder },
        ],
      },
    ],
  },
];

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50";

/** The rail, one icon column, and the step between two icons in it. */
const RAIL = 56;
const STEP = 40;
const FOLD = { type: "spring", stiffness: 340, damping: 34 } as const;
const _mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A window whose divider follows the sidebar's edge. */
function FoldIcon({ fold }: { fold: MotionValue<number> }) {
  const x = useTransform(fold, [0, 1], [10.5, 7]);
  return (
    <svg
      aria-hidden="true"
      className="size-[18px]"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.75"
      viewBox="0 0 24 24"
    >
      <rect height="16" rx="4" width="19" x="2.5" y="4" />
      <motion.path d="M0 4v16" style={{ x }} />
    </svg>
  );
}

/** Names an icon beside the rail. Put it right after the button. */
function Hint({ children }: { children: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-full z-30 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-zinc-900 px-2.5 py-1.5 font-medium text-[12px] text-white opacity-0 shadow-lg peer-hover:opacity-100 peer-focus-visible:opacity-100 dark:bg-zinc-100 dark:text-zinc-900"
    >
      {children}
    </span>
  );
}

/** What fills the page until you pass your own. */
function SamplePage({ title, space }: { title: string; space: string }) {
  return (
    <div className="px-6 py-7 sm:px-9 sm:py-9">
      <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{space}</p>
      <p className="mt-1 text-balance font-semibold text-[22px] text-zinc-950 tracking-tight dark:text-zinc-50">
        {title}
      </p>
      <div className="mt-4 flex max-w-[52ch] flex-col gap-3 text-pretty text-[14px] text-zinc-600 leading-6 dark:text-zinc-400">
        <p>
          Every space keeps the page you left it on. Come back from another one
          and you are right here again.
        </p>
        <p>
          Swipe the sidebar, or scroll it sideways, to move between spaces. The
          color of the window travels with you.
        </p>
      </div>
    </div>
  );
}

function SpaceButton({
  space,
  index,
  count,
  fold,
  folded,
  place,
  selected,
  onSelect,
}: {
  space: Space;
  index: number;
  count: number;
  fold: MotionValue<number>;
  folded: boolean;
  place: MotionValue<number>;
  selected: boolean;
  onSelect: () => void;
}) {
  const near = useTransform(place, (p) => {
    const d = Math.min(Math.abs(p - index), 1);
    return 1 - d;
  });
  const strength = useTransform(near, [0, 1], [0.5, 1]);
  // A row at the foot of the sidebar, a column above the fold button.
  const x = useTransform(fold, (t) => index * STEP * (1 - t));
  const y = useTransform(fold, (t) => (index - count) * STEP * t);
  return (
    <motion.div
      className="absolute top-0 left-0"
      role="presentation"
      style={{ x, y }}
    >
      <button
        aria-controls={`space-${space.id}`}
        aria-label={space.name}
        aria-selected={selected}
        className={cn(
          "peer relative flex size-9 cursor-pointer touch-manipulation items-center justify-center rounded-xl text-zinc-900 dark:text-zinc-50",
          FOCUS
        )}
        onClick={onSelect}
        role="tab"
        tabIndex={selected ? 0 : -1}
        type="button"
      >
        <motion.span style={{ opacity: strength }}>
          <space.icon aria-hidden className="size-[18px]" strokeWidth={1.75} />
        </motion.span>
      </button>
      {folded ? <Hint>{space.name}</Hint> : null}
    </motion.div>
  );
}

/**
 * A sidebar with a few spaces side by side. Swipe or scroll sideways to
 * change space; the color of the whole window follows your finger. Folded,
 * the row of spaces stands up into a rail.
 */
export default function WorkspaceSidebar({
  spaces = DEFAULT_SPACES,
  defaultSpace,
  onSpaceChange,
  onNavigate,
  defaultFolded = false,
  onFoldedChange,
  children,
  className,
  ...props
}: WorkspaceSidebarProps) {
  const first = Math.max(
    spaces.findIndex((s) => s.id === defaultSpace),
    0
  );
  const [index, setIndex] = useState(first);
  // Every space remembers the page you left it on.
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      spaces.map((s) => [s.id, s.sections[0]?.links[0]?.id ?? ""])
    )
  );
  const scroller = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const { scrollXProgress } = useScroll({ container: scroller });
  const last = spaces.length - 1;
  // The scroll position, in spaces. The tint, the plate and the icons read it.
  const place = useTransform(scrollXProgress, (p) => p * Math.max(last, 1));
  const stops = spaces.map((_, i) => i);
  const light = useTransform(
    place,
    stops,
    spaces.map((s) => s.tint[0])
  );
  const dark = useTransform(
    place,
    stops,
    spaces.map((s) => s.tint[1])
  );
  const [folded, setFolded] = useState(defaultFolded);
  const reduced = useReducedMotion();
  // 0 is the full sidebar, 1 the rail.
  const fold = useMotionValue(defaultFolded ? 1 : 0);
  const width = useMotionTemplate`calc(var(--open) + (${RAIL}px - var(--open)) * ${fold})`;
  const pages = useTransform(fold, [0, 0.55], [1, 0]);
  const apps = useTransform(fold, [0.5, 1], [0, 1]);
  const count = spaces.length;
  const rowWidth = count * STEP - 4;
  const rowX = useMotionTemplate`calc((var(--open) - ${rowWidth}px) / 2 * (1 - ${fold}) + 10px * ${fold})`;
  const plateX = useTransform(() => place.get() * STEP * (1 - fold.get()));
  const plateY = useTransform(() => (place.get() - count) * STEP * fold.get());

  useEffect(() => {
    const controls = animate(
      fold,
      folded ? 1 : 0,
      reduced ? { duration: 0 } : FOLD
    );
    return () => controls.stop();
  }, [folded, reduced, fold]);

  const title =
    spaces[index].sections
      .flatMap((section) => section.links)
      .find((link) => link.id === picked[spaces[index].id])?.label ?? "";

  const goTo = (i: number, smooth = true) => {
    const el = scroller.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollTo({
      left: i * el.clientWidth,
      behavior: smooth && !calm ? "smooth" : "instant",
    });
  };
  const goToRef = useRef(goTo);
  goToRef.current = goTo;
  useEffect(() => {
    if (first > 0) {
      goToRef.current(first, false);
    }
  }, [first]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = {
      [folded ? "ArrowUp" : "ArrowLeft"]: Math.max(index - 1, 0),
      [folded ? "ArrowDown" : "ArrowRight"]: Math.min(index + 1, last),
      Home: 0,
      End: last,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      goTo(to);
      tabs.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
    }
  };

  return (
    <div
      {...props}
      className={cn(
        "@container relative flex h-[560px] w-full overflow-hidden",
        className
      )}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 dark:hidden"
        style={{ backgroundColor: light }}
      />
      <motion.div
        aria-hidden
        className="absolute inset-0 hidden dark:block"
        style={{ backgroundColor: dark }}
      />
      <motion.nav
        aria-label="Spaces"
        className="relative z-10 shrink-0 @xl:[--open:248px] [--open:100cqw]"
        style={{ width }}
      >
        <motion.div
          className="absolute inset-0 overflow-hidden"
          inert={folded}
          style={{ opacity: pages }}
        >
          <div
            className="flex h-[calc(100%-56px)] w-(--open) snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]"
            onScroll={(e) => {
              const el = e.currentTarget;
              const i = Math.round(el.scrollLeft / el.clientWidth);
              if (i !== index && spaces[i]) {
                setIndex(i);
                onSpaceChange?.(spaces[i].id);
              }
            }}
            ref={scroller}
          >
            {spaces.map((space, i) => (
              <div
                aria-label={space.name}
                className="flex w-full shrink-0 snap-center snap-always flex-col gap-4 overflow-y-auto px-3 pt-4 [scrollbar-width:none]"
                id={`space-${space.id}`}
                inert={i !== index}
                key={space.id}
                role="tabpanel"
              >
                <p className="px-2 font-semibold text-[15px] text-zinc-950 tracking-tight dark:text-zinc-50">
                  {space.name}
                </p>
                <ul className="grid grid-cols-4 gap-1.5">
                  {space.pinned.map((app) => (
                    <li key={app.name}>
                      <button
                        aria-label={app.name}
                        className={cn(
                          "flex h-12 w-full cursor-pointer items-center justify-center rounded-[14px] bg-white/55 text-zinc-900 transition-colors duration-150 hover:bg-white/90 dark:bg-white/[0.08] dark:text-zinc-50 dark:hover:bg-white/[0.16]",
                          FOCUS
                        )}
                        title={app.name}
                        type="button"
                      >
                        {app.logo}
                      </button>
                    </li>
                  ))}
                </ul>
                {space.sections.map((section) => (
                  <div key={section.title}>
                    <p className="mb-1 px-2 text-[12px] text-zinc-900/65 dark:text-white/60">
                      {section.title}
                    </p>
                    <ul className="flex flex-col gap-0.5">
                      {section.links.map((link) => {
                        const active = picked[space.id] === link.id;
                        return (
                          <li key={link.id}>
                            <button
                              aria-current={active ? "page" : undefined}
                              className={cn(
                                "flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 text-left text-[14px] transition-colors duration-150",
                                FOCUS,
                                active
                                  ? "bg-white font-medium text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-white/[0.16] dark:text-white"
                                  : "text-zinc-900/80 hover:bg-white/40 hover:text-zinc-950 dark:text-white/75 dark:hover:bg-white/[0.08] dark:hover:text-white"
                              )}
                              onClick={() => {
                                setPicked((p) => ({
                                  ...p,
                                  [space.id]: link.id,
                                }));
                                onNavigate?.(space.id, link.id);
                              }}
                              type="button"
                            >
                              <link.icon
                                aria-hidden
                                className="size-[18px] shrink-0"
                                strokeWidth={1.75}
                              />
                              <span className="min-w-0 flex-1 truncate">
                                {link.label}
                              </span>
                              {link.count ? (
                                <span className="pr-1 font-normal text-[12px] tabular-nums opacity-80">
                                  {link.count}
                                </span>
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
        {/* The pinned apps of this space, once the sidebar is a rail. */}
        <motion.ul
          className="absolute top-3 left-2.5 flex flex-col gap-1"
          inert={!folded}
          style={{ opacity: apps }}
        >
          {spaces[index].pinned.map((app) => (
            <li className="relative" key={app.name}>
              <button
                aria-label={app.name}
                className={cn(
                  "peer flex size-9 cursor-pointer items-center justify-center rounded-xl text-zinc-900 transition-colors duration-150 hover:bg-white/60 dark:text-zinc-50 dark:hover:bg-white/[0.14]",
                  FOCUS
                )}
                type="button"
              >
                {app.logo}
              </button>
              <Hint>{app.name}</Hint>
            </li>
          ))}
        </motion.ul>
        <motion.div
          aria-label="Spaces"
          aria-orientation={folded ? "vertical" : "horizontal"}
          className="absolute bottom-2.5 left-0 h-9"
          onKeyDown={onKeyDown}
          ref={tabs}
          role="tablist"
          style={{ x: rowX, width: rowWidth }}
        >
          <motion.span
            aria-hidden
            className="absolute top-0 left-0 size-9 rounded-xl bg-white/60 dark:bg-white/[0.14]"
            style={{ x: plateX, y: plateY }}
          />
          {spaces.map((space, i) => (
            <SpaceButton
              count={count}
              fold={fold}
              folded={folded}
              index={i}
              key={space.id}
              onSelect={() => goTo(i)}
              place={place}
              selected={i === index}
              space={space}
            />
          ))}
        </motion.div>
        <div className="absolute bottom-2.5 left-2.5">
          <button
            aria-expanded={!folded}
            aria-label={folded ? "Unfold sidebar" : "Fold sidebar"}
            className={cn(
              "peer flex size-9 cursor-pointer touch-manipulation items-center justify-center rounded-xl text-zinc-900/70 transition-colors duration-150 hover:bg-white/50 hover:text-zinc-950 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white",
              FOCUS
            )}
            onClick={() => {
              setFolded(!folded);
              onFoldedChange?.(!folded);
            }}
            type="button"
          >
            <FoldIcon fold={fold} />
          </button>
          <Hint>{folded ? "Unfold sidebar" : "Fold sidebar"}</Hint>
        </div>
      </motion.nav>
      <div className="relative my-2 mr-2 min-w-0 flex-1 overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.04),0_1px_3px_rgba(0,0,0,0.06)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        {children ?? <SamplePage space={spaces[index].name} title={title} />}
      </div>
    </div>
  );
}
