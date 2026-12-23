"use client";

/**
 * @author: @dorianbaffier
 * @description: Liquid Glass
 * @version: 1.0.0
 * @date: 2026-12-23
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Bookmark, House, type LucideIcon, Search, User } from "lucide-react";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
  type ValueAnimationTransition,
} from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  Fragment,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const round2 = (value: number) => Math.round(value * 100) / 100;

/* -------------------------------------------------------------------------
 * The glass
 *
 * Real glass bends what is behind it, mostly near its edge where the surface
 * curves. A displacement map holds how far each pixel bends, worked out from
 * the shape of the edge, and an SVG filter applies it to the backdrop.
 * Only Chromium runs an SVG filter as a backdrop. Safari and Firefox get
 * frosted glass with the same rim, tint and shadow.
 * ---------------------------------------------------------------------- */

const CHROMIUM_RE = /Chrom(?:e|ium)\//;
const UNSAFE_ID_RE = /[^\w-]/g;
// Window glass bends light by about this much.
const REFRACTIVE_INDEX = 1.5;

const subscribeNever = () => () => undefined;
const canRefract = () => CHROMIUM_RE.test(navigator.userAgent);
const cannotRefract = () => false;

/** How far light shifts at `t`, from the rim (0) to the flat middle (1). */
function bend(t: number) {
  const inverse = 1 - t;
  const height = (1 - inverse ** 4) ** 0.25;
  const slope = inverse ** 3 / Math.max(height, 0.05) ** 3;
  const incoming = Math.atan(slope);
  const refracted = Math.asin(Math.sin(incoming) / REFRACTIVE_INDEX);
  return Math.tan(incoming - refracted) * (0.35 + height * 0.65);
}

/**
 * Red holds the sideways shift and green the vertical one, with 128 as still.
 * Blue holds how much a pixel moves at all.
 */
function drawBendMap(
  width: number,
  height: number,
  radius: number,
  bezel: number
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  const steps = 64;
  const profile = Array.from({ length: steps + 1 }, (_, i) => bend(i / steps));
  const strongest = Math.max(...profile);
  const image = context.createImageData(width, height);
  const halfW = width / 2;
  const halfH = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfW;
      const py = y + 0.5 - halfH;
      const qx = Math.abs(px) - (halfW - radius);
      const qy = Math.abs(py) - (halfH - radius);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = radius - corner - Math.min(Math.max(qx, qy), 0);
      let nx = 0;
      let ny = 0;
      if (inside < bezel) {
        const t = clamp(inside / bezel, 0, 1);
        const amount = profile[Math.round(t * steps)] / strongest;
        const inCorner = qx > 0 && qy > 0;
        // The way out of the shape. Glass pulls from the other way: inwards.
        const outX = inCorner ? qx / corner : Number(qx >= qy);
        const outY = inCorner ? qy / corner : Number(qy > qx);
        nx = -Math.sign(px) * outX * amount;
        ny = -Math.sign(py) * outY * amount;
      }
      const at = (y * width + x) * 4;
      image.data[at] = Math.round(127.5 + nx * 127.5);
      image.data[at + 1] = Math.round(127.5 + ny * 127.5);
      image.data[at + 2] = Math.round(Math.hypot(nx, ny) * 255);
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

interface BendMap {
  href: string;
  width: number;
  height: number;
}

/** Measures an element and draws its bend map, where the browser can use it. */
function useRefraction(
  ref: RefObject<HTMLElement | null>,
  { radius, bezel }: { radius: number; bezel: number }
) {
  const id = `glass-${useId().replace(UNSAFE_ID_RE, "")}`;
  const supported = useSyncExternalStore(
    subscribeNever,
    canRefract,
    cannotRefract
  );
  const [map, setMap] = useState<BendMap | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!(supported && element)) {
      return;
    }
    const measure = () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (width === 0 || height === 0) {
        return;
      }
      const r = Math.min(radius, width / 2, height / 2);
      const href = drawBendMap(width, height, r, clamp(bezel, 1, r || 1));
      setMap(href ? { href, width, height } : null);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, supported, radius, bezel]);

  return { id, map };
}

