"use client";

/**
 * @author: @dorianbaffier
 * @description: 3D Globe
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { type AnimationPlaybackControls, animate } from "motion/react";
import {
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface GlobePlace {
  name: string;
  /** Shown when the pin is open, such as a street or a date. */
  detail?: string;
  lat: number;
  lon: number;
  /** The side its label prefers. It switches when there is no room. */
  side?: "left" | "right";
}

export type GlobeView = "globe" | "map";

export interface GlobeProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  places?: GlobePlace[];
  /** Pin colour. */
  color?: string;
  defaultView?: GlobeView;
  onViewChange?: (view: GlobeView) => void;
  /** Name of the open pin, when you control it. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (name: string | null) => void;
  /** Degrees per second while nobody touches it. */
  speed?: number;
}

const PLACES: GlobePlace[] = [
  {
    name: "Paris",
    detail: "18 rue des Martyrs",
    lat: 48.9,
    lon: 2.35,
    side: "left",
  },
  {
    name: "Tokyo",
    detail: "Kiyosumi 2-chome",
    lat: 35.7,
    lon: 139.7,
    side: "left",
  },
  { name: "Mumbai", detail: "Rope Walk Lane 14", lat: 19, lon: 72.8 },
  { name: "New York", detail: "88 Orchard Street", lat: 40.7, lon: -74 },
  {
    name: "Mexico City",
    detail: "Colima 124",
    lat: 19.4,
    lon: -99.1,
    side: "left",
  },
  { name: "Cape Town", detail: "Bree Street 91", lat: -33.9, lon: 18.4 },
  {
    name: "Melbourne",
    detail: "Gertrude Street 203",
    lat: -37.8,
    lon: 145,
    side: "left",
  },
];

const RAD = Math.PI / 180;
const HOME = { yaw: 35, pitch: 16 };
// Longitude in the middle of the flat map, so the Pacific is at the edges.
const MAP_CENTRE = 11;
const MAX_PITCH = 70;
const MAX_THROW = 400;

