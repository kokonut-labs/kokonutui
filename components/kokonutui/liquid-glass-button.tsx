"use client";

/**
 * @author: @dorianbaffier
 * @description: Liquid Glass Button
 * @version: 1.0.0
 * @date: 2026-12-23
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  Check,
  Download,
  Link2,
  type LucideIcon,
  Mail,
  MessageCircle,
  Share,
} from "lucide-react";
import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------
 * The glass
 *
 * Real glass bends what is behind it, mostly near its edge where the surface
 * curves. A bend map holds how far each pixel moves, worked out from the shape
 * of the edge, and an SVG filter applies it to the backdrop. Only Chromium
 * runs an SVG filter as a backdrop. Safari and Firefox get frosted glass with
 * the same rim, tint and shadow.
 * ---------------------------------------------------------------------- */

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const CHROMIUM_RE = /Chrom(?:e|ium)\//;
const UNSAFE_ID_RE = /[^\w-]/g;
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
 * The bend map is cut in nine, like a stretchable border: four corners, four
 * edges and a still middle. Growing the glass only moves the pieces, so it can
 * change size on every frame without drawing anything again.
 */
const PIECES = ["t", "b", "l", "r", "tl", "tr", "bl", "br"] as const;
type Piece = (typeof PIECES)[number];
// Pieces overlap by this much, so no seam shows between them.
const LAP = 1;

function drawPieces(radius: number, bezel: number) {
  const size = radius * 2 + 8;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  const steps = 64;
  const profile = Array.from({ length: steps + 1 }, (_, i) => bend(i / steps));
  const strongest = Math.max(...profile);
  const image = context.createImageData(size, size);
  const straight = size / 2 - radius;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5 - size / 2;
      const py = y + 0.5 - size / 2;
      const qx = Math.abs(px) - straight;
      const qy = Math.abs(py) - straight;
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = radius - corner - Math.min(Math.max(qx, qy), 0);
      let nx = 0;
      let ny = 0;
      if (inside < bezel) {
        const t = clamp(inside / bezel, 0, 1);
        const amount = profile[Math.round(t * steps)] / strongest;
        const inCorner = qx > 0 && qy > 0;
        nx =
          -Math.sign(px) * (inCorner ? qx / corner : Number(qx >= qy)) * amount;
        ny =
          -Math.sign(py) * (inCorner ? qy / corner : Number(qy > qx)) * amount;
      }
      const at = (y * size + x) * 4;
      image.data[at] = Math.round(127.5 + nx * 127.5);
      image.data[at + 1] = Math.round(127.5 + ny * 127.5);
      image.data[at + 2] = Math.round(Math.hypot(nx, ny) * 255);
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  const cut = (x: number, y: number, w: number, h: number) => {
    const piece = document.createElement("canvas");
    piece.width = w;
    piece.height = h;
    piece.getContext("2d")?.drawImage(canvas, -x, -y);
    return piece.toDataURL();
  };
  const c = radius + LAP;
  const far = size - c;
  const mid = size / 2 - 1;
  return {
    t: cut(mid, 0, 2, c),
    b: cut(mid, far, 2, c),
    l: cut(0, mid, c, 2),
    r: cut(far, mid, c, 2),
    tl: cut(0, 0, c, c),
    tr: cut(far, 0, c, c),
    bl: cut(0, far, c, c),
    br: cut(far, far, c, c),
  } satisfies Record<Piece, string>;
}

const place = (piece: Piece, c: number, w: number, h: number) => {
  const farX = w - c;
  const farY = h - c;
  const boxes: Record<Piece, [number, number, number, number]> = {
    t: [c - LAP, 0, w - c * 2 + LAP * 2, c],
    b: [c - LAP, farY, w - c * 2 + LAP * 2, c],
    l: [0, c - LAP, c, h - c * 2 + LAP * 2],
    r: [farX, c - LAP, c, h - c * 2 + LAP * 2],
    tl: [0, 0, c, c],
    tr: [farX, 0, c, c],
    bl: [0, farY, c, c],
    br: [farX, farY, c, c],
  };
  return boxes[piece];
};

const setBox = (
  element: Element | null | undefined,
  [x, y, w, h]: [number, number, number, number]
) => {
  element?.setAttribute("x", `${x}`);
  element?.setAttribute("y", `${y}`);
  element?.setAttribute("width", `${Math.max(w, 0.01)}`);
  element?.setAttribute("height", `${Math.max(h, 0.01)}`);
};