/** One colour channel, bent on its own, so the edge can split the light. */
const CHANNELS = [
  { name: "red", matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "green", matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "blue", matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
];

function BendFilter({
  id,
  map,
  depth,
  dispersion = 0,
}: {
  id: string;
  map: BendMap | null;
  depth: number;
  /** How much further blue bends than red, as a share of `depth`. */
  dispersion?: number;
}) {
  if (!map) {
    return null;
  }
  const displace = {
    in: "SourceGraphic",
    in2: "map",
    xChannelSelector: "R",
    yChannelSelector: "G",
  } as const;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute"
      height={0}
      width={0}
    >
      <filter
        colorInterpolationFilters="sRGB"
        filterUnits="userSpaceOnUse"
        height={map.height}
        id={id}
        width={map.width}
        x={0}
        y={0}
      >
        <feImage
          height={map.height}
          href={map.href}
          preserveAspectRatio="none"
          result="map"
          width={map.width}
          x={0}
          y={0}
        />
        {dispersion > 0 ? (
          <>
            {CHANNELS.map(({ name, matrix }, i) => (
              <Fragment key={name}>
                <feDisplacementMap
                  {...displace}
                  result={`${name}-bent`}
                  scale={depth * 2 * (1 + dispersion * i)}
                />
                <feColorMatrix
                  in={`${name}-bent`}
                  result={name}
                  type="matrix"
                  values={matrix}
                />
              </Fragment>
            ))}
            <feBlend in="red" in2="green" mode="screen" result="warm" />
            <feBlend in="warm" in2="blue" mode="screen" result="bent" />
            {/* Bent pixels come out jagged. Smooth them, and only them. */}
            <feGaussianBlur in="bent" result="smooth" stdDeviation={0.6} />
            <feColorMatrix
              in="map"
              result="edge"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 6 0 0"
            />
            <feComposite in="smooth" in2="edge" operator="in" result="rim" />
            <feMerge>
              <feMergeNode in="bent" />
              <feMergeNode in="rim" />
            </feMerge>
          </>
        ) : (
          <feDisplacementMap {...displace} scale={depth * 2} />
        )}
      </filter>
    </svg>
  );
}

/** Keeps only the outer 1px of a layer, so its light reads as a cut edge. */
const RIM: CSSProperties = {
  padding: 1,
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
};

const rimLight = (angle: number) =>
  `linear-gradient(${round2(angle)}deg, rgb(255 255 255 / var(--rim)) 0%, rgb(255 255 255 / calc(var(--rim) * 0.2)) 32%, rgb(255 255 255 / calc(var(--rim) * 0.12)) 64%, rgb(255 255 255 / calc(var(--rim) * 0.75)) 100%)`;

export interface LiquidGlassProps extends ComponentProps<"div"> {
  /** Corner radius in px. Anything past half the height makes a capsule. */
  radius?: number;
  /** Width in px of the curved edge that bends what is behind it. */
  bezel?: number;
  /** How far, in px, the edge bends what is behind it. */
  depth?: number;
  /** Blur in px behind the flat middle. Raise it over busy content. */
  blur?: number;
}

