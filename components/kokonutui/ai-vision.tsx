"use client";

/**
 * @author: @kokonutui
 * @description: AI Vision
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface VisionObject {
  /** Used in the reply as `{id}`. */
  id: string;
  label: string;
  /** The outline, as an SVG path in the photo's own pixels. */
  path?: string;
  /** For models that return boxes: x, y, width and height in photo pixels. */
  box?: [number, number, number, number];
  /** One line shown when the object is picked. */
  detail?: string;
}

export type VisionStatus = "looking" | "answering" | "done";

export interface AIVisionProps extends Omit<ComponentProps<"div">, "children"> {
  src?: string;
  alt?: string;
  /** The photo's size in pixels, which the outlines are measured in. */
  width?: number;
  height?: number;
  /** What the model found. Add to it while `status` is "looking". */
  objects?: VisionObject[];
  /** The user's message under the photo. */
  prompt?: string;
  /** The answer. `{id}` puts that object in the sentence. */
  reply?: string;
  /** Drive it from your request. Without it, the demo plays once in view. */
  status?: VisionStatus;
  onPick?: (object: VisionObject | null) => void;
  className?: string;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Piece =
  | { key: string; text: string }
  | { key: string; object: VisionObject; tail: string };

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_OUT_CSS = "cubic-bezier(0.23, 1, 0.32, 1)";
const EASE_IN_OUT_CSS = "cubic-bezier(0.77, 0, 0.175, 1)";
const TOKEN = /(\{[\w-]+\})/;
const OPEN_TOKEN = /\{[\w-]*$/;
const WORDS = /(?<=\s)/;
const TAIL = /^\p{P}+/u;
const UNSAFE_ID = /[^\w-]/g;
const TRACE_MS = 190;
const WORD_MS = 55;
const FLIGHT_MS = 640;

const DEMO_SRC =
  "https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=1200&h=900&fit=crop&fm=jpg&q=80";
const DEMO_PROMPT = "What can I cook with this?";
const DEMO_REPLY =
  "Green shakshuka, in one pan. Soften the {scallions} with the {jalapeno}, wilt the {spinach}, then crack in both {eggs}. Finish with {avocado}. The {mushrooms} will keep until tomorrow.";

const DEMO_OBJECTS: VisionObject[] = [
  {
    id: "avocado",
    label: "avocado",
    detail: "Half an avocado. Slice it at the very end so it stays cool.",
    path: "M288 265l-17-15-6-12-14-13-8-5-31-10-20 1-13 4-22 2-28 14-28 26-23 32-19 43-2 20 1 21 8 11 19 12 10 0 16 5 8 8 16 8 15-8 48-6 34-11 25-18 15-15 14-22 3-10 6-5 2-8-2-6 1-20z",
  },
  {
    id: "tomatoes",
    label: "tomatoes",
    detail: "Nine small tomatoes, red and yellow. Good raw, better blistered.",
    path: "M541 379l-5-4-16 1-28 11-17-1-7 2-17 17-2 15 3 9 8 9 9 5 16 1 9-3 13-12 3-9 30-28 2-4zM468 263l-7-2-14 1-17 11-8-14-9-7-7-2-14 1-9 5-6 7-6 20-8-2-17 2-13 11-3 6-2 17 5 13 13 11 7 2 10 0 9-3 11-10 5-13-1-13 2-2 17 2 7-2 10-9 3 0 12 19-13 7-12 17-11-6-12 4-4 5-13 38-3 3-15-11-13-1-13 7-8 12 0 18 8 12 13 7 18-1-6 14 1 14 6 11 13 9 18 2 15-7 7-8 4-11 0-10-4-11-10-12 12-6 8-9 4-11-1-15 2-2 10 4 17-2 14-11 6-11 5 10 9 9 10 4 10 0 14-7 8-12 1-14-4-10-9-9-10-4-10 0-10 4-14 17-5-11-8-10 13-8 6-8 3-8 0-10-8-15z",
  },
  {
    id: "eggs",
    label: "eggs",
    detail: "Two eggs. Make a well for each and put a lid on for four minutes.",
    path: "M565 235l-11 31 0 35 5 17 8 16 15 15 9 5 21 3 21-8 16-16 14-26 6 3 8 19 16 18 15 8 9 2 16-1 17-8 12-12 10-18 5-21 0-18-5-22-11-20-12-12-12-7-23-3-16 5-17 15-14 23-5-3-11-27-15-15-15-7-16-1-17 6-16 14z",
  },
  {
    id: "scallions",
    label: "scallions",
    detail:
      "A full bunch. Cook the white ends first, scatter the green on top.",
    path: "M906 317l-2 4 5 8 0 8-5 5-8 1-9-6-16 3-2 4 37 37 30 35 10 3 6 6-2 15 14 11 1 12 8 10 0 8-8 6-12-1-27-10 0 2 12 8 28 11 35 27 1 4 12 14 6 13 7 7 17 36 10 37 4 31 5 8 1 21 3 7 1 38-1 16-3 4 2 5 0 31-6 8 3 4 35 17 23 5 9 5 36-24 5-21-8-67-2-6-6-6-4-17-3-32-13-76-3-51-7-58-7-34-9-69-5-67 1-26-5 0 1 63-9 6-6-1-5-5-6-28-2-23-4-6-16 4-15-3-7 6-13 6-12-2-10-7-11 5-5 8-9 6-6-1-8-8-7 1-4 3 2 16-4 9-9 6-6-1-16-17z",
  },
  {
    id: "mushrooms",
    label: "mushrooms",
    detail:
      "Three chestnut mushrooms. They keep four more days in a paper bag.",
    path: "M860 440l-13-4-22 0-15 6-8 7-3 6-2 14-4 7 1 17 4 6-1 10-13 16-4 9 5 10 19 14 9 0 12-7 27 0 27-5 10-6 9-16 3-20-1-18-3-9-12-17-11-11zM665 404l-41-2-13 3-17 9-16 17-8 23 0 10 4 15 14 19 23 15 26-1 17-4 14-8 16-17 8-23 0-10-6-19 0-9-5-8zM799 392l-25-11-32-2-7 6-8 0-18 9-12 20 0 13 2 6 16 18-3 7 0 11-4 16 8 14 32 1 8-15 11-12 1-15 3-6 10-8 16-1 7-6 9-21-4-13z",
  },
  {
    id: "jalapeno",
    label: "jalapeño",
    detail: "One jalapeño, partly sliced. Scrape out the seeds for less heat.",
    path: "M421 524l-8-7-8-1-16 4-15-10-6 0-8 5-4 0-17-11-17 3-22-6-15 15-2 9-6 3-7-6-6-10-6 0-11 6 4 12 0 6-3 3-14-7-8 0-16 12-31 33-10 14-2 8 2 19-4 11-7 10 6 1 24-8 19-1 21-13 6-7 6-2 19-21 10-6 14-15 13-8 18-6 19 0 15-5 18 5 14-3 8-5 5 0 9 6 10-1 6-5 3-7z",
  },
  {
    id: "spinach",
    label: "spinach",
    detail: "A big handful. It shrinks to almost nothing, so use it all.",
    path: "M546 570l-6 9-20 20-6 15-3 20-10 5-5 0-9-5-1 9-4 5-20 8-15 11-7 13-1 9-24 16 2 20 12 14 3 8 8-7 11-5 24 3 5 5-2 16-3 4-14 3-27 0 0 2 57 4 6 5-3 18 4 9 12 7 36 6 9 5 10-2 16-14 23 7 36 0 17 7 7 0 0-3-13-5-4-4 5-28-2-16-4-10 0-16 4-4 8 0 15 19 5 1-1-7-10-13-1-9 4-5 14-5 13-15 0-12-7-17-11-15-24-21 0-6 4-4 17-8 4-5-26 11-9 1-9-10 2-12-13-10-19-3-27 5z",
  },
  {
    id: "arugula",
    label: "arugula",
    detail: "Two handfuls. Keep it raw and pile it on just before you eat.",
    path: "M709 726l0 3 7 7 28 15 6 1 10-5 25 11 5 5 1 11 9 2 4 4 1 5 10 8 6 13 23-22 37-3 10 6 1 15 4 5 3 0 3-8 5-5 9-4 1-12 5-11 7-6 10 0 8 3 8 8 0 6-6 5-7 0-1 5 21 29 19 0 17-3 6-6 0-7-9-7 0-7 15-15 8-13-1-14 2-5-2-10 5-7 1-11-11-2-5-5-3-24 5-9 0-7-5-1-6 4-5-1-4-4-7-18-8-7-1-24 21-15 0-4-12-11-6-1-11 10 2 16-6 5-5 0-24-8-12-14-7-15-8-5-3 1-3 14-4 4-5 1-21-18-20-8-14 0-4 4 1 11-3 13-4 5 1 10-6 5-11 2-14-2-4 2 3 10 5 5 0 7-6 10 0 6 13 8 0 6-11 12-15 4-2 7-10 13-8 0-6-5-14 2-8 6-9 3z",
  },
];

/** Cuts a reply into words and objects, in order. */
function toPieces(reply: string, objects: VisionObject[]): Piece[] {
  const byId = new Map(objects.map((o) => [o.id, o]));
  const pieces: Piece[] = [];
  // A token that is still streaming in stays out until it closes.
  for (const part of reply.replace(OPEN_TOKEN, "").split(TOKEN)) {
    const object = part.startsWith("{") && byId.get(part.slice(1, -1));
    if (object) {
      pieces.push({ key: `${pieces.length}-${object.id}`, object, tail: "" });
      continue;
    }
    // A comma or full stop stays on the line with the object before it.
    const last = pieces.at(-1);
    const tail = TAIL.exec(part)?.[0] ?? "";
    if (last && "object" in last) {
      last.tail = tail;
    }
    const rest = last && "object" in last ? part.slice(tail.length) : part;
    for (const text of rest.split(WORDS)) {
      if (text) {
        pieces.push({ key: `${pieces.length}`, text });
      }
    }
  }
  return pieces;
}

function outline(object: VisionObject) {
  if (object.path) {
    return object.path;
  }
  const [x, y, w, h] = object.box ?? [0, 0, 0, 0];
  const r = Math.min(w, h) * 0.12;
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
}

/** The demo's timeline: find each object, then write the answer. */
function useDemo(
  enabled: boolean,
  ref: RefObject<HTMLElement | null>,
  found: number,
  words: number
) {
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [step, setStep] = useState(0);
  const total = found + 1 + words;

  useEffect(() => {
    if (!(enabled && inView) || step >= total) {
      return;
    }
    let delay = WORD_MS;
    if (step === 0) {
      delay = 500;
    } else if (step < found) {
      delay = TRACE_MS;
    } else if (step === found) {
      delay = 1100;
    } else if (step === found + 1) {
      delay = 350;
    }
    const timer = setTimeout(() => setStep((s) => s + 1), delay);
    return () => clearTimeout(timer);
  }, [enabled, inView, step, total, found]);

  let status: VisionStatus = "looking";
  if (step >= total) {
    status = "done";
  } else if (step > found) {
    status = "answering";
  }
  return {
    status,
    traced: Math.min(step, found),
    shown: Math.max(0, step - found - 1),
  };
}

export default function AIVision({
  src = DEMO_SRC,
  alt = "A cutting board seen from above, with vegetables, mushrooms and two eggs",
  width = 1200,
  height = 900,
  objects = DEMO_OBJECTS,
  prompt = DEMO_PROMPT,
  reply = DEMO_REPLY,
  status: statusProp,
  onPick,
  className,
  ref,
  ...props
}: AIVisionProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const uid = useId().replace(UNSAFE_ID, "");
  const reduceMotion = useReducedMotion();
  const pieces = useMemo(() => toPieces(reply, objects), [reply, objects]);
  const isDemo = statusProp === undefined;
  const demo = useDemo(isDemo, rootRef, objects.length, pieces.length);
  const status = statusProp ?? demo.status;
  const traced = isDemo ? demo.traced : objects.length;
  const shown = isDemo ? demo.shown : pieces.length;

  const [boxes, setBoxes] = useState<Record<string, Box>>({});
  const [hovered, setHovered] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  // An answer that was already there on mount has nothing to fly in.
  const [landed, setLanded] = useState<Set<string>>(
    () => new Set(statusProp === "done" ? objects.map((o) => o.id) : [])
  );
  const looking = status === "looking";
  const active = looking ? null : (hovered ?? picked);
  const pickedObject = objects.find((o) => o.id === picked);

  // Outlines come in any shape, so the browser measures them.
  const measure = useCallback((id: string, path: SVGPathElement | null) => {
    if (!path) {
      return;
    }
    const { x, y, width: w, height: h } = path.getBBox();
    setBoxes((all) =>
      all[id]?.x === x &&
      all[id]?.y === y &&
      all[id]?.w === w &&
      all[id]?.h === h
        ? all
        : { ...all, [id]: { x, y, w, h } }
    );
  }, []);

  const land = useCallback((id: string) => {
    setLanded((all) => new Set(all).add(id));
    setFlights((all) => all.filter((f) => f.id !== id));
  }, []);

  /** Sends a cut-out from the photo to its place in the sentence. */
  const launch = useCallback(
    (id: string, thumb: Element) => {
      const root = rootRef.current;
      const from = root?.querySelector(`[data-cutout="${CSS.escape(id)}"]`);
      if (reduceMotion || !(root && from)) {
        land(id);
        return;
      }
      const base = root.getBoundingClientRect();
      const a = from.getBoundingClientRect();
      const b = thumb.getBoundingClientRect();
      setFlights((all) => [
        ...all.filter((f) => f.id !== id),
        {
          id,
          left: a.left - base.left,
          top: a.top - base.top,
          width: a.width,
          height: a.height,
          dx: b.left + b.width / 2 - (a.left + a.width / 2),
          dy: b.top + b.height / 2 - (a.top + a.height / 2),
          scale: Math.min(b.width / a.width, b.height / a.height),
        },
      ]);
    },
    [land, reduceMotion]
  );

  const pick = (object: VisionObject) => {
    const next = picked === object.id ? null : object;
    setPicked(next?.id ?? null);
    onPick?.(next);
  };

  const photo = { src, width, height, uid };

  return (
    <div
      {...props}
      className={cn(
        "relative flex w-full max-w-md flex-col gap-4 text-[15px] text-zinc-900 dark:text-zinc-100",
        className
      )}
      ref={rootRef}
    >
      <div className="flex flex-col items-end gap-2">
        <div
          className="relative w-full overflow-hidden rounded-[22px] bg-zinc-100 ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:ring-white/[0.08]"
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          <svg
            aria-label={alt}
            className="absolute inset-0 size-full"
            role="img"
            viewBox={`0 0 ${width} ${height}`}
          >
            <defs>
              {objects.map((object) => (
                <clipPath id={`${uid}-${object.id}`} key={object.id}>
                  <path
                    d={outline(object)}
                    ref={(el) => measure(object.id, el)}
                  />
                </clipPath>
              ))}
            </defs>
            <image height={height} href={src} width={width} />
            <rect
              className={cn(
                "fill-black transition-opacity duration-300 ease-out",
                looking || active ? "opacity-60" : "opacity-0"
              )}
              height={height}
              width={width}
            />
            {objects.map((object, i) => (
              <Cutout
                key={object.id}
                lifted={active === object.id}
                object={object}
                photo={photo}
                traced={looking && i < traced}
              />
            ))}
          </svg>
          {objects.map((object, i) => {
            const box = boxes[object.id];
            if (!box) {
              return null;
            }
            return (
              <Hotspot
                box={box}
                disabled={looking}
                height={height}
                key={object.id}
                label={object.label}
                labelled={(looking && i < traced) || active === object.id}
                lifted={active === object.id}
                onHover={(on) => setHovered(on ? object.id : null)}
                onPick={() => pick(object)}
                pressed={picked === object.id}
                width={width}
              />
            );
          })}
        </div>
        {prompt ? (
          <p className="max-w-[85%] rounded-[20px] rounded-br-md bg-zinc-100 px-3.5 py-2 text-[14px] leading-snug dark:bg-zinc-800">
            {prompt}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-pretty leading-8">
          {pieces.map((piece, i) => {
            const visible = !looking && i < shown;
            if ("text" in piece) {
              return (
                <span
                  className={cn(
                    "transition-opacity duration-200",
                    visible ? "opacity-100" : "invisible opacity-0"
                  )}
                  key={piece.key}
                >
                  {piece.text}
                </span>
              );
            }
            const { object } = piece;
            return (
              <Mention
                active={active === object.id}
                box={boxes[object.id]}
                key={piece.key}
                landed={landed.has(object.id)}
                object={object}
                onHover={(on) => setHovered(on ? object.id : null)}
                onPick={() => pick(object)}
                onShow={launch}
                photo={photo}
                pressed={picked === object.id}
                tail={piece.tail}
                visible={visible}
              />
            );
          })}
        </p>

        <div className="relative min-h-10 text-[13px] leading-5 sm:min-h-5">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.p
              animate={{ opacity: status === "done" ? 1 : 0 }}
              aria-live="polite"
              className="text-pretty text-zinc-500 dark:text-zinc-400"
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              initial={{ opacity: 0 }}
              key={pickedObject?.id ?? "hint"}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              {pickedObject
                ? (pickedObject.detail ?? pickedObject.label)
                : "Pick anything in the photo to ask about it."}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {flights.map((flight) => {
        const object = objects.find((o) => o.id === flight.id);
        const box = boxes[flight.id];
        return object && box ? (
          <FlyingCutout
            box={box}
            flight={flight}
            key={flight.id}
            object={object}
            onLand={land}
            photo={photo}
          />
        ) : null;
      })}

      <output className="sr-only">
        {looking && traced > 0
          ? "Looking at the photo"
          : status === "done" &&
            pieces
              .map((p) => ("text" in p ? p.text : `${p.object.label}${p.tail}`))
              .join("")}
      </output>
    </div>
  );
}

interface Photo {
  src: string;
  width: number;
  height: number;
  uid: string;
}

/** One object, cut along its outline and drawn over the dimmed photo. */
function Cutout({
  object,
  photo,
  traced,
  lifted,
}: {
  object: VisionObject;
  photo: Photo;
  traced: boolean;
  lifted: boolean;
}) {
  const visible = traced || lifted;
  return (
    <g
      className="origin-center transition-[transform,opacity,filter] duration-300 [transform-box:fill-box] motion-reduce:transition-opacity"
      style={{
        opacity: visible ? 1 : 0,
        transform: lifted ? "translateY(-1.5%) scale(1.07)" : "none",
        filter: lifted ? "drop-shadow(0 18px 18px rgb(0 0 0 / 0.45))" : "none",
        transitionTimingFunction: EASE_OUT_CSS,
      }}
    >
      <path
        className="fill-none stroke-white transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
        d={outline(object)}
        data-cutout={object.id}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={visible ? 0 : 1}
        strokeLinejoin="round"
        strokeWidth={14}
        style={{
          transitionTimingFunction: EASE_IN_OUT_CSS,
          // A hover shows the whole sticker at once; only finding draws it.
          transitionDuration: lifted ? "0ms" : undefined,
        }}
      />
      <image
        clipPath={`url(#${photo.uid}-${object.id})`}
        height={photo.height}
        href={photo.src}
        width={photo.width}
      />
    </g>
  );
}

/** The button over an object, and the name that rises from it. */
function Hotspot({
  box,
  width,
  height,
  label,
  labelled,
  lifted,
  pressed,
  disabled,
  onHover,
  onPick,
}: {
  box: Box;
  width: number;
  height: number;
  label: string;
  labelled: boolean;
  lifted: boolean;
  pressed: boolean;
  disabled: boolean;
  onHover: (on: boolean) => void;
  onPick: () => void;
}) {
  const tall = box.h > box.w * 1.5;
  const percent = (n: number, of: number) => `${(n / of) * 100}%`;
  return (
    <button
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        "absolute flex cursor-pointer justify-center rounded-2xl outline-hidden focus-visible:ring-2 focus-visible:ring-white disabled:cursor-default",
        // Tall things carry their name on the body, the rest on the edge.
        tall ? "items-center" : "items-end"
      )}
      disabled={disabled}
      onBlur={() => onHover(false)}
      onClick={onPick}
      onFocus={() => onHover(true)}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHover(false)}
      style={{
        left: percent(box.x, width),
        top: percent(box.y, height),
        width: percent(box.w, width),
        height: percent(box.h, height),
      }}
      type="button"
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none whitespace-nowrap rounded-full bg-white px-2 py-0.5 font-medium text-[11.5px] text-zinc-900 leading-4 shadow-[0_1px_2px_rgb(0_0_0/0.2),0_4px_12px_rgb(0_0_0/0.25)]",
          "transition-[opacity,scale,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity",
          !tall && "translate-y-1/2",
          labelled ? "scale-100 opacity-100" : "scale-95 opacity-0",
          labelled && !lifted && "delay-300"
        )}
      >
        {label}
      </span>
    </button>
  );
}