// Every dot on the globe in rows from north to south, one bit each: land or
// sea. Rows get shorter towards the poles, so the dots stay evenly spaced.
const ROWS = 118;
const LAND =
  "AAAAAAAAAAAAAIAfAAAA3AcAAADgPwAAAABC/gAABACAHX4AEB4CAAiAHwAIHgAAsDH8AID0PwEgwPX4AwCg//8BfnVo+AE4YP//3/H/SQ0fAH7+////w///43wA8PX3////9f//5/BwwMz/////D/z/PzAcCHD//////z/4///BgAEA7/////9/D/T8/4MDAAB8/P////8nAAz8/8EBAABo/v////8BAADA/x/4AAAQjP////9/wAAgAP//4QMAgBD+/////w8YAADA///8AwCwQP//////DzAAAAD8/99/AAC6////////PwgAAAD+//8/AACw/////////wEAAAAA////FAAA4P////////8DAAAAAP7//8cAAMD/////////XwAAAAAA/v//BwAAAP//ff////9/AQAAAAD4//9fAAAA8PPD8/////9PAAAAAAD4//8fAAAA/MgH3v////8/BgAAAADA////AQAAgA/2Cef/////hwAAAAAAAP///wEAAAAe4Pk//////zsIAAAAAADw//8PAAAAwAdo/s////9/CAAAAAAAAMD//x8AAAAAHhDyf/7///8PQQAAAAAAAPz//wMAAAAA/ADA//////9DHgAAAAAAAPD//wMAAAAA/gOA//////8fKAAAAAAAAAD//w8AAAAA+H8I+P//////BwEAAAAAAACA/v8HAAAAAPj/c/L//////x8AAAAAAAAAAPj/EQAAAADA////f///////AQAAAAAAAAAA/AcIAAAAAPT///9///////8AAAAAAAAAAADwAxAAAAAA+P////7h/////wMAAAAAAAAAAAA+AAAAAAAA////n38C////fwEAAAAAAAAAAIAPAAAAAADg////z/8D////nwAAAAAAAAAAAAA+QAEAAACA////f/4f+P/+PwAAAAAAAAAAAADwYSAAAAAA/P///+f/AP7jPwAAAAAAAAAEAAAAfBhAAAAAAP7////zfwD/4I8AAAAAAAAAAAAAAPgHAAAAAAD/////5x8AP+AfQAAAAAAAAAAAAAAAPAAAAAAA/P///z8/APAA+AECAAAAAAAAAAAAAMAHAAAAAOD/////ewCAB8AfAAAAAAAAAAAAAAAAwAAAAAAA+P////8DAMAB8AcAAAAAAAAAAAAAAAAwAAAAAAD8////fwAAcADIAQAAAAAAAAAAAAAAADDYBQAAAPz/////DwBwAIAAAAAAAAAAAAAAAAAAgP4fAAAA+P////8PAIAAGAAYAAAAAAAAAAAAAAAA+P8AAADA/////x8AAASAAEIAAAAAAAAAAAAAAADg/x8AAAB8+P//fwAAAEAGGAAAAAAAAAAAAAAAAAD+/wEAAAAA/v//AwAAACTgAAAAAAAAAAAAAAAAAPj/HwAAAADw//8PAAAAwIIHAAAAAAAAAAAAAAAAwP//AQAAAAD+//8AAAAAOHwEAAAAAAAAAAAAAAAA/v//AAAAAPD//wMAAAAAwxcwAAAAAAAAAAAAAADA//8fAAAAAP7/HwAAAABgeAI0AAAAAAAAAAAAAAD+//8PAAAA4P//AAAAAAACMcAPAAAAAAAAAAAAAPD///8DAAAA/v8HAAAAACAAAPgAAAAAAAAAAAAAgP///w8AAAD4/x8AAAAAAAsA4AcAAAAAAAAAAAAA/P//PwAAAMD/PwAAAAAAUADAEwAAAAAAAAAAAAD4//8fAAAAwP9/AAAAAAAAAAAgAAAAAAAAAAAAAPj//x8AAADA/38AAAAAAAAAAgEAAAAAAAAAAAAA/P//AwAAAPj/HwQAAAAAAIBDAAAAAAAAAAAAAAD///8AAAAA/v+DAAAAAAAAOwwAAAAAAAAAAAAA4P//BwAAAPj/HwcAAAAAAPxjAAAAAAAAAAAAAAD+/x8AAADg/z8cAAAAAAD83wEAAAAAAAAAAAAA/P8fAAAA4P8HDgAAAAAA/v8BAAAAAAAAAAAAAP7/BwAAAPD/gQMAAAAA4P//AAAAAAAAAAAAAOD/PwAAAAD/HxwAAAAA4P//BwAAAAAAAAAAAID/PwAAAAD8fzAAAAAAwP//DwAAAAAAAAAAAMD/DwAAAAD+DwwAAAAA8P//AwAAAAAAAAAAAPD/AQAAAMD/AAAAAAAA//8/AAAAAAAAAAAA4P8DAAAAgP8BAAAAAAD//38AAAAAAAAAAADw/wEAAACAfwAAAAAAwP//DwAAAAAAAAAAAP8HAAAAAPwBAAAAAAD+/z8AAAAAAAAAAAD+BwAAAAD4AAAAAAAAH/wPAAAAAAAAAADA/wAAAADAAAAAAAAAGIA/AAAAAAAAAAAAfwAAAAAAAAAAAAAAAIA/AAQAAAAAAADgHwAAAAAAAAAAAAAAAPAAQAAAAAAAAAA/AAAAAAAAAAAAAAAAAACAAAAAAAAAwA8AAAAAAAAAAAAAAAAAAAAAAAAAAAA+AAAAAAAAAAAAAAAAMAAGAAAAAAAADwAAAAAAAAAAAAAAAAAYAAAAAAAAHgAAAAAAAAAAAAAAAAAGAAAAAADAAwAAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAsCAAAAAAAAACAn/9/AAAAAAYAAPjz/z8AAAAMADj//v8PAACEAPz///8fAOIP4P///x/A/w/4////Af8D/v//H/A/+P//H/hH/v8/+Mf///H//1////////8=";