/** A pane of glass. Put it over a photo, a map or a page that scrolls. */
export function LiquidGlass({
  radius = 28,
  bezel = 22,
  depth = 32,
  blur = 3,
  className,
  style,
  children,
  ...props
}: LiquidGlassProps) {
  const glassRef = useRef<HTMLSpanElement>(null);
  const { id, map } = useRefraction(glassRef, { radius, bezel });
  // Without the bend, more blur keeps labels readable over a busy page.
  const backdropFilter = map
    ? `blur(${blur}px) url(#${id}) saturate(1.5)`
    : `blur(${blur + 9}px) saturate(1.7)`;

  return (
    <div
      {...props}
      className={cn(
        "relative isolate text-neutral-950 [--rim:0.95] dark:text-white dark:[--rim:0.5]",
        className
      )}
      style={{ borderRadius: radius, ...style }}
    >
      <BendFilter depth={depth} id={id} map={map} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-white/65 shadow-[0_0_0_0.5px_rgb(0_0_0/0.1),0_2px_6px_rgb(0_0_0/0.06),0_12px_32px_-6px_rgb(0_0_0/0.22)] contrast-more:bg-white dark:bg-neutral-950/55 dark:contrast-more:bg-neutral-950 [@media(prefers-reduced-transparency:reduce)]:bg-white dark:[@media(prefers-reduced-transparency:reduce)]:bg-neutral-950"
        ref={glassRef}
        style={{ backdropFilter, WebkitBackdropFilter: backdropFilter }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        style={{ ...RIM, background: rimLight(150) }}
      />
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------
 * The tab bar
 *
 * A lens rests on the current tab as a flat pill. Press, and it lifts off the
 * bar and turns to clear glass that follows the finger, magnifying the icons
 * it passes. Let go, and it lands on the nearest tab.
 * ---------------------------------------------------------------------- */

const PAD = 4;
const TAB_HEIGHT = 56;
const BAR_HEIGHT = TAB_HEIGHT + PAD * 2;
// The lifted lens is this much larger than a tab, on every side.
const LIFT = 9;
const MAGNIFY = 0.16;
const LENS_BEZEL = 16;
const LENS_DEPTH = 16;
// A quick lens stretches along its path, up to this share of its width.
const MAX_STRETCH = 0.24;
const STRETCH_PER_SPEED = 1 / 6500;
// How far a release carries on, in seconds at the speed it left the finger.
const THROW = 0.09;
const VELOCITY_WINDOW = 90;
const TAP_SLOP = 6;
// Past the ends the lens gives this many px at most, and takes the bar along.
const OVERSHOOT = 16;
// A mouse or touch release already picked the tab; its click comes just after.
const CLICK_AFTER_RELEASE = 120;

const LIFT_SPRING = {
  type: "spring",
  visualDuration: 0.24,
  bounce: 0.3,
} as const;
const LAND_SPRING = {
  type: "spring",
  visualDuration: 0.34,
  bounce: 0.18,
} as const;
const CATCH_UP_SPRING = {
  type: "spring",
  visualDuration: 0.2,
  bounce: 0,
} as const;

export interface LiquidGlassTab {
  id: string;
  label: string;
  icon: LucideIcon;
}

export interface LiquidGlassTabBarProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  items?: LiquidGlassTab[];
  /** The current tab id, for a controlled bar. Pair it with `onValueChange`. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Text color classes for the current tab, and for icons under the lens. */
  activeColor?: string;
  /** Accessible name for the bar. */
  label?: string;
}

const DEFAULT_ITEMS: LiquidGlassTab[] = [
  { id: "home", label: "Home", icon: House },
  { id: "search", label: "Search", icon: Search },
  { id: "saved", label: "Saved", icon: Bookmark },
  { id: "profile", label: "Profile", icon: User },
];

interface Press {
  pointerId: number;
  startX: number;
  /** Left edge of the first tab when the press began. */
  left: number;
  tabWidth: number;
  /** Where the finger is, in tabs. */
  at: number;
  moved: boolean;
  samples: { at: number; time: number }[];
}

/** Progressive resistance: the further past the end, the less it gives. */
const resist = (over: number, room: number) =>
  Math.sign(over) * room * (1 - 1 / (Math.abs(over) / room + 1));

function releaseSpeed(samples: Press["samples"], now: number) {
  const recent = samples.filter((s) => now - s.time <= VELOCITY_WINDOW);
  const first = recent[0];
  const last = recent.at(-1);
  if (!(first && last) || last.time === first.time) {
    return 0;
  }
  return ((last.at - first.at) / (last.time - first.time)) * 1000;
}

function capsule(x: number, y: number, w: number, h: number) {
  const r = round2(Math.min(w, h) / 2);
  const left = round2(x + r);
  const right = round2(x + w - r);
  const top = round2(y);
  const bottom = round2(y + h);
  return `M${left} ${top}H${right}A${r} ${r} 0 0 1 ${right} ${bottom}H${left}A${r} ${r} 0 0 1 ${left} ${top}Z`;
}

function Face({
  item: { icon: Icon, label },
  current,
}: {
  item: LiquidGlassTab;
  current?: boolean;
}) {
  return (
    <span className="flex flex-1 flex-col items-center justify-center gap-1">
      <Icon
        className={cn("size-[22px]", current && "fill-current/15")}
        strokeWidth={2}
      />
      <span className="max-w-full truncate px-1 font-medium text-[11px] leading-none">
        {label}
      </span>
    </span>
  );
}

export default function LiquidGlassTabBar({
  items = DEFAULT_ITEMS,
  value,
  defaultValue,
  onValueChange,
  activeColor = "text-orange-800 dark:text-orange-400",
  label = "Main",
  className,
  ...props
}: LiquidGlassTabBarProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.id);
  const current = value ?? internal;
  const count = Math.max(items.length, 1);
  const last = count - 1;
  const index = Math.max(
    items.findIndex((item) => item.id === current),
    0
  );

  const rowRef = useRef<HTMLDivElement>(null);
  const press = useRef<Press | null>(null);
  const releasedAt = useRef(Number.NEGATIVE_INFINITY);
  const target = useRef(index);
  const still = useRef(false);

  // The lens position in tabs, so it survives a resize.
  const position = useMotionValue(index);
  // Eases the gap away when a press lands beside the lens.
  const offset = useMotionValue(0);
  const lift = useMotionValue(0);
  const shift = useMotionValue(0);
  const tabWidth = useMotionValue(0);

  const lensX = useTransform(() => position.get() * tabWidth.get());
  const speed = useVelocity(lensX);
  const stretch = useSpring(
    useTransform(() =>
      still.current
        ? 0
        : Math.min(Math.abs(speed.get()) * STRETCH_PER_SPEED, MAX_STRETCH) *
          lift.get()
    ),
    { stiffness: 380, damping: 17 }
  );

  /** The lens as it looks right now, in the bar's own px. */
  const lens = () => {
    const grow = LIFT * 2 * lift.get();
    const wide = tabWidth.get();
    const w = (wide + grow) * (1 + stretch.get());
    const h = (TAB_HEIGHT + grow) * (1 - stretch.get() * 0.55);
    const x = PAD + (position.get() + 0.5) * wide;
    return { w, h, x, y: BAR_HEIGHT / 2 };
  };

  const lensAt = useTransform(() => `translateX(${position.get() * 100}%)`);
  const glassScale = useTransform(() => {
    const { w, h } = lens();
    const wide = tabWidth.get() + LIFT * 2;
    return `scale(${w / wide}, ${h / (TAB_HEIGHT + LIFT * 2)})`;
  });
  const pillOpacity = useTransform(() => 1 - clamp(lift.get(), 0, 1));
  const glassOpacity = useTransform(() => clamp(lift.get(), 0, 1));
  // The light stays put in the room, so it turns on the rim as the lens moves.
  const lensRim = useTransform(() =>
    rimLight(120 + (position.get() / Math.max(last, 1)) * 60)
  );

  // Two rows of the same icons: the plain one with a hole where the lens is,
  // and the colored one that only shows inside it.
  // Each reads the lens before anything else, so Motion knows what it follows.
  const hole = useTransform(() => {
    const { w, h, x, y } = lens();
    if (tabWidth.get() === 0) {
      return "none";
    }
    const wide = tabWidth.get() * count + PAD * 2;
    return `path(evenodd, "M-40 -40H${round2(wide + 40)}V${BAR_HEIGHT + 40}H-40Z${capsule(x - w / 2, y - h / 2, w, h)}")`;
  });
  const underLens = useTransform(() => {
    const { w, h, x, y } = lens();
    if (tabWidth.get() === 0) {
      const before = (position.get() / count) * 100;
      return `inset(0 ${100 - before - 100 / count}% 0 ${before}%)`;
    }
    return `path("${capsule(x - w / 2, y - h / 2, w, h)}")`;
  });
  const magnify = useTransform(() =>
    still.current ? "none" : `scale(${1 + MAGNIFY * lift.get()})`
  );
  const magnifyFrom = useTransform(() => {
    const { x, y } = lens();
    return `${round2(x)}px ${y}px`;
  });

  useEffect(() => {
    const query = globalThis.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      still.current = query.matches;
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) {
      return;
    }
    const observer = new ResizeObserver(() =>
      tabWidth.set(row.offsetWidth / count)
    );
    observer.observe(row);
    return () => observer.disconnect();
  }, [count, tabWidth]);

  const move = (
    motionValue: MotionValue<number>,
    to: number,
    spring: ValueAnimationTransition<number>
  ) => {
    if (still.current) {
      motionValue.stop();
      motionValue.set(to);
      return;
    }
    animate(motionValue, to, spring);
  };

  const land = (next: number, velocity = 0) => {
    target.current = next;
    offset.stop();
    move(position, next, { ...LAND_SPRING, velocity });
    move(shift, 0, LAND_SPRING);
    // It stays glass while it travels and settles as it arrives.
    const travel = Math.min(Math.abs(next - position.get()), 1);
    animate(
      lift,
      0,
      still.current
        ? { duration: 0.15 }
        : { ...LAND_SPRING, bounce: 0, delay: travel * 0.16 }
    );
  };

  // Follow a value set from outside, or from the keyboard.
  useEffect(() => {
    if (!press.current && target.current !== index) {
      land(index);
    }
  });

  const select = (next: number) => {
    const item = items[next];
    if (!item || item.id === current) {
      return;
    }
    if (value === undefined) {
      setInternal(item.id);
    }
    onValueChange?.(item.id);
  };

  const follow = () => {
    const held = press.current;
    if (!held) {
      return;
    }
    const wanted = held.at + offset.get();
    const inside = clamp(wanted, 0, last);
    const over = (wanted - inside) * held.tabWidth;
    const give = over === 0 ? 0 : resist(over, OVERSHOOT);
    position.set(inside + (give * 0.6) / held.tabWidth);
    shift.set(give * 0.4);
  };

  useEffect(() => offset.on("change", follow));

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const row = rowRef.current;
    if (!row || press.current || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    position.stop();
    shift.stop();
    const { left, width } = row.getBoundingClientRect();
    const wide = width / count;
    const at = (event.clientX - left) / wide - 0.5;
    press.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      left,
      tabWidth: wide,
      at,
      moved: false,
      samples: [{ at, time: event.timeStamp }],
    };
    const gap = position.get() - at;
    offset.jump(gap);
    // Grab the lens and it keeps its place under the finger. Press anywhere
    // else and it comes to you.
    if (Math.abs(gap) > 0.5) {
      move(offset, 0, CATCH_UP_SPRING);
    }
    animate(lift, 1, still.current ? { duration: 0.15 } : LIFT_SPRING);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const held = press.current;
    if (held?.pointerId !== event.pointerId) {
      return;
    }
    held.at = (event.clientX - held.left) / held.tabWidth - 0.5;
    held.moved ||= Math.abs(event.clientX - held.startX) > TAP_SLOP;
    held.samples.push({ at: held.at, time: event.timeStamp });
    if (held.samples.length > 24) {
      held.samples.shift();
    }
    if (held.moved) {
      follow();
    }
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const held = press.current;
    if (held?.pointerId !== event.pointerId) {
      return;
    }
    press.current = null;
    releasedAt.current = event.timeStamp;
    // The browser took the touch to scroll the page: nothing was chosen.
    if (event.type !== "pointerup") {
      land(index);
      return;
    }
    if (!held.moved) {
      const tapped = clamp(Math.round(held.at), 0, last);
      land(tapped);
      select(tapped);
      return;
    }
    const velocity = releaseSpeed(held.samples, event.timeStamp);
    const next = clamp(Math.round(position.get() + velocity * THROW), 0, last);
    land(next, velocity);
    select(next);
  };

  const handleClick = (event: MouseEvent, next: number) => {
    if (event.timeStamp - releasedAt.current > CLICK_AFTER_RELEASE) {
      select(next);
    }
  };

  return (
    <motion.nav
      aria-label={label}
      {...(props as ComponentProps<typeof motion.nav>)}
      className={cn("w-full max-w-[380px] select-none", className)}
      style={{ ...props.style, x: shift }}
    >
      <LiquidGlass
        className="touch-pan-y"
        dir="ltr"
        onLostPointerCapture={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        radius={BAR_HEIGHT / 2}
        style={{ height: BAR_HEIGHT }}
      >
        <LensTrack count={count} position={lensAt}>
          <motion.span
            className="absolute inset-0 rounded-full bg-black/[0.06] dark:bg-white/[0.12]"
            style={{ opacity: pillOpacity }}
          />
        </LensTrack>

        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex p-1"
          style={{ clipPath: hole }}
        >
          {items.map((item) => (
            <Face item={item} key={item.id} />
          ))}
        </motion.span>
        <motion.span
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0", activeColor)}
          style={{ clipPath: underLens }}
        >
          <motion.span
            className="absolute inset-0 flex p-1"
            style={{ transform: magnify, transformOrigin: magnifyFrom }}
          >
            {items.map((item) => (
              <Face current item={item} key={item.id} />
            ))}
          </motion.span>
        </motion.span>

        <LensTrack count={count} position={lensAt}>
          <Lens opacity={glassOpacity} rim={lensRim} scale={glassScale} />
        </LensTrack>

        <div className="absolute inset-1 flex" ref={rowRef}>
          {items.map((item, i) => (
            <button
              aria-current={i === index ? "page" : undefined}
              aria-label={item.label}
              className="flex-1 cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-inset"
              key={item.id}
              onClick={(event) => handleClick(event, i)}
              type="button"
            />
          ))}
        </div>
      </LiquidGlass>
    </motion.nav>
  );
}

