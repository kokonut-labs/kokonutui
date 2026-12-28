"use client";

/**
 * @author: @dorianbaffier
 * @description: Signature Pad
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Undo2, X } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

// The pen tip trails the pointer on a spring, which irons out the jitter of
// a hand on a trackpad and gives strokes the swing of real ink. Units are
// px and seconds; the simulation runs at a fixed step.
const STEP = 1 / 240;
const TIP_STIFFNESS = 2600;
const TIP_DAMPING = 78;
// Line width follows speed, like a nib: slow is heavy, fast is light.
const MAX_WIDTH = 3.6;
const MIN_WIDTH = 1.1;
const SPEED_FOR_MIN = 1800;
const WIDTH_EASE = 0.08;
// A new point is laid down once the tip has moved this far.
const MIN_GAP = 0.6;
// Strokes start and end thin, over this many points.
const TAPER = 7;
const CLEAR_MS = 420;
// Ballpoint blue. In dark mode the canvas is inverted and hue-rotated, which
// keeps it blue and makes it light.
const INK = "#1e3a8a";

// Typed names. The letters are the Hershey "Script Simplex" set: single pen
// strokes, so a name can be written rather than just shown. Each entry is the
// letter's width, then its strokes, two characters per point (x + 50, y + 48).
// The Hershey Fonts were originally created by Dr. A. V. Hershey while working
// at the U.S. National Bureau of Standards.
const LETTERS: Record<string, [width: number, strokes: string]> = {
  A: [18, "2F4E7B:>>7A1AF@C>@<>9<7<6=6?7A9C<E?FDF"],
  B: [
    22,
    "?3@4@7?;>>=@;C9E7F6F5E5B6=7:88:5<3>2A1D1F2G4G6F8E9C:@; ?;@;C<D=E?EBDDCEAF>F<E;C",
  ],
  C: [20, ">7>8?9A9C8D6D4C2A1>1;29477695=5A6D7E9F;F>E@CAA"],
  D: [
    24,
    "?1=2<4;8:>9A8C6E4F2F1E1C2B4B6C8E;F>FAECCE?F:F6E3D2B1?1=3=5>8@;B=E?G@",
  ],
  E: [20, "@5@6A7C7D6D4C2@1<192848799::=;:;7<6=5?5B6D7E:F=F@EBCCA"],
  F: [20, "<7:7867482;1>1B2E2G1 B2@9>?<C:E8F6F4E3C3A4@6@8A ;;D;"],
  G: [24, "2F4E8A;<<9=5=2<1;1:29497:9<:@:C9D8E6E<DACCAE>F:F7E5C4A4?"],
  H: [
    24,
    "987765647291:1<2=4=6<::@8D6F4F3E3C 9=B:D9G7I5J3J2I1H1F3D7B=ABAEBFCFEEFDHA",
  ],
  I: [16, "@A>?<<;::7:4;2<1>1?2@4@7?<=A<C:E8F6F4E3C3A4@6@8A"],
  J: [14, "<I:F8A7;7582:1<1=2>5>8==:F8L7O6Q4R3Q3O4L6I8G;E?C"],
  K: [
    24,
    "987765647291:1<2=4=6<::@8D6F4F3E3C J4J2I1H1F2D4B7@9>:<: >:?<?C@EAFBFDEEDGA",
  ],
  L: [20, "6=8=<<?:A8B6B3A1?1>2=4<9;>:A9C7E5F3F2E2C3B5B7C:E=F?FBEDC"],
  M: [
    30,
    "78574544527181:2;4;6:;9?7F 9?<7>3?2A1B1D2E4E6D;C?AF C?F7H3I2K1L1N2O4O6N;LBLEMFNFPEQDSA",
  ],
  N: [22, "78574544527181:2;4;6:;9?7F 9?<7>3?2A1C1E2F4F6E;CBCEDFEFGEHDJA"],
  O: [22, ">1;29477695=5A6D7E9F;F>E@CB@C>D:D6C3B2@1>1<3<6=9?<A>D@FA"],
  P: [26, "?3@4@7?;>>=@;C9E7F6F5E5B6=7:88:5<3>2A1F1H2I3J5J8I:H;F<C<A;@:"],
  Q: [24, "?7>9=:;;9;898794;2>1A1C2D4D8C;A>=B:D8E5F3F2E2C3B5B7C:E=F@FCEEC"],
  R: [
    26,
    "?3@4@7?;>>=@;C9E7F6F5E5B6=7:88:5<3>2A1E1G2H3I5I8H:G;E<B<?;@<A>ACBEDFFEGDIA",
  ],
  S: [20, "2F4E6C9?;<=8>5>2=1<1;2:4:6;8=:@<B>C@CBBDAE>F:F7E5C4A4?"],
  T: [18, "<7:7867482;1>1B2E2G1 B2@9>?<C:E8F6F4E3C3A4@6@8A"],
  U: [22, "78574544527181:2;4;6::9=8A8C9E;F=F?E@DB@E8G1 E8D<CBCEDFEFGEHDJA"],
  V: [22, "78574544527181:2;4;6::9=8A8D9F;F=E@BB?D;E8F4F2E1D1C2B4B6C9E;G<"],
  W: [26, "78574544527181:2;4;7:F D1:F D1BF P1N2K5H9E?BF"],
  X: [
    24,
    ":787767482:1<1>2?4?7=@=C>E@FBFDEECEAD@B@ I4I2H1F1D2B4@7<@:C8E6F4F3E3C",
  ],
  Y: [
    22,
    "78574544527181:2;4;6::9=8A8C9E:F<F>E@CB@C>E8 G1E8BB@H>M<Q:R9Q9O:L<I?FBDGA",
  ],
  Z: [
    22,
    "?7>9=:;;9;898794;2>1A1C2D4D8C;A?>B:E8F5F4E4C5B8B:C;D<F<I;L:N8Q6R5Q5O6L8I;F>DDA",
  ],
  a: [20, ";@:>8=6=4>3?2A2C3E5F7F9E:C<=;B;E<F=F?E@DBA"],
  b: [18, "2A4>79879492816254483?3E4F5F7E9C:@:=;A<B>B@A"],
  c: [12, "9?9>8=6=4>3?2A2C3E5F8F;D=A"],
  d: [20, ";@:>8=6=4>3?2A2C3E5F7F9E:C@1 <=;B;E<F=F?E@DBA"],
  e: [12, "3D5C6B7@7>6=5=3>2@2C3E5F7F9E:D<A"],
  f: [10, "2A6<8997:4:29172644<1E.L-O-Q.R0Q1N2E3F5F7E8D:A"],
  g: [18, ";@:>8=6=4>3?2A2C3E5F7F9E:D <=:D6O5Q3R2Q2O3L6I9G;F>DAA"],
  h: [20, "2A4>79879492816254483>2F 2F3C4A6>8=:=;>;@:C:E;F<F>E?DAA"],
  i: [10, "5859696858 2A4=2C2E3F4F6E7D9A"],
  j: [10, "5859696858 2A4=.O-Q+R*Q*O+L.I1G3F6D9A"],
  k: [18, "2A4>79879492816254483>2F 2F3C4A6>8=:=;>;@9A6A 6A8B9E:F;F=E>D@A"],
  l: [10, "2A4>79879492816254483?3E4F5F7E8D:A"],
  m: [24, "2A4>6=7>7?6C5F 6C7A9>;===>>>?=C<F =C>A@>B=D=E>E@DCDEEFFFHEIDKA"],
  n: [20, "2A4>6=7>7?6C5F 6C7A9>;===>>>@=C=E>F?FAEBDDA"],
  o: [16, "8=6=4>3?2A2C3E5F7F9E:D;B;@:>8=7>7@8B:C=C?B@A"],
  p: [16, "2A4>5<4@.R 4@5>7=9=;><@<B;D:E8F 4E6F9F<E>DAA"],
  q: [18, ";@:>8=6=4>3?2A2C3E5F7F9E <=;@9E6L5O5Q6R8Q9N9G;F>DAA"],
  r: [16, "2A4>5<5>8>9?9A8D8E9F:F<E=D?A"],
  s: [14, "2A4>5<5>7A8C8E6F 2E4F8F:E;D=A"],
  t: [12, "2A4>6: 913C3E4F6F8E9D;A 39:9"],
  u: [18, "2A4=2C2E3F5F7E9C;@ <=:C:E;F<F>E?DAA"],
  v: [18, "2A4=3B3E4F5F8E:C;@;= ;=<A=B?BAA"],
  w: [24, "5=3?2B2D3F5F7E9C ;=9C9E:F<F>E@CA@A= A=BACBEBGA"],
  x: [16, "2A4>6=8=9>9E:F=F@DBA ?>>=<=;>7E6F4F3E"],
  y: [18, "2A4=2C2E3F5F7E9C;@ <=6O5Q3R2Q2O3L6I9G;F>DAA"],
  z: [16, "2A4>6=8=:?:A9C7E4F6G7I7L6O5Q3R2Q2O3L6I9G=D@A"],
  "-": [26, "6=H="],
  ".": [8, "6A5B6C7B6A"],
  "'": [4, "484<"],
};
const LOWERCASE = /[a-z]/;
const ACCENTS = /[\u0300-\u036f]/g;
/** Letter units: where the baseline sits, and how wide a space is. */
const LETTER_BASELINE = 22;
const SPACE_WIDTH = 9;
const MAX_LETTER_SCALE = 2.3;
/** How far the line to sign on is from the bottom of the paper, in px. */
const LINE_BOTTOM = 52;
const PAPER_INSET = 28;
/** A name is written at this speed (px/s), or faster to be done in WRITE_MS. */
const WRITE_SPEED = 620;
const WRITE_MS = 1500;
const FALLBACK_FONT = '"Snell Roundhand", "Brush Script MT", cursive';