const VERT = `#version 300 es
in vec2 ll; out float vA;
uniform float roll, yaw, pitch, scale, dot; uniform vec2 size;
const float PI=3.14159265;
void main(){
  float l=mod(ll.y-yaw+PI,2.*PI)-PI, f=ll.x;
  float k=max(roll,.0005);
  // One surface whose curve is let out: k=1 is a ball, k=0 a sheet.
  float c=mix(mix(1.,cos(f),.42),cos(f),k);
  vec3 v=vec3(sin(l*k)/k*c, sin(f*k)/k, (cos(l*k)*mix(1.,cos(f),k)-1.)/k+1.);
  float t=pitch*k; float ct=cos(t), st=sin(t);
  v=vec3(v.x, v.y*ct-v.z*st, v.y*st+v.z*ct);
  float persp=1./(1.-(v.z-1.)*.12*k);
  gl_Position=vec4(v.xy*scale*persp/size*2.,0.,1.);
  float front=smoothstep(-.15,.25,v.z);
  float a=mix(1.,mix(.13,1.,front),smoothstep(.0,.5,k));
  // Antarctica and the map's torn edges go quiet as it flattens.
  a*=mix(smoothstep(-1.08,-.98,f),1.,k);
  a*=mix(smoothstep(PI,PI-.16,abs(l)),1.,smoothstep(.0,.35,k));
  vA=a;
  gl_PointSize=dot*mix(1.,mix(.6,1.,clamp(v.z*.5+.5,0.,1.)),k)*persp;
}`;
const FRAG = `#version 300 es
precision highp float; in float vA; out vec4 o; uniform vec3 ink;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.72,d)*vA; o=vec4(ink*a,a); }`;

/** The same surface as the shader, for one place. */
function project(lat: number, lon: number, view: View) {
  const k = Math.max(view.roll, 0.0005);
  const f = lat * RAD;
  const l = wrap(lon - view.yaw) * RAD;
  const cf = Math.cos(f);
  const c = (0.58 + 0.42 * cf) * (1 - k) + cf * k;
  const x = (Math.sin(l * k) / k) * c;
  const y = Math.sin(f * k) / k;
  const z = (Math.cos(l * k) * (1 - k + cf * k) - 1) / k + 1;
  const t = view.pitch * RAD * k;
  const near = y * Math.sin(t) + z * Math.cos(t);
  const persp = 1 / (1 - (near - 1) * 0.12 * k);
  return {
    x: x * persp,
    y: (y * Math.cos(t) - z * Math.sin(t)) * persp,
    z: near,
  };
}

/** Latitude and longitude of every dot on land, in radians. */
function landDots() {
  const bytes = atob(LAND);
  const dots: number[] = [];
  let bit = 0;
  for (let row = 0; row < ROWS; row++) {
    const lat = (90 - ((row + 0.5) * 180) / ROWS) * RAD;
    const count = Math.max(1, Math.round(ROWS * 2 * Math.cos(lat)));
    for (let i = 0; i < count; i++) {
      // biome-ignore lint/suspicious/noBitwiseOperators: one bit per dot
      if ((bytes.charCodeAt(bit >> 3) >> (bit & 7)) & 1) {
        const lon = -180 + ((i + (row % 2 ? 0.5 : 0)) * 360) / count;
        dots.push(lat, lon * RAD);
      }
      bit++;
    }
  }
  return new Float32Array(dots);
}

const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

/** Draws the dots. Returns nothing where WebGL 2 is missing. */
function createDots(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true });
  const program = gl?.createProgram();
  if (!(gl && program)) {
    return;
  }
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return;
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a hook
  gl.useProgram(program);

  const dots = landDots();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, dots, gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "ll");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const slot = {
    roll: u("roll"),
    yaw: u("yaw"),
    pitch: u("pitch"),
    scale: u("scale"),
    dot: u("dot"),
    size: u("size"),
    ink: u("ink"),
  };

  return {
    draw(view: View, width: number, height: number, dark: boolean) {
      const ratio = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(width * ratio);
      const h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      // Rows sit one dot apart, so dots grow with the map.
      const gap = (Math.PI / ROWS) * view.scale;
      const ink = dark ? 0.62 : 0.42;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(slot.roll, view.roll);
      gl.uniform1f(slot.yaw, view.yaw * RAD);
      gl.uniform1f(slot.pitch, view.pitch * RAD);
      gl.uniform1f(slot.scale, view.scale * ratio);
      gl.uniform1f(slot.dot, Math.max(1.6, gap * 0.74) * ratio);
      gl.uniform2f(slot.size, w, h);
      gl.uniform3f(slot.ink, ink, ink, ink);
      gl.drawArrays(gl.POINTS, 0, dots.length / 2);
    },
    dispose() {
      gl.deleteProgram(program);
    },
  };
}

