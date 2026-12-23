"use client";

import {
  type MotionValue,
  motion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  Fragment,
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
export function useBend(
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

const RIM: CSSProperties = {
  padding: 1,
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
};

export const rimLight = (angle: number) =>
  `linear-gradient(${angle}deg, rgb(255 255 255 / var(--rim)) 0%, rgb(255 255 255 / calc(var(--rim) * 0.2)) 32%, rgb(255 255 255 / calc(var(--rim) * 0.12)) 64%, rgb(255 255 255 / calc(var(--rim) * 0.75)) 100%)`;

export function Rim({
  background,
}: {
  background: MotionValue<string> | string;
}) {
  return (
    <motion.span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit]"
      style={{ ...RIM, background }}
    />
  );
}

/** The brightest part of a rim turns to face the pointer. */
export function useRimLight() {
  const angle = useSpring(150, { stiffness: 160, damping: 24 });
  const background = useTransform(() => rimLight(angle.get()));
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") {
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    // A gradient at 0deg points up, so the lit end sits opposite the angle.
    const wanted = (Math.atan2(y, x) * 180) / Math.PI - 90;
    const now = angle.get();
    const turn = ((((wanted - now) % 360) + 540) % 360) - 180;
    angle.set(now + turn);
  };
  return { background, onPointerMove };
}

export interface GlassProps
  extends Omit<ComponentProps<typeof motion.div>, "children"> {
  radius?: number;
  bezel?: number;
  depth?: number;
  blur?: number;
  children?: ReactNode;
}

export function Glass({
  radius = 28,
  bezel = 22,
  depth = 32,
  blur = 3,
  className,
  style,
  children,
  onPointerMove,
  ...props
}: GlassProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const { filter, url } = useBend(ref, { radius, bezel, depth });
  const light = useRimLight();
  const backdropFilter = url
    ? `blur(${blur}px) ${url} saturate(1.5)`
    : `blur(${blur + 9}px) saturate(1.7)`;
  return (
    <motion.div
      {...props}
      className={cn(
        "relative isolate text-neutral-950 [--rim:0.95] dark:text-white dark:[--rim:0.5]",
        className
      )}
      onPointerMove={(event) => {
        light.onPointerMove(event);
        onPointerMove?.(event);
      }}
      style={{ borderRadius: radius, ...style }}
    >
      {filter}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-white/65 shadow-[0_0_0_0.5px_rgb(0_0_0/0.1),0_2px_6px_rgb(0_0_0/0.06),0_12px_32px_-6px_rgb(0_0_0/0.22)] contrast-more:bg-white dark:bg-neutral-950/55 dark:contrast-more:bg-neutral-950 [@media(prefers-reduced-transparency:reduce)]:bg-white dark:[@media(prefers-reduced-transparency:reduce)]:bg-neutral-950"
        ref={ref}
        style={{ backdropFilter, WebkitBackdropFilter: backdropFilter }}
      />
      <span className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]">
        <Rim background={light.background} />
      </span>
      {children}
    </motion.div>
  );
}
