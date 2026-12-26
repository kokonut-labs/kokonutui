"use client";

/**
 * @author: @kokonutui
 * @description: Skeleton Loader
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCw } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Traced: no skeleton markup to write. Wrap the real content, and the bones
 * are measured from it: one per line of text, one per image and button. When
 * the data lands, each bone slides to the new line it stands for, then wipes
 * away to show it.
 */

interface Bone {
  id: string;
  kind: "text" | "block";
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

export interface SkeletonLoaderProps extends ComponentProps<"div"> {
  loading?: boolean;
  /**
   * Your content, rendered with sample data while loading and with the real
   * data after. Leave it out to see the demo.
   */
  children?: ReactNode;
}

type Phase = "loading" | "fitting" | "leaving" | "done";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
const FIT_MS = 420;
const LEAVE_MS = 700;
/** Share of a text line's height a bone fills while it waits. */
const THIN = 0.58;
const BLOCKS = "img,button,svg,[data-bone]";

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function measure(root: HTMLElement): Bone[] {
  const base = root.getBoundingClientRect();
  const bones: Bone[] = [];
  const blocks = Array.from(root.querySelectorAll<HTMLElement>(BLOCKS)).filter(
    (el) => !el.parentElement?.closest(BLOCKS)
  );
  blocks.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    bones.push({
      id: `block-${i}`,
      kind: "block",
      x: r.left - base.left,
      y: r.top - base.top,
      w: r.width,
      h: r.height,
      r: Math.min(
        Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
        r.height / 2
      ),
    });
  });
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const lines: { x: number; y: number; w: number; h: number }[] = [];
  let node = walker.nextNode();
  while (node) {
    if (node.textContent?.trim() && !node.parentElement?.closest(BLOCKS)) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of Array.from(range.getClientRects())) {
        const x = r.left - base.left;
        const y = r.top - base.top;
        const last = lines.at(-1);
        // Pieces of one line ("Text" + " · " + "date") become one bone.
        if (last && Math.abs(last.y - y) < 3 && x - (last.x + last.w) < 8) {
          last.w = x + r.width - last.x;
        } else if (r.width > 1) {
          lines.push({ x, y, w: r.width, h: r.height });
        }
      }
    }
    node = walker.nextNode();
  }
  lines.forEach((line, i) => {
    bones.push({ id: `text-${i}`, kind: "text", r: 5, ...line });
  });
  return bones;
}

export default function SkeletonLoader({
  loading = false,
  children,
  ...props
}: SkeletonLoaderProps) {
  if (children === undefined) {
    return <StoryDemo {...props} />;
  }
  return (
    <Traced loading={loading} {...props}>
      {children}
    </Traced>
  );
}