interface Point {
  x: number;
  y: number;
  w: number;
}

type Stroke = Point[];

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Width at point i of a stroke, thinned at both ends. */
function taperedWidth(stroke: Stroke, i: number, open: boolean) {
  const n = stroke.length;
  const start = Math.min(1, (i + 1) / TAPER);
  const end = open ? 1 : Math.min(1, (n - i) / TAPER);
  return stroke[i].w * (0.35 + 0.65 * Math.min(start, end));
}

/** Adds a quad to the path, wound the same way as `arc`, so one fill unions them. */
function quad(ctx: CanvasRenderingContext2D, pts: number[]) {
  let area = 0;
  for (let k = 0; k < 8; k += 2) {
    const j = (k + 2) % 8;
    area += pts[k] * pts[j + 1] - pts[j] * pts[k + 1];
  }
  const order = area >= 0 ? [0, 2, 4, 6] : [6, 4, 2, 0];
  ctx.moveTo(pts[order[0]], pts[order[0] + 1]);
  for (let k = 1; k < 4; k++) {
    ctx.lineTo(pts[order[k]], pts[order[k] + 1]);
  }
  ctx.closePath();
}

/**
 * Draws points [from, to) of a stroke as rounded segments, filled as one
 * shape so the joins don't show seams.
 */