/** One colour channel, bent on its own, so the edge can split the light. */
const CHANNELS = [
  { name: "red", matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "green", matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "blue", matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
];

/** An SVG filter that bends whatever it is given like the edge of a pane. */
function useBend(
  target: RefObject<HTMLElement | null>,
  {
    radius,
    bezel,
    depth,
    dispersion = 0.06,
  }: { radius: number; bezel: number; depth: number; dispersion?: number }
) {
  const id = `glass-${useId().replace(UNSAFE_ID_RE, "")}`;
  const supported = useSyncExternalStore(
    subscribeNever,
    canRefract,
    cannotRefract
  );
  const filterRef = useRef<SVGFilterElement>(null);
  const [pieces, setPieces] = useState<Record<Piece, string> | null>(null);

  useEffect(() => {
    if (supported) {
      setPieces(drawPieces(radius, Math.min(bezel, radius)));
    }
  }, [supported, radius, bezel]);

  useEffect(() => {
    const element = target.current;
    const filter = filterRef.current;
    if (!(pieces && element && filter)) {
      return;
    }
    const fitPieces = () => {
      const { offsetWidth: w, offsetHeight: h } = element;
      setBox(filter, [0, 0, w, h]);
      for (const piece of PIECES) {
        setBox(
          filter.querySelector(`[result="${piece}"]`),
          place(piece, radius + LAP, w, h)
        );
      }
    };
    fitPieces();
    const observer = new ResizeObserver(fitPieces);
    observer.observe(element);
    return () => observer.disconnect();
  }, [target, pieces, radius]);

  const filter = pieces ? (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute"
      height={0}
      width={0}
    >
      <filter
        colorInterpolationFilters="sRGB"
        filterUnits="userSpaceOnUse"
        id={id}
        ref={filterRef}
      >
        <feFlood floodColor="rgb(128 128 0)" result="still" />
        {PIECES.map((piece) => (
          <feImage
            href={pieces[piece]}
            key={piece}
            preserveAspectRatio="none"
            result={piece}
          />
        ))}
        <feMerge result="map">
          <feMergeNode in="still" />
          {PIECES.map((piece) => (
            <feMergeNode in={piece} key={piece} />
          ))}
        </feMerge>
        {CHANNELS.map(({ name, matrix }, i) => (
          <Fragment key={name}>
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              result={`${name}-bent`}
              scale={depth * 2 * (1 + dispersion * i)}
              xChannelSelector="R"
              yChannelSelector="G"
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
      </filter>
    </svg>
  ) : null;

  return { filter, url: pieces ? `url(#${id})` : null };
}

/** Keeps only the outer 1px of a layer, so its light reads as a cut edge. */
const RIM: CSSProperties = {
  padding: 1,
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
};

const rimLight = (angle: number) =>
  `linear-gradient(${Math.round(angle * 10) / 10}deg, var(--lit) 0%, transparent 38%, var(--shade) 72%, var(--lit) 100%)`;

const RADIUS = 24;
const BEZEL = 20;
const DEPTH = 30;

/** The pane itself, filling its parent. The lit side turns to the pointer. */
function Pane({ angle }: { angle: ReturnType<typeof useSpring> }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { filter, url } = useBend(ref, {
    radius: RADIUS,
    bezel: BEZEL,
    depth: DEPTH,
  });
  const rim = useTransform(() => rimLight(angle.get()));
  // Without the bend, more blur keeps labels readable over a busy page.
  const backdropFilter = url
    ? `blur(3px) ${url} saturate(1.5)`
    : "blur(12px) saturate(1.7)";
  return (
    <>
      {filter}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-white/65 shadow-[0_0_0_0.5px_rgb(0_0_0/0.12),0_1px_2px_rgb(0_0_0/0.06),0_10px_28px_-6px_rgb(0_0_0/0.2),inset_0_-10px_14px_-10px_rgb(0_0_0/0.14),inset_0_0_10px_rgb(0_0_0/0.06)] contrast-more:bg-white dark:bg-neutral-900/60 dark:shadow-[0_0_0_0.5px_rgb(0_0_0/0.6),0_10px_28px_-6px_rgb(0_0_0/0.5),inset_0_-10px_14px_-10px_rgb(255_255_255/0.2),inset_0_0_10px_rgb(255_255_255/0.08)] dark:contrast-more:bg-neutral-950 [@media(prefers-reduced-transparency:reduce)]:bg-white dark:[@media(prefers-reduced-transparency:reduce)]:bg-neutral-900"
        ref={ref}
        style={{ backdropFilter, WebkitBackdropFilter: backdropFilter }}
      />
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] [--lit:rgb(255_255_255/1)] [--shade:rgb(0_0_0/0.16)] dark:[--lit:rgb(255_255_255/0.55)] dark:[--shade:rgb(255_255_255/0.1)]"
        style={{ ...RIM, background: rim }}
      />
    </>
  );
}

/* -------------------------------------------------------------------------
 * The button
 *
 * One pane of glass. Press it and it grows into its menu. Pick a row and it
 * shrinks back to say what happened.
 * ---------------------------------------------------------------------- */

const ROW = 44;
const PAD = 6;
const DONE_MS = 1600;

const GROW = { type: "spring", visualDuration: 0.32, bounce: 0.28 } as const;
const SHRINK = { type: "spring", visualDuration: 0.28, bounce: 0.16 } as const;
const GLIDE = { type: "spring", visualDuration: 0.2, bounce: 0.15 } as const;

export interface LiquidGlassAction {
  id: string;
  label: string;
  icon: LucideIcon;
  /** What the button says for a moment after this action, like "Copied". */
  done?: string;
}

export interface LiquidGlassButtonProps
  extends Omit<ComponentProps<"div">, "children" | "onSelect"> {
  /** What the button says when it is closed. */
  label?: string;
  icon?: LucideIcon;
  actions?: LiquidGlassAction[];
  /** Runs when a row is picked, with that row's id. */
  onSelect?: (id: string) => void;
  /** Which way the button grows. */
  side?: "top" | "bottom";
  /** Which edge stays put while it grows. */
  align?: "start" | "center" | "end";
  /** Width of the open menu in px. */
  menuWidth?: number;
}

const DEFAULT_ACTIONS: LiquidGlassAction[] = [
  { id: "copy", label: "Copy link", done: "Copied", icon: Link2 },
  { id: "email", label: "Email", done: "Sent", icon: Mail },
  { id: "message", label: "Message", done: "Sent", icon: MessageCircle },
  { id: "save", label: "Download", done: "Saved", icon: Download },
];

const ALIGN = {
  start: { left: 0, x: "0%" },
  center: { left: "50%", x: "-50%" },
  end: { left: "100%", x: "-100%" },
};

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const reveal = (visible: boolean) => ({
  opacity: visible ? 1 : 0,
  filter: visible ? "blur(0px)" : "blur(5px)",
});

export default function LiquidGlassButton({
  label = "Share",
  icon: Icon = Share,
  actions = DEFAULT_ACTIONS,
  onSelect,
  side = "bottom",
  align = "center",
  menuWidth = 212,
  className,
  ...props
}: LiquidGlassButtonProps) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [closedWidth, setClosedWidth] = useState<number | null>(null);
  const sizer = useRef<HTMLSpanElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const byKeyboard = useRef(false);
  const returnFocus = useRef(false);
  const menuId = useId();
  const reduce = useReducedMotion();
  const angle = useSpring(150, { stiffness: 160, damping: 24 });

  useIsomorphicLayoutEffect(() => {
    const element = sizer.current;
    if (!element) {
      return;
    }
    const measure = () => setClosedWidth(element.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) {
      // The button can only take focus once it is back on screen.
      if (returnFocus.current) {
        returnFocus.current = false;
        trigger.current?.focus({ preventScroll: true });
      }
      return;
    }
    // From the keyboard, land on the first row. From a click, on the menu, so
    // Escape and the arrows work without lighting up a row.
    const first = byKeyboard.current ? rows.current[0] : list.current;
    first?.focus({ preventScroll: true });
    const handleOutside = (event: globalThis.PointerEvent) => {
      if (!pane.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  useEffect(() => {
    if (!done) {
      return;
    }
    const timer = setTimeout(() => setDone(null), DONE_MS);
    return () => clearTimeout(timer);
  }, [done]);

  const show = (keyboard: boolean) => {
    byKeyboard.current = keyboard;
    setActive(-1);
    setDone(null);
    setOpen(true);
  };

  const close = () => {
    returnFocus.current = true;
    setOpen(false);
  };

  const pick = (action: LiquidGlassAction) => {
    setDone(action.done ?? null);
    close();
    onSelect?.(action.id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        show(true);
      }
      return;
    }
    const at = rows.current.indexOf(
      document.activeElement as HTMLButtonElement
    );
    const last = actions.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: at >= last ? 0 : at + 1,
      ArrowUp: at <= 0 ? last : at - 1,
      Home: 0,
      End: last,
    };
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (Object.hasOwn(moves, event.key)) {
      event.preventDefault();
      rows.current[moves[event.key]]?.focus();
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || reduce) {
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    // The lit end of the gradient sits opposite the way it points.
    const wanted = (Math.atan2(y, x) * 180) / Math.PI - 90;
    const now = angle.get();
    // Turn the short way round.
    angle.set(now + ((((wanted - now) % 360) + 540) % 360) - 180);
  };

  const spring = open ? GROW : SHRINK;
  const closedSize = { width: closedWidth ?? "100%", height: RADIUS * 2 };
  const openSize = {
    width: menuWidth,
    height: actions.length * ROW + PAD * 2,
  };
  // Every answer is laid out from the start, so the button keeps its width.
  const words = [
    ...new Set([label, ...actions.flatMap((action) => action.done ?? [])]),
  ];

  return (
    <div
      {...props}
      className={cn(
        "relative inline-flex h-12 select-none font-medium text-[15px] text-neutral-950 dark:text-white",
        open && "z-10",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="invisible flex items-center gap-2 px-5"
        ref={sizer}
      >
        <Icon className="size-[18px]" />
        <span className="grid">
          {words.map((word) => (
            <span className="col-start-1 row-start-1" key={word}>
              {word}
            </span>
          ))}
        </span>
      </span>

      <motion.div
        animate={open ? openSize : closedSize}
        className="absolute"
        initial={false}
        onKeyDown={handleKeyDown}
        onPointerMove={handlePointerMove}
        ref={pane}
        style={{
          borderRadius: RADIUS,
          ...ALIGN[align],
          [side === "top" ? "bottom" : "top"]: 0,
        }}
        transition={reduce ? { duration: 0 } : spring}
      >
        <Pane angle={angle} />

        <motion.button
          animate={reveal(!open)}
          aria-controls={menuId}
          aria-expanded={open}
          aria-haspopup="menu"
          className="absolute inset-0 flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[inherit] transition-[background-color] duration-150 hover:bg-black/[0.04] focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-inset active:bg-black/[0.08] dark:active:bg-white/[0.12] dark:hover:bg-white/[0.06]"
          inert={open}
          initial={false}
          onClick={(event) => show(event.detail === 0)}
          ref={trigger}
          transition={{ duration: open ? 0.1 : 0.22, delay: open ? 0 : 0.08 }}
          type="button"
        >
          {done ? (
            <Check aria-hidden="true" className="size-[18px]" />
          ) : (
            <Icon aria-hidden="true" className="size-[18px]" />
          )}
          <span aria-live="polite">{done ?? label}</span>
        </motion.button>

        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
          <motion.div
            animate={reveal(open)}
            aria-label={label}
            className={cn(
              "absolute left-1/2 -translate-x-1/2 outline-hidden",
              open && "pointer-events-auto"
            )}
            id={menuId}
            inert={!open}
            initial={false}
            onPointerLeave={() => setActive(-1)}
            ref={list}
            role="menu"
            style={{
              width: menuWidth - PAD * 2,
              [side === "top" ? "bottom" : "top"]: PAD,
            }}
            tabIndex={-1}
            transition={{ duration: open ? 0.22 : 0.1, delay: open ? 0.06 : 0 }}
          >
            {/* One highlight glides between the rows. */}
            <motion.span
              animate={{
                y: Math.max(active, 0) * ROW,
                opacity: active < 0 ? 0 : 1,
              }}
              aria-hidden="true"
              className="absolute inset-x-0 top-0 bg-black/[0.07] dark:bg-white/[0.13]"
              initial={false}
              style={{ height: ROW, borderRadius: RADIUS - PAD }}
              transition={{
                y: reduce ? { duration: 0 } : GLIDE,
                opacity: { duration: 0.12 },
              }}
            />
            {actions.map((action, i) => (
              <button
                className="relative flex w-full cursor-pointer items-center gap-3 rounded-[18px] px-3.5 text-left outline-hidden"
                key={action.id}
                onClick={() => pick(action)}
                onFocus={() => setActive(i)}
                onPointerMove={() => setActive(i)}
                ref={(element) => {
                  rows.current[i] = element;
                }}
                role="menuitem"
                style={{ height: ROW }}
                tabIndex={-1}
                type="button"
              >
                <action.icon
                  aria-hidden="true"
                  className="size-[18px] shrink-0"
                />
                <span className="truncate">{action.label}</span>
              </button>
            ))}
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
