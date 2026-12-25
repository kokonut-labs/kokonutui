"use client";

/**
 * @author: @dorianbaffier
 * @description: Lenticular Card
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface LenticularFrame {
  /** Served with CORS so WebGL can read it. */
  src: string;
  title: string;
  detail?: string;
}

export interface LenticularCardProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Two to five pictures, printed under the same ribs. */
  frames?: LenticularFrame[];
  /** The picture showing when the card lies flat. Defaults to the middle one. */
  defaultFrame?: number;
  /** Rib width in px. Wider ribs look more like an old postcard. */
  rib?: number;
  className?: string;
}

const MAX_FRAMES = 5;
// How far the card turns, in degrees, and how far it leans up and down.
const TURN = 24;
const LEAN = 12;
// Prints are this much larger than the card, so they have room to shift.
const ROOM = 1.1;
const INTRO_MS = 2600;

const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vUv;
out vec4 o;
uniform sampler2DArray uPrints;
uniform vec2 uSize;
uniform float uRib;
uniform float uCount;
uniform float uView;
uniform vec2 uTilt;
uniform float uReady;

vec3 print(float frame, vec2 uv, float shift) {
  vec2 p = (uv - 0.5) / ${ROOM.toFixed(2)} + 0.5;
  p.x += shift;
  return texture(uPrints, vec3(p, frame)).rgb;
}

void main() {
  float x = vUv.x * uSize.x;
  float lens = floor(x / uRib);
  // Where we are across one rib, from -1 to 1.
  float s = fract(x / uRib) * 2.0 - 1.0;
  float mid = (lens + 0.5) * uRib / uSize.x;

  // You see each rib from a slightly different angle, so the change sweeps
  // across the card instead of happening everywhere at once.
  float view = uView + (mid - 0.5) * 0.5 + (vUv.y - 0.5) * 0.07;
  view = clamp(view, 0.0, uCount - 1.0);
  float base = min(floor(view), uCount - 2.0);
  // Between two pictures a rib shows a slice of both.
  float t = view - base;
  float blend = smoothstep(0.36, 0.64, t + s * 0.13);
  float ghost = 1.0 - abs(blend * 2.0 - 1.0);

  // A rib magnifies the strip under it, which is why the picture breaks into
  // columns. Only part of the way, so small words stay readable.
  vec2 uv = vec2(mix(vUv.x, mid + s * uRib * 0.18 / uSize.x, 0.45), vUv.y);
  float off = uRib / uSize.x * (0.1 + ghost * 0.9);
  float shiftA = (t) * 0.045;
  float shiftB = (t - 1.0) * 0.045;
  vec3 a = vec3(
    print(base, uv + vec2(off, 0.0), shiftA).r,
    print(base, uv, shiftA).g,
    print(base, uv - vec2(off, 0.0), shiftA).b);
  vec3 b = vec3(
    print(base + 1.0, uv + vec2(off, 0.0), shiftB).r,
    print(base + 1.0, uv, shiftB).g,
    print(base + 1.0, uv - vec2(off, 0.0), shiftB).b);
  vec3 col = mix(a, b, blend);
  // Printed plastic is a little milky while it turns.
  col = mix(col, vec3(dot(col, vec3(0.33))) * 0.9 + 0.1, ghost * 0.16);

  // The ribs are half cylinders. Each has its own bright line, and together
  // they smear a lamp into a tall band that slides across as you tilt.
  vec3 n = normalize(vec3(s * 0.62, 0.0, 1.0));
  vec3 eye = normalize(vec3((0.5 - vUv.x) * 0.5, (vUv.y - 0.5) * 0.6, 1.6));
  vec3 lamp = normalize(vec3(-0.35 - uTilt.x * 1.5, 0.55 + uTilt.y * 1.1, 1.1));
  vec3 h = normalize(eye + lamp);
  float along = exp(-pow((h.y - n.y) * 3.4, 2.0));
  float across = pow(max(dot(normalize(vec3(h.x, 0.0, h.z)), n), 0.0), 220.0);
  float band = exp(-pow((vUv.x - 0.5 + uTilt.x * 0.95 - (vUv.y - 0.5) * 0.16) * 3.3, 2.0));
  col += vec3(1.0, 0.99, 0.96) * across * along * (0.08 + 0.42 * band);
  // Grooves between ribs sit in shade.
  float groove = smoothstep(0.72, 1.0, abs(s));
  col *= 1.0 - groove * 0.2;
  col += band * 0.035;

  o = vec4(col, 1.0) * uReady;
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

interface PrintOptions {
  image: HTMLImageElement | null;
  frame: LenticularFrame;
  width: number;
  height: number;
  scale: number;
  family: string;
}

/**
 * One picture as it goes under the ribs. The words are part of the print, so
 * they turn with the picture.
 */
function makePrint({
  image,
  frame,
  width,
  height,
  scale,
  family,
}: PrintOptions) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }
  ctx.scale(scale, scale);
  ctx.fillStyle = "#27272a";
  ctx.fillRect(0, 0, width, height);
  if (image) {
    const fit = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight
    );
    const w = image.naturalWidth * fit;
    const h = image.naturalHeight * fit;
    ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  }
  const shade = ctx.createLinearGradient(0, height * 0.5, 0, height);
  shade.addColorStop(0, "rgba(0, 0, 0, 0)");
  shade.addColorStop(0.6, "rgba(0, 0, 0, 0.38)");
  shade.addColorStop(1, "rgba(0, 0, 0, 0.72)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, height * 0.5, width, height * 0.5);
  const left = width * 0.115;
  const big = width * 0.135;
  const small = Math.max(14, width * 0.052);
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "alphabetic";
  ctx.font = `500 ${small}px ${family}`;
  if (frame.detail) {
    ctx.fillText(frame.detail, left, height * 0.895);
  }
  ctx.letterSpacing = `${-big * 0.035}px`;
  ctx.font = `600 ${big}px ${family}`;
  ctx.fillText(
    frame.title,
    left - big * 0.04,
    height * 0.895 - (frame.detail ? small * 1.65 : 0)
  );
  return canvas;
}