/** The cut-out as a small sticker, cropped to its own box. */
function Sticker({
  object,
  photo,
  box,
  className,
}: {
  object: VisionObject;
  photo: Photo;
  box: Box;
  className?: string;
}) {
  const edge = Math.max(box.w, box.h) * 0.07;
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "overflow-visible drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]",
        className
      )}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
    >
      <path
        className="fill-white stroke-white"
        d={outline(object)}
        strokeLinejoin="round"
        strokeWidth={edge}
      />
      <image
        clipPath={`url(#${photo.uid}-${object.id})`}
        height={photo.height}
        href={photo.src}
        width={photo.width}
      />
    </svg>
  );
}

/** An object inside the sentence: its cut-out and its name. */
function Mention({
  object,
  photo,
  box,
  visible,
  landed,
  active,
  pressed,
  tail,
  onShow,
  onHover,
  onPick,
}: {
  object: VisionObject;
  photo: Photo;
  box?: Box;
  /** Punctuation that follows the name. */
  tail: string;
  visible: boolean;
  landed: boolean;
  active: boolean;
  pressed: boolean;
  onShow: (id: string, thumb: Element) => void;
  onHover: (on: boolean) => void;
  onPick: () => void;
}) {
  const slot = useRef<HTMLSpanElement>(null);
  const ready = visible && Boolean(box) && !landed;

  useLayoutEffect(() => {
    if (ready && slot.current) {
      onShow(object.id, slot.current);
    }
  }, [ready, object.id, onShow]);

  return (
    <span
      className={cn(
        "whitespace-nowrap transition-opacity duration-200",
        visible ? "opacity-100" : "invisible opacity-0"
      )}
    >
      <button
        aria-pressed={pressed}
        className={cn(
          "-mx-0.5 cursor-pointer rounded-lg px-1 py-0.5 font-medium leading-6 outline-hidden",
          "transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400/60",
          active && "bg-zinc-100 dark:bg-zinc-800"
        )}
        onBlur={() => onHover(false)}
        onClick={onPick}
        onFocus={() => onHover(true)}
        onPointerEnter={(e) => e.pointerType === "mouse" && onHover(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && onHover(false)}
        type="button"
      >
        <span
          className="mr-1.5 inline-block size-[22px] align-[-6px]"
          ref={slot}
        >
          {box && landed ? (
            <Sticker
              box={box}
              className="block size-full"
              object={object}
              photo={photo}
            />
          ) : null}
        </span>
        {object.label}
      </button>
      {tail}
    </span>
  );
}

interface Flight {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  dx: number;
  dy: number;
  scale: number;
}

/**
 * The cut-out on its way from the photo to the sentence. Sideways and down
 * run on different curves, which bends the path into an arc.
 */
function FlyingCutout({
  object,
  photo,
  box,
  flight,
  onLand,
}: {
  object: VisionObject;
  photo: Photo;
  box: Box;
  flight: Flight;
  onLand: (id: string) => void;
}) {
  const across = useRef<HTMLDivElement>(null);
  const down = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const { dx, dy, scale, id } = flight;
    const timing = { duration: FLIGHT_MS, fill: "both" as const };
    const x = across.current?.animate(
      [{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }],
      { ...timing, easing: EASE_OUT_CSS }
    );
    const y = down.current?.animate(
      [
        { transform: "translateY(0) scale(1)" },
        { transform: "translateY(-14px) scale(1.08)", offset: 0.22 },
        { transform: `translateY(${dy}px) scale(${scale})` },
      ],
      { ...timing, easing: "cubic-bezier(0.5, 0, 0.2, 1)" }
    );
    y?.finished.then(() => onLand(id)).catch(() => undefined);
    return () => {
      x?.cancel();
      y?.cancel();
    };
  }, [flight, onLand]);

  return (
    <div
      className="pointer-events-none absolute z-10"
      ref={across}
      style={{
        left: flight.left,
        top: flight.top,
        width: flight.width,
        height: flight.height,
      }}
    >
      <div className="size-full" ref={down}>
        <Sticker
          box={box}
          className="size-full"
          object={object}
          photo={photo}
        />
      </div>
    </div>
  );
}