interface View {
  yaw: number;
  pitch: number;
  /** 1 is a globe, 0 is a flat map. */
  roll: number;
  /** Radius of the globe in px. */
  scale: number;
}

/** Turning by hand, the throw it leaves, and flights to a place. */
class Spin {
  yaw = HOME.yaw;
  pitch = HOME.pitch;
  drag = false;
  private to: { yaw: number; pitch: number } | null = null;
  private vx = 0;
  private vy = 0;
  private px = 0;
  private py = 0;
  private t = 0;

  down(event: ReactPointerEvent) {
    this.drag = true;
    this.to = null;
    this.vx = 0;
    this.vy = 0;
    this.px = event.clientX;
    this.py = event.clientY;
    this.t = event.timeStamp;
  }

  /** `turn` is degrees per pixel; a flat map only slides sideways. */
  move(event: ReactPointerEvent, turn: number, flat: boolean) {
    if (!this.drag) {
      return;
    }
    const dx = (this.px - event.clientX) * turn;
    const dy = flat ? 0 : (event.clientY - this.py) * turn;
    const dt = Math.max(1, event.timeStamp - this.t) / 1000;
    this.yaw += dx;
    this.pitch = clamp(this.pitch + dy, -MAX_PITCH, MAX_PITCH);
    this.vx = this.vx * 0.6 + (dx / dt) * 0.4;
    this.vy = this.vy * 0.6 + (dy / dt) * 0.4;
    this.px = event.clientX;
    this.py = event.clientY;
    this.t = event.timeStamp;
  }

  up(event: ReactPointerEvent) {
    this.drag = false;
    const held = event.timeStamp - this.t > 80;
    this.vx = held ? 0 : clamp(this.vx, -MAX_THROW, MAX_THROW);
    this.vy = held ? 0 : this.vy;
  }

  fly(yaw: number, pitch: number) {
    this.to = { yaw: this.yaw + wrap(yaw - this.yaw), pitch };
    this.vx = 0;
    this.vy = 0;
  }

  step(dt: number, idle: number) {
    if (this.drag) {
      return;
    }
    if (this.to) {
      const k = 1 - Math.exp(-dt * 4.2);
      this.yaw += (this.to.yaw - this.yaw) * k;
      this.pitch += (this.to.pitch - this.pitch) * k;
      if (
        Math.abs(this.to.yaw - this.yaw) < 0.05 &&
        Math.abs(this.to.pitch - this.pitch) < 0.05
      ) {
        this.to = null;
      }
      return;
    }
    this.vx += (idle - this.vx) * (1 - Math.exp(-dt * 1.9));
    this.vy *= Math.exp(-dt * 3);
    this.yaw += this.vx * dt;
    this.pitch = clamp(this.pitch + this.vy * dt, -MAX_PITCH, MAX_PITCH);
  }
}

const mapScale = (w: number, h: number) =>
  // On a phone the map is wider than its frame; drag to go round.
  Math.max(Math.min(w / (2 * Math.PI) / 0.93, h / 2.75), h / 3.3);

type Box = [x0: number, y0: number, x1: number, y1: number];

const overlaps = (a: Box, b: Box) =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** A label keeps the side it asked for, unless only the other has room. */
const readsLeft = (
  side: GlobePlace["side"],
  fitsLeft: boolean,
  fitsRight: boolean
) => (side === "left" ? fitsLeft || !fitsRight : fitsLeft && !fitsRight);