function paint(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  from: number,
  to: number,
  open: boolean
) {
  ctx.beginPath();
  for (let i = Math.max(from, 0); i < to; i++) {
    const p = stroke[i];
    // A lone dot gets a little more ink than a taper would give it.
    const w =
      stroke.length === 1 && !open ? p.w * 0.8 : taperedWidth(stroke, i, open);
    if (i > 0) {
      const q = stroke[i - 1];
      const qw = taperedWidth(stroke, i - 1, open);
      const dx = p.x - q.x;
      const dy = p.y - q.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      quad(ctx, [
        q.x + (nx * qw) / 2,
        q.y + (ny * qw) / 2,
        p.x + (nx * w) / 2,
        p.y + (ny * w) / 2,
        p.x - (nx * w) / 2,
        p.y - (ny * w) / 2,
        q.x - (nx * qw) / 2,
        q.y - (ny * qw) / 2,
      ]);
    }
    ctx.moveTo(p.x + w / 2, p.y);
    ctx.arc(p.x, p.y, w / 2, 0, Math.PI * 2);
  }
  ctx.fill();
}

interface TypedName {
  strokes: Stroke[];
  /** Points in all strokes. */
  total: number;
  /** Set when a letter has no strokes (a name in Hangul, say): shown as text. */
  text: string | null;
}

const plain = (name: string) => name.normalize("NFD").replace(ACCENTS, "");