/** A box one tab wide that slides along the row. */
function LensTrack({
  count,
  position,
  children,
}: {
  count: number;
  position: MotionValue<string>;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-1 block"
    >
      <motion.span
        className="absolute inset-y-0 left-0 block"
        style={{ width: `${100 / count}%`, transform: position }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** The lifted lens: clear, with a rim that splits the light a little. */
function Lens({
  opacity,
  rim,
  scale,
}: {
  opacity: MotionValue<number>;
  rim: MotionValue<string>;
  scale: MotionValue<string>;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const { id, map } = useRefraction(ref, {
    radius: BAR_HEIGHT,
    bezel: LENS_BEZEL,
  });
  // Without the bend, a touch of brightness still lifts it off the bar.
  const backdropFilter = map ? `url(#${id})` : "brightness(1.06) saturate(1.2)";

  // Each layer fades on its own: opacity on a parent would cut the glass off
  // from the page behind it.
  return (
    <motion.span
      className="absolute block"
      style={{ inset: -LIFT, transform: scale }}
    >
      <BendFilter depth={LENS_DEPTH} dispersion={0.09} id={id} map={map} />
      <motion.span
        className="absolute inset-0 rounded-full shadow-[0_0_0_0.5px_rgb(0_0_0/0.12),0_6px_18px_rgb(0_0_0/0.16),inset_0_0_10px_rgb(255_255_255/0.25)]"
        ref={ref}
        style={{
          opacity,
          backdropFilter,
          WebkitBackdropFilter: backdropFilter,
        }}
      />
      <motion.span
        className="absolute inset-0 rounded-full"
        style={{ ...RIM, opacity, background: rim }}
      />
    </motion.span>
  );
}