/** Puts every pin where its place is, and hides names that would collide. */
function layPins(
  pins: (HTMLElement | null)[],
  places: GlobePlace[],
  view: View,
  w: number,
  h: number
) {
  const taken: Box[] = [];
  // The open pin claims its room first; the others work round it.
  const open = pins.findIndex(
    (pin) => pin?.firstElementChild?.getAttribute("aria-pressed") === "true"
  );
  const order = places.map((_, i) => i);
  if (open > 0) {
    order.unshift(...order.splice(open, 1));
  }
  for (const i of order) {
    const pin = pins[i];
    const pill = pin?.firstElementChild as HTMLElement | undefined;
    const name = pill?.children[1] as HTMLElement | undefined;
    if (!(pin && pill && name)) {
      continue;
    }
    const { lat, lon, side } = places[i];
    const spot = project(lat, lon, view);
    const x = w / 2 + spot.x * view.scale;
    const y = h / 2 - spot.y * view.scale;
    const facing = clamp((spot.z - 0.18) * 5, 0, 1);
    const seen = clamp(Math.max(facing, 1 - view.roll * 2.2), 0, 1);

    const wide = i === open ? pill.offsetWidth : name.offsetWidth + 34;
    const left = readsLeft(side, x + 15 >= wide, x - 15 + wide <= w);
    const x0 = left ? x - wide + 15 : x - 15;
    const box: Box = [x0, y - 17, x0 + wide, y + 17];
    const hidden = i !== open && seen < 0.6;
    const clash =
      hidden ||
      x0 < 0 ||
      x0 + wide > w ||
      taken.some((other) => overlaps(box, other));
    if (!clash || i === open) {
      taken.push(box);
    }

    pin.style.transform = `translate3d(${x}px,${y}px,0)`;
    pin.style.opacity = String(seen);
    // Hidden pins stay in the tab order: focusing one turns the globe to it.
    pin.style.pointerEvents = seen < 0.3 ? "none" : "";
    pill.dataset.side = left ? "left" : "right";
    // No room for the name? The dot stays, and still opens.
    pill.dataset.bare = String(clash && i !== open);
  }
}

/**
 * A globe of dots that opens flat into a world map and rolls up again. Your
 * places keep their pins the whole way.
 */