/** Rounds a letter's corner points into a curve, one point per px or so. */
function curve(points: number[][]) {
  const out: number[][] = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const steps = Math.max(
      2,
      Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.2)
    );
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const at = (axis: number) =>
        0.5 *
        (2 * p1[axis] +
          (p2[axis] - p0[axis]) * t +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t +
          (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  return out;
}

/** Letters in their own units, each lowercase one starting where the last ended. */
function setLetters(name: string) {
  const strokes: number[][][] = [];
  let x = 0;
  for (const char of name) {
    const letter = LETTERS[char];
    if (!letter) {
      x += SPACE_WIDTH;
      continue;
    }
    const [width, data] = letter;
    let exit = 0;
    for (const code of data.split(" ")) {
      const points: number[][] = [];
      for (let i = 0; i < code.length; i += 2) {
        const px = code.charCodeAt(i) - 50;
        const py = code.charCodeAt(i + 1) - 48;
        points.push([x + px, py]);
        if (py >= 16 && py <= 18) {
          exit = Math.max(exit, px);
        }
      }
      strokes.push(points);
    }
    x += LOWERCASE.test(char) ? exit : width;
  }
  return strokes;
}

/** Lays a name on the line, shrunk to fit, with heavier ink on the way down. */
function writeName(
  name: string,
  size: { width: number; height: number }
): TypedName {
  const text = plain(name.trimStart());
  const missing = [...text].some((char) => !(LETTERS[char] || char === " "));
  if (missing || !text.trim()) {
    return { strokes: [], total: 0, text: missing ? name.trim() : null };
  }
  const letters = setLetters(text);
  const xs = letters.flat().map((point) => point[0]);
  const left = Math.min(...xs);
  const scale = Math.min(
    MAX_LETTER_SCALE,
    (size.width - PAPER_INSET * 2 - 8) / Math.max(Math.max(...xs) - left, 1)
  );
  const originY = size.height - LINE_BOTTOM - 5 - LETTER_BASELINE * scale;
  const heavy = 1.1 + scale * 0.95;
  let total = 0;
  const strokes = letters.map((letter) => {
    const points = curve(
      letter.map(([x, y]) => [
        PAPER_INSET + 4 + (x - left) * scale,
        originY + y * scale,
      ])
    );
    let w = heavy * 0.7;
    total += points.length;
    return points.map(([x, y], i) => {
      const [px, py] = points[Math.max(i - 1, 0)];
      const down = (y - py) / (Math.hypot(x - px, y - py) || 1);
      w += (heavy * (0.62 + 0.38 * down) - w) * 0.22;
      return { x, y, w };
    });
  });
  return { strokes, total, text: null };
}

/** How many leading letters two names share. */
function sharedStart(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) {
    i++;
  }
  return a.slice(0, i);
}

function escapeXml(text: string) {
  return text.replace(/[<>&"]/g, (char) => `&#${char.charCodeAt(0)};`);
}

/** The signature as standalone SVG, one filled outline per stroke. */
function toSvg(strokes: Stroke[], width: number, height: number) {
  const paths = strokes
    .map((stroke) => {
      if (stroke.length === 1) {
        const [p] = stroke;
        return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(p.w * 0.4).toFixed(2)}"/>`;
      }
      const left: string[] = [];
      const right: string[] = [];
      for (let i = 0; i < stroke.length; i++) {
        const p = stroke[i];
        const q = stroke[Math.max(i - 1, 0)];
        const r = stroke[Math.min(i + 1, stroke.length - 1)];
        const dx = r.x - q.x;
        const dy = r.y - q.y;
        const len = Math.hypot(dx, dy) || 1;
        const w = taperedWidth(stroke, i, false) / 2;
        left.push(
          `${(p.x - (dy / len) * w).toFixed(1)} ${(p.y + (dx / len) * w).toFixed(1)}`
        );
        right.push(
          `${(p.x + (dy / len) * w).toFixed(1)} ${(p.y - (dx / len) * w).toFixed(1)}`
        );
      }
      return `<path d="M${left.join("L")}L${right.reverse().join("L")}Z"/>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}" fill="${INK}">${paths}</svg>`;
}

type Mode = "draw" | "type";

export interface Signature {
  svg: string;
  /** The typed name, or null for a drawn signature. */
  name: string | null;
  signedAt: Date;
}

export interface SignaturePadProps
  extends Omit<ComponentProps<"div">, "children" | "onKeyDown" | "onChange"> {
  /** Called when the signature changes, with it as SVG, or null once it's empty. */
  onChange?: (svg: string | null) => void;
  /** Called when Sign is pressed. */
  onSign?: (signature: Signature) => void;
  /** Whether it opens on the pen or on the keyboard. */
  defaultMode?: Mode;
  /** A name to start from, e.g. the account's. It's written once it's in view. */
  defaultName?: string;
  /** Accessible name of the drawing area. */
  label?: string;
  className?: string;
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

const SIGNED_AT = new Intl.DateTimeFormat("en", {
  dateStyle: "long",
  timeStyle: "short",
});

const iconButton =
  "flex size-8 items-center justify-center rounded-full text-zinc-500 outline-none transition-[color,background-color,opacity] duration-150 ease-out hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/30 disabled:pointer-events-none disabled:opacity-35 dark:text-zinc-400 dark:focus-visible:ring-white/35 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

function ModeSwitch({
  mode,
  disabled,
  onSwitch,
}: {
  mode: Mode;
  disabled: boolean;
  onSwitch: (mode: Mode) => void;
}) {
  return (
    <fieldset
      aria-label="How to sign"
      className="relative flex rounded-full bg-zinc-100 p-0.5 disabled:opacity-50 dark:bg-zinc-800"
      disabled={disabled}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0.5 left-0.5 w-[72px] rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.08)] transition-[translate] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-zinc-600 dark:shadow-none",
          mode === "type" && "translate-x-full"
        )}
      />
      {(["draw", "type"] as const).map((option) => (
        <button
          aria-pressed={mode === option}
          className={cn(
            "relative h-8 w-[72px] rounded-full font-medium text-sm outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/35",
            mode === option
              ? "text-zinc-900 dark:text-zinc-50"
              : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          )}
          key={option}
          onClick={() => onSwitch(option)}
          type="button"
        >
          {option === "draw" ? "Draw" : "Type"}
        </button>
      ))}
    </fieldset>
  );
}