interface Pose {
  /** Which picture faces you, 0 to count - 1, fractions in between. */
  view: number;
  /** Lean up and down, -1 to 1. */
  lean: number;
}

interface Card {
  aim: (pose: Partial<Pose>) => void;
  destroy: () => void;
}

interface CardOptions {
  root: HTMLElement;
  body: HTMLElement;
  shadow: HTMLElement;
  marker: HTMLElement;
  canvas: HTMLCanvasElement;
  frames: LenticularFrame[];
  first: number;
  rib: number;
  onFrame: (frame: number) => void;
}

/** Calls back when the window moves to a screen with another pixel ratio. */
function watchPixelRatio(onChange: () => void) {
  let query: MediaQueryList | null = null;
  const changed = () => {
    watch();
    onChange();
  };
  const watch = () => {
    query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    query.addEventListener("change", changed, { once: true });
  };
  watch();
  return () => query?.removeEventListener("change", changed);
}

function createCard(options: CardOptions): Card | null {
  const { root, body, shadow, marker, canvas, frames, first, rib, onFrame } =
    options;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false });
  if (!gl) {
    return null;
  }
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!(vertex && fragment && program)) {
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook.
  gl.useProgram(program);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const loc = {
    size: at("uSize"),
    rib: at("uRib"),
    view: at("uView"),
    tilt: at("uTilt"),
    ready: at("uReady"),
  };
  gl.uniform1f(at("uCount"), frames.length);

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const last = frames.length - 1;
  const now: Pose = { view: first, lean: 0 };
  const to: Pose = { view: first, lean: 0 };
  const speed: Pose = { view: 0, lean: 0 };
  let images: (HTMLImageElement | null)[] = [];
  let prints: WebGLTexture | null = null;
  let ready = 0;
  let intro = still ? -1 : 0;
  let raf = 0;
  let before = 0;
  let onScreen = false;
  let gone = false;
  let shown = first;

  const paint = () => {
    const side = last > 0 ? (now.view / last) * 2 - 1 : 0;
    // Flat for the picture it started on would hide the turn at the ends, so
    // the middle of the range is flat.
    const turn = still ? 0 : side * TURN;
    const lean = still ? 0 : now.lean * LEAN;
    body.style.transform = `rotateX(${lean.toFixed(2)}deg) rotateY(${turn.toFixed(2)}deg)`;
    shadow.style.transform = `translate(${(-side * 14).toFixed(1)}px, ${(18 + now.lean * 8).toFixed(1)}px)`;
    marker.style.transform = `translateX(${(Math.min(last, Math.max(0, now.view)) * 100).toFixed(1)}%)`;
    gl.uniform1f(loc.view, now.view);
    gl.uniform2f(loc.tilt, side * 0.42, now.lean * 0.2);
    gl.uniform1f(loc.ready, ready);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const near = Math.round(Math.min(last, Math.max(0, now.view)));
    if (near !== shown) {
      shown = near;
      onFrame(near);
    }
  };

  /** Shows it can turn: once to each side, then back to where it rests. */
  const playIntro = (dt: number) => {
    intro += dt * 1000;
    const t = Math.min(1, intro / INTRO_MS);
    const swing = Math.sin(t * Math.PI * 2) * (1 - t * 0.25);
    to.view = first + swing * (last / 2) * 1.05;
    if (t === 1) {
      intro = -1;
      to.view = first;
    }
  };

  const frame = (time: number) => {
    raf = 0;
    const dt = Math.min((time - (before || time - 16)) / 1000, 1 / 24);
    before = time;
    if (intro >= 0 && prints) {
      playIntro(dt);
    }
    for (const key of ["view", "lean"] as const) {
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        speed[key] +=
          ((to[key] - now[key]) * 120 - speed[key] * 17) * (dt / steps);
        now[key] += speed[key] * (dt / steps);
      }
    }
    if (prints) {
      ready = Math.min(1, ready + dt * 3.5);
    }
    paint();
    const busy =
      Math.abs(to.view - now.view) + Math.abs(to.lean - now.lean) > 0.0008 ||
      Math.abs(speed.view) + Math.abs(speed.lean) > 0.002 ||
      intro >= 0 ||
      (prints && ready < 1);
    if (busy && onScreen) {
      raf = requestAnimationFrame(frame);
    } else {
      before = 0;
    }
  };
  const wake = () => {
    if (still) {
      Object.assign(now, to);
      ready = prints ? 1 : 0;
      paint();
    } else if (!raf && onScreen) {
      raf = requestAnimationFrame(frame);
    }
  };

  const reprint = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (gone || w < 2 || images.length === 0) {
      return;
    }
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const family = getComputedStyle(root).fontFamily;
    if (prints) {
      gl.deleteTexture(prints);
    }
    prints = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, prints);
    const [pw, ph] = [Math.round(w * scale), Math.round(h * scale)];
    gl.texStorage3D(
      gl.TEXTURE_2D_ARRAY,
      Math.floor(Math.log2(Math.max(pw, ph))) + 1,
      gl.RGBA8,
      pw,
      ph,
      frames.length
    );
    frames.forEach((item, i) => {
      const print = makePrint({
        image: images[i],
        frame: item,
        width: pw / scale,
        height: ph / scale,
        scale,
        family,
      });
      gl.texSubImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        0,
        0,
        i,
        pw,
        ph,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        print
      );
    });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(
      gl.TEXTURE_2D_ARRAY,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR
    );
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    wake();
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w < 2 || h < 2) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(loc.size, canvas.width, canvas.height);
    // Whole pixels per rib, or the ribs beat against the screen.
    gl.uniform1f(loc.rib, Math.max(3, Math.round(rib * dpr)));
    reprint();
    paint();
  };

  Promise.all([
    ...frames.map((item) => loadImage(item.src).catch(() => null)),
    document.fonts?.ready,
  ]).then((loaded) => {
    images = loaded.slice(0, frames.length) as (HTMLImageElement | null)[];
    reprint();
  });

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const unwatchRatio = watchPixelRatio(resize);
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) {
      wake();
    }
  });
  intersection.observe(root);

  return {
    aim: (pose) => {
      intro = -1;
      Object.assign(to, pose);
      wake();
    },
    destroy: () => {
      gone = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      unwatchRatio();
      intersection.disconnect();
      if (prints) {
        gl.deleteTexture(prints);
      }
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
}

const JAPAN: LenticularFrame[] = [
  {
    src: "https://images.unsplash.com/photo-1478436127897-769e1b3f0f36?w=900&h=1200&q=80&auto=format&fit=crop",
    title: "Kyoto",
    detail: "Days 1 to 4",
  },
  {
    src: "https://images.unsplash.com/photo-1490806843957-31f4c9a91c65?w=900&h=1200&q=80&auto=format&fit=crop",
    title: "Mt. Fuji",
    detail: "Days 5 and 6",
  },
  {
    src: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=900&h=1200&q=80&auto=format&fit=crop",
    title: "Tokyo",
    detail: "Days 7 to 10",
  },
];

export default function LenticularCard({
  frames: given = JAPAN,
  defaultFrame,
  rib = 4,
  className,
  ref,
  ...props
}: LenticularCardProps) {
  const frames = given.slice(0, MAX_FRAMES);
  const first = defaultFrame ?? Math.floor((frames.length - 1) / 2);
  const [current, setCurrent] = useState(first);
  // No WebGL2: one picture at a time, without the turn.
  const [flat, setFlat] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const bodyRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<Card | null>(null);
  const framesRef = useRef(frames);
  const drag = useRef<{ x: number; view: number } | null>(null);
  framesRef.current = frames;
  const last = frames.length - 1;
  const key = frames
    .map((frame) => `${frame.src}\n${frame.title}\n${frame.detail ?? ""}`)
    .join("\n");

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands in for the frames, which are often a new array on every render.
  useEffect(() => {
    const [root, body, shadow, marker, canvas] = [
      rootRef.current,
      bodyRef.current,
      shadowRef.current,
      markerRef.current,
      canvasRef.current,
    ];
    if (!(root && body && shadow && marker && canvas)) {
      return;
    }
    const card = createCard({
      root,
      body,
      shadow,
      marker,
      canvas,
      frames: framesRef.current,
      first,
      rib,
      onFrame: setCurrent,
    });
    cardRef.current = card;
    setFlat(!card);
    setCurrent(first);
    return () => {
      cardRef.current = null;
      card?.destroy();
    };
  }, [key, first, rib]);

  const place = (event: ReactPointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) / box.width,
      y: (event.clientY - box.top) / box.height,
      width: box.width,
    };
  };
  const onMove = (event: ReactPointerEvent<HTMLElement>) => {
    const { x, y, width } = place(event);
    if (event.pointerType === "mouse") {
      // The card turns to face the cursor.
      const span = Math.min(1, Math.max(0, (x - 0.08) / 0.84));
      cardRef.current?.aim({ view: span * last, lean: 1 - y * 2 });
    } else if (drag.current) {
      const moved = (event.clientX - drag.current.x) / width;
      const view = drag.current.view + moved * last * 1.3;
      cardRef.current?.aim({
        view: Math.min(last + 0.2, Math.max(-0.2, view)),
      });
    }
  };
  const rest = () => {
    drag.current = null;
    cardRef.current?.aim({ view: current, lean: 0 });
  };
  const show = (index: number) => {
    if (flat) {
      setCurrent(index);
    }
    cardRef.current?.aim({ view: index, lean: 0 });
  };
  const picture = flat ? frames[current] : undefined;

  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (by) {
      event.preventDefault();
      const next = Math.min(last, Math.max(0, current + by));
      show(next);
      rootRef.current
        ?.querySelectorAll<HTMLButtonElement>("[role=radio]")
        [next]?.focus();
    }
  };

  return (
    <div
      {...props}
      className={cn(
        "flex w-full max-w-[19rem] select-none flex-col items-center gap-9",
        className
      )}
      ref={rootRef}
    >
      <div
        className="relative w-full touch-pan-y [perspective:900px]"
        onPointerCancel={rest}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, view: current };
          }
        }}
        onPointerLeave={rest}
        onPointerMove={onMove}
        onPointerUp={(event) => {
          if (event.pointerType !== "mouse") {
            rest();
          }
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-[26px] bg-black/30 blur-2xl dark:bg-black/70"
          ref={shadowRef}
        />
        <div
          className="relative aspect-[3/4] w-full overflow-hidden rounded-[22px] bg-zinc-200 will-change-transform dark:bg-zinc-800"
          ref={bodyRef}
        >
          <canvas
            aria-label={frames.map((frame) => frame.title).join(", ")}
            className="size-full"
            ref={canvasRef}
            role="img"
          />
          {picture ? (
            <div aria-hidden="true" className="absolute inset-0">
              {/* biome-ignore lint/performance/noImgElement: the canvas's stand-in, from the same URL it would have loaded. */}
              <img
                alt=""
                className="size-full object-cover"
                height={1200}
                src={picture.src}
                width={900}
              />
              <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-5 pt-12 pb-5 text-white">
                <span className="block font-semibold text-xl">
                  {picture.title}
                </span>
                <span className="block text-white/80 text-xs">
                  {picture.detail}
                </span>
              </p>
            </div>
          ) : null}
          {/* The cut edge of the plastic. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[22px] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),inset_0_0_0_1px_rgba(255,255,255,0.18),inset_0_-1px_0_rgba(0,0,0,0.3)]"
          />
        </div>
      </div>

      <div
        aria-label="Picture"
        className="relative grid w-full auto-cols-fr grid-flow-col rounded-full bg-zinc-100 p-1 dark:bg-zinc-900"
        onKeyDown={onKeyDown}
        role="radiogroup"
      >
        {/* Follows the tilt, so it slides as the card turns. */}
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-1 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.12)] dark:bg-zinc-700"
          ref={markerRef}
          style={{
            width: `calc((100% - 0.5rem) / ${frames.length})`,
            transform: `translateX(${(flat ? current : first) * 100}%)`,
          }}
        />
        {frames.map((frame, index) => (
          // biome-ignore lint/a11y/useSemanticElements: a button that turns the card, one of a set.
          <button
            aria-checked={index === current}
            className={cn(
              "relative h-9 truncate rounded-full px-2 font-medium text-[13px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-blue-500",
              index === current
                ? "text-zinc-900 dark:text-zinc-50"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            )}
            key={frame.title}
            onClick={() => show(index)}
            role="radio"
            tabIndex={index === current ? 0 : -1}
            title={frame.title}
            type="button"
          >
            {frame.title}
          </button>
        ))}
      </div>
    </div>
  );
}
