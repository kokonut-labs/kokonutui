"use client";

/**
 * @author: @dorianbaffier
 * @description: 3D Marquee
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { type ComponentProps, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface Marquee3DItem {
  src: string;
  title: string;
}

export interface Marquee3DProps
  extends Omit<ComponentProps<"div">, "children"> {
  items?: Marquee3DItem[];
  /** Degrees per second. Negative turns the other way. */
  speed?: number;
  /** Accessible name of the strip. */
  label?: string;
}

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=472&h=660&fit=crop&auto=format&q=75`;

const ITEMS: Marquee3DItem[] = [
  { src: photo("1490806843957-31f4c9a91c65"), title: "Fujiyoshida" },
  { src: photo("1501785888041-af3ef285b470"), title: "Lago di Braies" },
  { src: photo("1478436127897-769e1b3f0f36"), title: "Fushimi Inari" },
  { src: photo("1533105079780-92b9be482077"), title: "Oia" },
  { src: photo("1531366936337-7c912a4589a7"), title: "Tromsø" },
  { src: photo("1493976040374-85c8e12f0c0e"), title: "Higashiyama" },
  { src: photo("1507525428034-b723cf961d3e"), title: "Bávaro" },
  { src: photo("1524413840807-0c3cb6fa808d"), title: "Nakameguro" },
  { src: photo("1516483638261-f4dbaf036963"), title: "Manarola" },
];

const CARD = 236;
const TALL = 330;
const SPACE = 14;
const VIEW = 1000;
// Enough photos that the drum is wide and never shows where it repeats.
const FEWEST = 18;
const MAX_THROW = 160;

/**
 * You stand inside a turning drum of photos, so the strip curves round you.
 * Flick it and it keeps the spin, then settles back to a slow drift.
 */
export default function Marquee3D({
  items = ITEMS,
  speed = 5,
  label = "Photos",
  className,
  ...props
}: Marquee3DProps) {
  const root = useRef<HTMLDivElement>(null);
  const drum = useRef<HTMLDivElement>(null);
  const motion = useRef({
    angle: 0,
    v: speed,
    drag: false,
    hover: false,
    keys: false,
    px: 0,
    t: 0,
  });

  const copies = Math.max(1, Math.ceil(FEWEST / Math.max(1, items.length)));
  const cards = Array.from({ length: copies }, (_, copy) =>
    items.map((item) => ({ ...item, copy, key: `${copy}-${item.src}` }))
  ).flat();
  const step = 360 / cards.length;
  const radius = (cards.length * (CARD + SPACE)) / (2 * Math.PI);
  const back = radius * 0.26;
  // One pixel of drag moves the middle photo one pixel.
  const perPixel = (180 / Math.PI / radius) * ((VIEW + radius - back) / VIEW);

  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const m = motion.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!m.drag) {
        const cruise = m.hover ? speed * 0.3 : speed;
        const goal = still || m.keys ? 0 : cruise;
        m.v += (goal - m.v) * (1 - Math.exp(-dt * 1.7));
        m.angle += m.v * dt;
      }
      if (drum.current) {
        drum.current.style.transform = `translateZ(${back}px) rotateY(${m.angle}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (entry.isIntersecting) {
        raf = requestAnimationFrame(tick);
      }
    });
    visible.observe(node);
    return () => {
      cancelAnimationFrame(raf);
      visible.disconnect();
    };
  }, [speed, back]);

  return (
    <div {...props} className={cn("@container w-full select-none", className)}>
      {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveElementInteractions: one strip you drag, or move with the arrow keys */}
      <div
        aria-label={label}
        className="relative @3xl:h-[430px] h-[360px] w-full cursor-grab touch-pan-y outline-none after:pointer-events-none after:absolute after:inset-0 after:hidden after:rounded-[28px] after:ring-2 after:ring-neutral-900 after:ring-inset focus-visible:after:block active:cursor-grabbing dark:after:ring-white"
        onBlur={() => {
          motion.current.keys = false;
        }}
        onFocus={(event) => {
          motion.current.keys = event.currentTarget.matches(":focus-visible");
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
            return;
          }
          event.preventDefault();
          // Just enough push to coast one photo along.
          const push = step * 1.7;
          Object.assign(motion.current, {
            keys: true,
            v: event.key === "ArrowRight" ? push : -push,
          });
        }}
        onPointerCancel={() => {
          motion.current.drag = false;
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          Object.assign(motion.current, {
            drag: true,
            v: 0,
            px: event.clientX,
            t: event.timeStamp,
          });
        }}
        onPointerEnter={(event) => {
          motion.current.hover = event.pointerType === "mouse";
        }}
        onPointerLeave={() => {
          motion.current.hover = false;
        }}
        onPointerMove={(event) => {
          const m = motion.current;
          if (!m.drag) {
            return;
          }
          const turn = (m.px - event.clientX) * perPixel;
          const dt = Math.max(1, event.timeStamp - m.t) / 1000;
          m.angle += turn;
          m.v = m.v * 0.6 + (turn / dt) * 0.4;
          m.px = event.clientX;
          m.t = event.timeStamp;
        }}
        onPointerUp={(event) => {
          const m = motion.current;
          m.drag = false;
          const held = event.timeStamp - m.t > 80;
          m.v = held ? 0 : Math.max(-MAX_THROW, Math.min(MAX_THROW, m.v));
        }}
        ref={root}
        role="group"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys turn the drum
        tabIndex={0}
      >
        <div
          className="absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent)]"
          style={{ perspective: VIEW }}
        >
          <div
            className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]"
            ref={drum}
            style={{ transform: `translateZ(${back}px)` }}
          >
            {cards.map((item, i) => (
              <figure
                aria-hidden={item.copy > 0 || undefined}
                className="absolute m-0 overflow-hidden rounded-[22px] bg-neutral-200 [backface-visibility:hidden] dark:bg-neutral-800"
                key={item.key}
                style={{
                  width: CARD,
                  height: TALL,
                  left: -CARD / 2,
                  top: -TALL / 2,
                  transform: `rotateY(${-i * step}deg) translateZ(${-radius}px)`,
                }}
              >
                {/* biome-ignore lint/performance/noImgElement: a plain img keeps the component free of next/image config */}
                <img
                  alt=""
                  className="size-full object-cover"
                  draggable={false}
                  height={TALL * 2}
                  src={item.src}
                  width={CARD * 2}
                />
                <span className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/60 to-transparent" />
                <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)]" />
                <figcaption className="absolute inset-x-4 bottom-3.5 truncate font-medium text-[15px] text-white leading-5">
                  {item.title}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