/** The line to sign on. Once signed, it's drawn over in green. */
function SignLine({
  hint,
  empty,
  signed,
}: {
  hint: string;
  empty: boolean;
  signed: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ left: PAPER_INSET, right: PAPER_INSET, bottom: LINE_BOTTOM }}
    >
      <span
        className={cn(
          "absolute bottom-1.5 left-0 text-[15px] text-zinc-500 leading-none transition-[opacity,filter] duration-200 ease-out dark:text-zinc-400",
          empty ? "opacity-100 blur-0" : "opacity-0 blur-[2px]"
        )}
      >
        {hint}
      </span>
      <span className="absolute inset-x-0 bottom-0 h-px bg-zinc-300 dark:bg-zinc-600" />
      <span
        className={cn(
          "absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-emerald-600 transition-[clip-path] duration-500 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none dark:bg-emerald-400",
          signed
            ? "[clip-path:inset(0_0_0_0)]"
            : "[clip-path:inset(0_100%_0_0)]"
        )}
      />
    </div>
  );
}

function SignedDate({ at }: { at: Date | null }) {
  return (
    <p
      aria-live="polite"
      className={cn(
        "absolute bottom-[22px] text-[13px] text-emerald-700 tabular-nums leading-5 transition-[opacity,translate,filter] duration-300 ease-out dark:text-emerald-400",
        at
          ? "opacity-100 blur-0 delay-200"
          : "opacity-0 blur-[2px] motion-safe:-translate-y-1"
      )}
      style={{ left: PAPER_INSET }}
    >
      {at && `Signed ${SIGNED_AT.format(at)}`}
    </p>
  );
}

function describe(label: string, name: string | null, strokes: number) {
  if (name !== null) {
    return `${label}, ${name || "empty"}`;
  }
  if (!strokes) {
    return `${label}, empty`;
  }
  return `${label}, ${strokes} stroke${strokes === 1 ? "" : "s"}`;
}