function Traced({
  loading,
  children,
  className,
  ...props
}: ComponentProps<"div"> & { loading: boolean }) {
  const content = useRef<HTMLDivElement>(null);
  const [bones, setBones] = useState<Bone[]>([]);
  const [width, setWidth] = useState(0);
  const [phase, setPhase] = useState<Phase>(loading ? "loading" : "done");

  const trace = useCallback(() => {
    if (content.current) {
      setBones(measure(content.current));
      setWidth(content.current.offsetWidth);
    }
  }, []);

  useIsoLayoutEffect(() => {
    trace();
    if (loading) {
      setPhase("loading");
      return;
    }
    setPhase((was) => (was === "done" ? was : "fitting"));
    const leave = window.setTimeout(
      () => setPhase((was) => (was === "fitting" ? "leaving" : was)),
      FIT_MS
    );
    const done = window.setTimeout(() => setPhase("done"), FIT_MS + LEAVE_MS);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(done);
    };
  }, [loading, trace]);

  useEffect(() => {
    const el = content.current;
    if (!el || phase === "done") {
      return;
    }
    const observer = new ResizeObserver(trace);
    observer.observe(el);
    return () => observer.disconnect();
  }, [phase, trace]);

  const covered = phase === "loading" || phase === "fitting";
  const height = Math.max(...bones.map((b) => b.y + b.h), 1);

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        aria-busy={phase !== "done"}
        className={cn("relative isolate", className)}
      >
        <div
          className={covered ? "opacity-0" : undefined}
          inert={covered}
          ref={content}
        >
          {children}
        </div>
        {phase !== "done" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            {bones.map((bone) => {
              const thin = phase === "loading" && bone.kind === "text";
              const h = thin ? bone.h * THIN : bone.h;
              return (
                <motion.div
                  animate={{
                    x: bone.x,
                    y: bone.y + (bone.h - h) / 2,
                    width: bone.w,
                    height: h,
                    clipPath:
                      phase === "leaving" && bone.kind === "text"
                        ? "inset(0% 0% 0% 100%)"
                        : "inset(0% 0% 0% 0%)",
                    opacity:
                      phase === "leaving" && bone.kind === "block" ? 0 : 1,
                  }}
                  className="absolute top-0 left-0 overflow-hidden bg-zinc-200 dark:bg-zinc-700/80"
                  initial={false}
                  key={bone.id}
                  style={{ borderRadius: bone.r }}
                  transition={{
                    default: { duration: FIT_MS / 1000, ease: EASE_IN_OUT },
                    clipPath: {
                      duration: 0.42,
                      delay: (bone.y / height) * 0.24,
                      ease: EASE_IN_OUT,
                    },
                    opacity: {
                      duration: 0.35,
                      delay: (bone.y / height) * 0.24,
                      ease: EASE_OUT,
                    },
                  }}
                >
                  {/* Each bone is a window onto one light passing the card. */}
                  {phase === "loading" && (
                    <motion.div
                      animate={{ x: [-width - bone.x, width * 1.4 - bone.x] }}
                      className="absolute inset-y-0 left-0 bg-linear-to-r from-transparent via-white/75 to-transparent motion-reduce:hidden dark:via-white/12"
                      initial={false}
                      key={`${width}`}
                      style={{ width: width * 0.7 }}
                      transition={{
                        duration: 1.7,
                        ease: "linear",
                        repeat: Number.POSITIVE_INFINITY,
                        repeatDelay: 0.25,
                      }}
                    />
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

/* ---------- Demo ---------- */

interface Story {
  photo: string;
  title: string;
  text: string;
  author: string;
  face: string;
  tint: string;
  meta: string;
}

const face = (name: string) =>
  `https://api.dicebear.com/9.x/notionists/png?seed=${name}&size=96`;

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=900&h=675&fit=crop&fm=jpg&q=80`;

/** What the card looks like before anything is known. */
const SAMPLE: Story = {
  photo: "",
  title: "A title that usually takes about two lines of the card",
  text: "The first sentences of the story, long enough to fill the space they normally fill on this card, and then stop.",
  author: "Author name",
  face: "",
  tint: "",
  meta: "1 Jan · 5 min",
};

const STORIES: Story[] = [
  {
    photo: photo("1501785888041-af3ef285b470"),
    title: "Rowing across Lago di Braies before the crowds",
    text: "The boathouse opens at eight. If you are first in line, you get the whole lake and about forty quiet minutes.",
    author: "Ines Okafor",
    face: face("Ines"),
    tint: "bg-teal-200",
    meta: "12 Aug · 6 min",
  },
  {
    photo: photo("1490806843957-31f4c9a91c65"),
    title: "Eleven days, one mountain: chasing a clear view of Fuji",
    text: "Mornings are your best bet. By ten the clouds climb up from the valley, and by noon there is nothing to see.",
    author: "Theo Laurent",
    face: face("Theo"),
    tint: "bg-sky-200",
    meta: "3 Apr · 9 min",
  },
  {
    photo: photo("1478436127897-769e1b3f0f36"),
    title: "Ten thousand gates, and the path most people miss",
    text: "Halfway up, the trail splits. Everyone goes right. Go left, and the only sound is your own feet on the stone.",
    author: "Yuna Park",
    face: face("Yuna"),
    tint: "bg-orange-200",
    meta: "28 Nov · 4 min",
  },
];

const LOAD_MS = 2000;

function StoryDemo({ className, ...props }: ComponentProps<"div">) {
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!loading) {
      return;
    }
    let live = true;
    const wait = new Promise((r) => window.setTimeout(r, LOAD_MS));
    const image = new Promise((r) => {
      const img = new Image();
      img.onload = r;
      img.onerror = r;
      img.src = STORIES[index].photo;
    });
    Promise.all([wait, image]).then(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [loading, index]);

  const story = loading ? SAMPLE : STORIES[index];

  return (
    <div
      {...props}
      className={cn("flex w-full flex-col items-center gap-5", className)}
    >
      <article className="w-full max-w-[352px] rounded-[26px] bg-white p-2.5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]">
        <Traced loading={loading}>
          <StoryCard story={story} />
        </Traced>
      </article>
      <button
        className="flex h-9 items-center gap-2 rounded-full px-3.5 font-medium text-[13px] text-zinc-600 outline-hidden transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:pointer-events-none disabled:text-zinc-400 dark:text-zinc-400 dark:disabled:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        disabled={loading}
        onClick={() => {
          setIndex((i) => (i + 1) % STORIES.length);
          setLoading(true);
        }}
        type="button"
      >
        <RotateCw
          aria-hidden="true"
          className={cn("size-3.5", loading && "animate-spin")}
        />
        {loading ? "Loading" : "Next story"}
      </button>
    </div>
  );
}

function StoryCard({ story }: { story: Story }) {
  return (
    <div className="text-zinc-900 dark:text-zinc-50">
      {story.photo ? (
        // biome-ignore lint/performance/noImgElement: works with any image host.
        <img
          alt=""
          className="aspect-[16/10] w-full rounded-2xl object-cover"
          height={675}
          src={story.photo}
          width={900}
        />
      ) : (
        <div className="aspect-[16/10] w-full rounded-2xl" data-bone />
      )}
      <div className="px-2.5 pt-4 pb-2">
        <h3 className="line-clamp-2 min-h-[50px] font-semibold text-[19px] leading-[25px] tracking-[-0.015em]">
          {story.title}
        </h3>
        <p className="mt-2 line-clamp-3 min-h-[63px] text-[14px] text-zinc-600 leading-[21px] dark:text-zinc-400">
          {story.text}
        </p>
        <div className="mt-4 flex items-center gap-2.5">
          {story.face ? (
            // biome-ignore lint/performance/noImgElement: works with any image host.
            <img
              alt=""
              className={cn("size-9 rounded-full object-cover", story.tint)}
              height={96}
              src={story.face}
              width={96}
            />
          ) : (
            <span className="size-9 rounded-full" data-bone />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-medium text-[13.5px] leading-[18px]">
              {story.author}
            </p>
            <p className="text-[12.5px] text-zinc-500 leading-[17px] dark:text-zinc-400">
              {story.meta}
            </p>
          </div>
          <button
            className="h-8 rounded-full bg-zinc-900 px-3.5 font-medium text-[13px] text-white outline-hidden transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
            type="button"
          >
            Read
          </button>
        </div>
      </div>
    </div>
  );
}