export default function Globe({
  places = PLACES,
  color = "#f2380f",
  defaultView = "globe",
  onViewChange,
  value,
  defaultValue = null,
  onValueChange,
  speed = 7,
  className,
  ...props
}: GlobeProps) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pins = useRef<(HTMLDivElement | null)[]>([]);
  const spin = useRef<Spin>(undefined);
  spin.current ??= new Spin();
  const roll = useRef(defaultView === "map" ? 0 : 1);
  const scale = useRef(1);
  const paused = useRef(false);
  const flight = useRef<AnimationPlaybackControls>(undefined);
  const [view, setView] = useState<GlobeView>(defaultView);
  const [own, setOwn] = useState(defaultValue);
  const open = value === undefined ? own : value;
  const flat = view === "map";

  const goTo = (place: GlobePlace) => {
    const node = stage.current;
    if (!flat) {
      spin.current?.fly(place.lon, place.lat * 0.75);
    } else if (
      node &&
      mapScale(node.clientWidth, node.clientHeight) * 2 * Math.PI * 0.93 >
        node.clientWidth + 1
    ) {
      spin.current?.fly(place.lon, HOME.pitch);
    }
  };

  const show = (next: GlobeView) => {
    if (next === view) {
      return;
    }
    setView(next);
    onViewChange?.(next);
    if (next === "map") {
      spin.current?.fly(MAP_CENTRE, HOME.pitch);
    }
    flight.current?.stop();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    flight.current = animate(roll.current, next === "map" ? 0 : 1, {
      ...(still
        ? { duration: 0 }
        : { type: "spring", visualDuration: 1.05, bounce: 0 }),
      onUpdate: (latest: number) => {
        roll.current = clamp(latest, 0, 1);
      },
    });
  };

  useEffect(() => {
    const node = stage.current;
    const turn = spin.current;
    if (!(node && canvas.current && turn)) {
      return;
    }
    const dots = createDots(canvas.current);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (roll.current === 0) {
      turn.yaw = MAP_CENTRE;
    }
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = node.clientWidth;
      const h = node.clientHeight;
      const k = roll.current;
      const idle = still || paused.current ? 0 : speed;
      turn.step(dt, idle * Math.max(0, (k - 0.6) / 0.4));
      const sheet = mapScale(w, h);
      scale.current = sheet + (Math.min(w, h) * 0.44 - sheet) * k;
      const now3d = {
        yaw: turn.yaw,
        pitch: turn.pitch,
        roll: k,
        scale: scale.current,
      };
      dots?.draw(now3d, w, h, node.closest(".dark") !== null);
      layPins(pins.current, places, now3d, w, h);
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
      flight.current?.stop();
      dots?.dispose();
    };
  }, [places, speed]);

  // An open pin holds the globe still, facing it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a change of pin starts a flight
  useEffect(() => {
    paused.current = open !== null;
    const place = places.find((item) => item.name === open);
    if (place) {
      goTo(place);
    }
  }, [open]);

  return (
    <div
      {...props}
      className={cn(
        "@container flex w-full max-w-4xl flex-col items-center",
        className
      )}
    >
      <div
        className="relative @2xl:h-[460px] h-[340px] w-full cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
        onPointerCancel={(event) => spin.current?.up(event)}
        onPointerDown={(event) => {
          if ((event.target as Element).closest("button")) {
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          spin.current?.down(event);
        }}
        onPointerMove={(event) =>
          spin.current?.move(event, 1 / RAD / scale.current, flat)
        }
        onPointerUp={(event) => {
          if (spin.current?.drag) {
            spin.current.up(event);
          }
        }}
        ref={stage}
      >
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0",
            flat &&
              "@max-2xl:[mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]"
          )}
        >
          <canvas className="size-full" ref={canvas} />
        </div>
        {places.map((place, i) => (
          <div
            className="absolute top-0 left-0 size-0 focus-within:z-10 has-[[aria-pressed=true]]:z-10"
            key={place.name}
            ref={(node) => {
              pins.current[i] = node;
            }}
            style={{ opacity: 0 }}
          >
            <button
              aria-pressed={open === place.name}
              className={cn(
                "group/pin absolute -top-4 -left-[15px] flex h-8 w-max cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-white pr-3 pl-2.5 text-[13px] text-neutral-900 leading-none shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_2px_6px_rgb(0_0_0/0.10)] outline-none transition-[background-color,box-shadow] duration-200 dark:bg-neutral-800 dark:text-white dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]",
                "after:absolute after:-inset-1.5 focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white",
                "data-[side=left]:right-[-15px] data-[side=left]:left-auto data-[side=left]:flex-row-reverse data-[side=left]:pr-2.5 data-[side=left]:pl-3",
                "data-[bare=true]:bg-transparent data-[bare=true]:shadow-none dark:data-[bare=true]:bg-transparent dark:data-[bare=true]:shadow-none"
              )}
              onBlur={() => {
                paused.current = open !== null;
              }}
              onClick={() => {
                const next = open === place.name ? null : place.name;
                setOwn(next);
                onValueChange?.(next);
              }}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  paused.current = true;
                  goTo(place);
                }
              }}
              type="button"
            >
              <span
                className="size-2.5 shrink-0 rounded-full ring-2 ring-white dark:ring-neutral-950"
                style={{ backgroundColor: color }}
              />
              <span className="font-medium transition-opacity duration-200 group-data-[bare=true]/pin:opacity-0">
                {place.name}
              </span>
              <span className="-ml-2 grid grid-cols-[0fr] text-neutral-500 opacity-0 transition-[grid-template-columns,margin,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-aria-pressed/pin:ml-0 group-aria-pressed/pin:grid-cols-[1fr] group-aria-pressed/pin:opacity-100 motion-reduce:transition-none dark:text-neutral-400">
                <span className="min-w-0 overflow-hidden leading-5">
                  {place.detail}
                </span>
              </span>
            </button>
          </div>
        ))}
      </div>

      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would announce a form */}
      <div
        aria-label="View"
        className="relative mt-4 grid grid-cols-2 rounded-full bg-neutral-200/70 p-1 dark:bg-neutral-800"
        role="group"
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.12)] transition-[translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-neutral-600",
            flat && "translate-x-full"
          )}
        />
        {(["globe", "map"] as const).map((name) => (
          <button
            aria-pressed={view === name}
            className="relative h-10 min-w-24 cursor-pointer rounded-full px-5 font-medium text-[15px] text-neutral-600 capitalize outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-inset aria-pressed:text-neutral-900 dark:text-neutral-400 dark:aria-pressed:text-white dark:focus-visible:ring-white"
            key={name}
            onClick={() => show(name)}
            type="button"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