export default function SignaturePad({
  onChange,
  onSign,
  defaultMode = "draw",
  defaultName = "",
  label = "Signature",
  className,
  ...props
}: SignaturePadProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [count, setCount] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [name, setName] = useState(defaultName);
  const [signedAt, setSignedAt] = useState<Date | null>(null);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const signRef = useRef<HTMLButtonElement>(null);

  const sim = useRef({
    strokes: [] as Stroke[],
    // Points of the current stroke already on the canvas.
    painted: 0,
    held: false,
    pointerId: -1,
    pressure: 0.5,
    usesPressure: false,
    targetX: 0,
    targetY: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    width: MAX_WIDTH,
    raf: 0,
    last: 0,
    carry: 0,
    reduceMotion: false,
    clearing: false,
    size: { width: 0, height: 0 },
    mode: defaultMode,
    name: defaultName,
    typed: { strokes: [], total: 0, text: null } as TypedName,
    // Points of the typed name already written.
    written: 0,
    inView: false,
  });

  const latest = useRef({ onChange });
  latest.current = { onChange };

  const context = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.fillStyle = INK;
    }
    return ctx ?? null;
  }, []);

  /** Repaints every stroke, or only the first `fraction` of all the ink. */
  const redraw = useCallback(
    (fraction = 1) => {
      const ctx = context();
      const s = sim.current;
      if (!ctx) {
        return;
      }
      ctx.clearRect(0, 0, s.size.width, s.size.height);
      if (s.mode === "type") {
        if (s.typed.text) {
          ctx.font = `44px ${FALLBACK_FONT}`;
          ctx.fillText(
            s.typed.text,
            PAPER_INSET + 4,
            s.size.height - LINE_BOTTOM - 9,
            s.size.width - PAPER_INSET * 2 - 8
          );
          return;
        }
        let left = Math.round(s.written);
        for (const stroke of s.typed.strokes) {
          if (left <= 0) {
            break;
          }
          const to = Math.min(stroke.length, left);
          paint(ctx, stroke, 0, to, to < stroke.length);
          left -= stroke.length;
        }
        return;
      }
      const total = s.strokes.reduce((sum, st) => sum + st.length, 0);
      let budget = Math.round(total * fraction);
      for (let k = 0; k < s.strokes.length && budget > 0; k++) {
        const stroke = s.strokes[k];
        const open = s.held && k === s.strokes.length - 1;
        paint(ctx, stroke, 0, Math.min(stroke.length, budget), open);
        budget -= stroke.length;
      }
    },
    [context]
  );

  /** The signature as it stands, whole even while a name is being written. */
  const currentSvg = useCallback(() => {
    const s = sim.current;
    const { width, height } = s.size;
    if (s.mode === "type" && s.typed.text) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}" fill="${INK}"><text x="${PAPER_INSET + 4}" y="${Math.round(height - LINE_BOTTOM - 9)}" font-size="44" font-family='${FALLBACK_FONT}'>${escapeXml(s.typed.text)}</text></svg>`;
    }
    const strokes = s.mode === "type" ? s.typed.strokes : s.strokes;
    return strokes.length ? toSvg(strokes, width, height) : null;
  }, []);

  const emit = useCallback(() => {
    setCount(sim.current.strokes.length);
    latest.current.onChange?.(currentSvg());
  }, [currentSvg]);

  /** Lets the pen write what's left of the typed name. */
  const write = useCallback(() => {
    const s = sim.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    if (s.reduceMotion || s.typed.text) {
      s.written = s.typed.total;
    }
    redraw();
    if (!s.inView || s.written >= s.typed.total) {
      return;
    }
    const speed = Math.max(
      WRITE_SPEED,
      ((s.typed.total - s.written) / WRITE_MS) * 1000
    );
    let last = performance.now();
    const frame = (now: number) => {
      s.written = Math.min(
        s.typed.total,
        s.written + (speed * Math.min(now - last, 50)) / 1000
      );
      last = now;
      redraw();
      s.raf = s.written < s.typed.total ? requestAnimationFrame(frame) : 0;
    };
    s.raf = requestAnimationFrame(frame);
  }, [redraw]);

  // Size the canvas to its box at the screen's pixel density.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!(wrap && canvas)) {
      return;
    }
    const s = sim.current;
    const fitCanvas = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      s.size = { width: rect.width, height: rect.height };
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      const done = s.written >= s.typed.total;
      s.typed = writeName(s.name, s.size);
      s.written = done && s.inView ? s.typed.total : s.written;
      redraw();
    };
    fitCanvas();
    const observer = new ResizeObserver(fitCanvas);
    observer.observe(wrap);
    const unwatchRatio = watchPixelRatio(fitCanvas);
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.reduceMotion = query.matches;
    const onMotion = () => {
      s.reduceMotion = query.matches;
    };
    query.addEventListener("change", onMotion);
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          s.inView = true;
          seen.disconnect();
          if (s.mode === "type") {
            write();
          }
        }
      },
      { threshold: 0.6 }
    );
    seen.observe(wrap);
    return () => {
      seen.disconnect();
      observer.disconnect();
      unwatchRatio();
      query.removeEventListener("change", onMotion);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [redraw, write]);

  // One step of the pen: the tip springs towards the pointer, and lays down
  // a point when it has travelled far enough, sized by its speed.
  const stepPen = useCallback(() => {
    const s = sim.current;
    const ax = (s.targetX - s.x) * TIP_STIFFNESS - s.vx * TIP_DAMPING;
    const ay = (s.targetY - s.y) * TIP_STIFFNESS - s.vy * TIP_DAMPING;
    s.vx += ax * STEP;
    s.vy += ay * STEP;
    s.x += s.vx * STEP;
    s.y += s.vy * STEP;
    const speed = Math.hypot(s.vx, s.vy);
    const pressure = s.usesPressure ? 0.45 + s.pressure * 0.9 : 1;
    const goal =
      (MAX_WIDTH -
        (MAX_WIDTH - MIN_WIDTH) * clamp(speed / SPEED_FOR_MIN, 0, 1)) *
      pressure;
    s.width += (goal - s.width) * WIDTH_EASE;
    const stroke = s.strokes.at(-1);
    const prev = stroke?.at(-1);
    if (stroke && prev && Math.hypot(s.x - prev.x, s.y - prev.y) >= MIN_GAP) {
      stroke.push({ x: s.x, y: s.y, w: s.width });
    }
    return speed;
  }, []);

  /** Stops the pen settling after a lift, leaving the stroke where it is. */
  const stopSettling = useCallback(() => {
    const s = sim.current;
    if (!s.raf) {
      return false;
    }
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.last = 0;
    s.carry = 0;
    return true;
  }, []);

  const tick = useCallback(
    (now: number) => {
      const s = sim.current;
      s.raf = 0;
      const elapsed = s.last ? Math.min((now - s.last) / 1000, 0.05) : STEP;
      s.last = now;
      s.carry += elapsed;
      let speed = 0;
      while (s.carry >= STEP) {
        speed = stepPen();
        s.carry -= STEP;
      }
      const ctx = context();
      const stroke = s.strokes.at(-1);
      if (ctx && stroke) {
        // Only the new ink; the point before it is repainted to join up.
        paint(ctx, stroke, s.painted - 1, stroke.length, true);
        s.painted = stroke.length;
      }
      const caughtUp =
        Math.hypot(s.targetX - s.x, s.targetY - s.y) < 0.3 && speed < 5;
      if (s.held || !caughtUp) {
        s.raf = requestAnimationFrame(tick);
        return;
      }
      // The pen has lifted and caught up: close the stroke with its tail
      // taper, and report the signature.
      s.last = 0;
      redraw();
      emit();
    },
    [context, emit, redraw, stepPen]
  );

  const localPoint = (event: PointerEvent) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    return rect
      ? { x: event.clientX - rect.left, y: event.clientY - rect.top }
      : { x: 0, y: 0 };
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const s = sim.current;
    // A second finger or a resting palm never joins the stroke.
    if (s.held || clearing || mode === "type" || signedAt) {
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    // Still settling the last stroke: finish it at once.
    if (stopSettling()) {
      emit();
    }
    const p = localPoint(event);
    s.held = true;
    s.pointerId = event.pointerId;
    s.usesPressure = event.pointerType === "pen";
    s.pressure = event.pressure || 0.5;
    s.x = p.x;
    s.y = p.y;
    s.targetX = p.x;
    s.targetY = p.y;
    s.vx = 0;
    s.vy = 0;
    s.width = MAX_WIDTH;
    s.strokes.push([{ x: p.x, y: p.y, w: MAX_WIDTH }]);
    s.painted = 0;
    redraw();
    setDrawing(true);
    s.raf = requestAnimationFrame(tick);
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const s = sim.current;
    if (!s.held || s.pointerId !== event.pointerId) {
      return;
    }
    const p = localPoint(event);
    s.targetX = p.x;
    s.targetY = p.y;
    if (s.usesPressure) {
      s.pressure = event.pressure;
    }
    if (s.reduceMotion) {
      // No trailing tip: the ink goes exactly where the pointer is.
      s.x = p.x;
      s.y = p.y;
      s.vx = 0;
      s.vy = 0;
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    const s = sim.current;
    if (!s.held || s.pointerId !== event.pointerId) {
      return;
    }
    s.held = false;
    setDrawing(false);
    // The pen is still settling, but the pad is no longer empty.
    setCount(s.strokes.length);
    if (!s.raf) {
      s.raf = requestAnimationFrame(tick);
    }
  };

  const undo = useCallback(() => {
    const s = sim.current;
    if (s.held || s.clearing || !s.strokes.length) {
      return;
    }
    // Otherwise the settling pen would keep inking the stroke before it.
    stopSettling();
    s.strokes.pop();
    redraw();
    emit();
  }, [emit, redraw, stopSettling]);

  // The ink lifts off in the reverse of the order it went down.
  const clear = useCallback(() => {
    const s = sim.current;
    if (s.held || s.clearing || !s.strokes.length) {
      return;
    }
    stopSettling();
    const done = () => {
      s.strokes = [];
      s.clearing = false;
      redraw();
      setClearing(false);
      emit();
    };
    if (s.reduceMotion) {
      done();
      return;
    }
    s.clearing = true;
    setClearing(true);
    const start = performance.now();
    const frame = (now: number) => {
      const t = clamp((now - start) / CLEAR_MS, 0, 1);
      // ease-in-out, so the last strokes don't snap away.
      const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      redraw(1 - eased);
      if (t < 1) {
        s.raf = requestAnimationFrame(frame);
      } else {
        s.raf = 0;
        done();
      }
    };
    s.raf = requestAnimationFrame(frame);
  }, [emit, redraw, stopSettling]);

  const switchMode = (next: Mode) => {
    const s = sim.current;
    if (next === mode || s.held || s.clearing) {
      return;
    }
    stopSettling();
    s.mode = next;
    s.written = 0;
    setMode(next);
    if (next === "type") {
      write();
      // On a phone this would throw the keyboard up unasked.
      if (window.matchMedia("(pointer: fine)").matches) {
        inputRef.current?.focus({ preventScroll: true });
      }
    } else {
      redraw();
    }
    emit();
  };

  const changeName = (next: string) => {
    const s = sim.current;
    // Letters that stay are already on the paper; the pen goes on from there.
    const kept = writeName(sharedStart(s.name, next), s.size).total;
    s.written = Math.min(s.written, kept);
    s.name = next;
    s.typed = writeName(next, s.size);
    setName(next);
    write();
    emit();
  };

  const sign = () => {
    const svg = currentSvg();
    if (!svg) {
      return;
    }
    const now = new Date();
    setSignedAt(now);
    // The name field leaves, so focus moves to the button beside it.
    signRef.current?.focus({ preventScroll: true });
    onSign?.({
      svg,
      name: mode === "type" ? name.trim() : null,
      signedAt: now,
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (mode === "type" || signedAt) {
      return;
    }
    if (event.key === "z" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      undo();
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      clear();
    }
  };

  const typing = mode === "type";
  const empty = typing ? !name.trim() : count === 0 && !drawing;
  const signed = signedAt !== null;
  const signedNote = typing ? name.trim() : "Drawn by hand";
  const note = signed ? signedNote : "Use a mouse, a finger or a pen";

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: keyboard shortcuts for undo and clear while the pad has focus
    // biome-ignore lint/a11y/noStaticElementInteractions: as above
    <div
      {...props}
      className={cn(
        "w-full max-w-[400px] rounded-[28px] bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
      onKeyDown={handleKeyDown}
    >
      <div className="flex h-9 items-center justify-between">
        <ModeSwitch disabled={signed} mode={mode} onSwitch={switchMode} />
        <div
          className={cn(
            "flex gap-0.5 transition-opacity duration-150",
            (typing || signed) && "invisible opacity-0"
          )}
        >
          <button
            aria-label="Undo the last stroke"
            className={iconButton}
            disabled={!count || clearing}
            onClick={undo}
            type="button"
          >
            <Undo2 aria-hidden="true" className="size-4" />
          </button>
          <button
            aria-label="Clear the signature"
            className={iconButton}
            disabled={!count || clearing}
            onClick={clear}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <div
        className="relative mt-2 h-[188px] select-none rounded-[20px] bg-zinc-50 dark:bg-zinc-800/50"
        ref={wrapRef}
      >
        <SignLine
          empty={empty}
          hint={typing ? "Your name" : "Sign here"}
          signed={signed}
        />
        <canvas
          aria-label={describe(label, typing ? name.trim() : null, count)}
          className={cn(
            "absolute inset-0 h-full w-full rounded-[20px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:hue-rotate-180 dark:invert",
            typing || signed
              ? "pointer-events-none"
              : "cursor-crosshair touch-none"
          )}
          onLostPointerCapture={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          ref={canvasRef}
          role="img"
          tabIndex={typing || signed ? -1 : 0}
        />
        <SignedDate at={signedAt} />
      </div>

      <div className="mt-2 flex h-11 items-center gap-2">
        {typing && !signed ? (
          <>
            <label className="sr-only" htmlFor={inputId}>
              Full name
            </label>
            <input
              autoComplete="name"
              className="h-11 min-w-0 flex-1 rounded-full bg-zinc-100 px-4 text-[16px] outline-none transition-shadow duration-150 placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-900/30 sm:text-[15px] dark:bg-zinc-800 dark:focus-visible:ring-white/35 dark:placeholder:text-zinc-400"
              id={inputId}
              maxLength={40}
              onChange={(event) => changeName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  sign();
                }
              }}
              placeholder="Your full name"
              ref={inputRef}
              spellCheck={false}
              value={name}
            />
          </>
        ) : (
          <p className="min-w-0 flex-1 truncate pl-3 text-sm text-zinc-500 dark:text-zinc-400">
            {note}
          </p>
        )}
        {signed ? (
          <button
            className="h-11 shrink-0 rounded-full bg-zinc-100 px-5 font-medium text-[15px] outline-none transition-colors duration-150 ease-out hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:bg-zinc-800 dark:focus-visible:ring-white/35 dark:hover:bg-zinc-700"
            onClick={() => setSignedAt(null)}
            ref={signRef}
            type="button"
          >
            Change
          </button>
        ) : (
          <button
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-zinc-900 px-5 font-medium text-[15px] text-white outline-none transition-[background-color,opacity] duration-150 ease-out hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-35 dark:bg-zinc-100 dark:text-zinc-900 dark:focus-visible:ring-white/50 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-white"
            disabled={empty || clearing}
            onClick={sign}
            ref={signRef}
            type="button"
          >
            <Check aria-hidden="true" className="size-4" strokeWidth={2.25} />
            Sign
          </button>
        )}
      </div>
    </div>
  );
}
