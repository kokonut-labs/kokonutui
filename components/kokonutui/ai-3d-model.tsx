"use client";

/**
 * @author: @kokonutui
 * @description: AI 3D Model
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, Download } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type FormEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { BufferGeometry, IUniform } from "three";
import { cn } from "@/lib/utils";

/**
 * A turned object, such as a vase, bowl, cup or lamp base. Small enough for a
 * model to write as structured output.
 */
export interface ModelSpec {
  /** Centimetres. */
  height: number;
  /** Radius in centimetres at even steps from the foot to the rim. */
  profile: number[];
  /** Number of vertical ribs, 0 for none. */
  ribs?: number;
  /** How deep the ribs are, from 0 to 0.2 of the radius. */
  ribDepth?: number;
  /** Turns the ribs make from foot to rim. */
  twist?: number;
  /** Glaze as a hex colour. Leave it out for bare clay. */
  glaze?: string;
}

export interface AI3DModelProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The user's first message. */
  prompt?: string;
  /** The object to draw. Leave it out while the model is still working. */
  spec?: ModelSpec;
  /** Set to "generating" to hold the cloud of points until `spec` is in. */
  status?: "generating" | "ready";
  /** Follow-ups offered as chips. */
  suggestions?: string[];
  /**
   * Handles a follow-up: send it with the current spec to your model and
   * return what changed. The demo reads a few words on its own.
   */
  onPrompt?: (
    prompt: string,
    spec: ModelSpec
  ) => Promise<Partial<ModelSpec>> | Partial<ModelSpec>;
  /** Name of the downloaded STL file, without its ending. */
  fileName?: string;
  className?: string;
}

const CLAY = "#b98d6d";
const DEMO_PROMPT = "A tall vase with a narrow neck";
const DEMO_SPEC: ModelSpec = {
  height: 28,
  profile: [4.6, 7.4, 9.2, 8.6, 5.6, 3.3, 3, 4.3],
};
const DEMO_SUGGESTIONS = [
  "Cobalt glaze",
  "Add ribs",
  "Twist it",
  "Shorter and wider",
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const TAU = Math.PI * 2;
const AROUND = 180;
const OUTSIDE = 96;
const INSIDE = 40;
const RIM = 6;
const WALL = 0.45;
const POINTS = 7000;
const BUILD_SECONDS = 3.4;
const POUR_SECONDS = 1.9;
const IDLE_SPIN = 0.25;

/* ------------------------------------------------------------ the demo's ear */

const GLAZES: [RegExp, string][] = [
  [/\b(cobalt|blue|navy)/, "#12307f"],
  [/\b(celadon|green|sage)/, "#6f9f82"],
  [/\b(red(dish)?\b|oxblood|crimson)/, "#a3261d"],
  [/\b(pink|rose|blush)/, "#e59aa0"],
  [/\b(orange|tangerine)/, "#e8682a"],
  [/\b(black|dark|tenmoku)/, "#1c1a19"],
  [/\b(white|cream|milk)/, "#f3efe6"],
  [/\b(yellow|honey|mustard)/, "#dc9d1d"],
  [/\b(purple|violet|plum)/, "#5d3a86"],
];

const CHANGES: [RegExp, (spec: ModelSpec) => Partial<ModelSpec>][] = [
  [/\b(tall|high|longer)/, (s) => ({ height: Math.min(44, s.height * 1.3) })],
  [/\b(short|low|small)/, (s) => ({ height: Math.max(9, s.height * 0.68) })],
  [
    /\b(wide|fat|round|big)/,
    (s) => ({ profile: s.profile.map((r) => r * 1.22) }),
  ],
  [
    /\b(slim|thin(ner)?\b|slender)/,
    (s) => ({ profile: s.profile.map((r) => r * 0.78) }),
  ],
  [
    /\bbowl/,
    () => ({
      height: 11,
      profile: [4, 6.4, 8.6, 10.4, 11.6, 12.4, 12.9, 13.2],
    }),
  ],
  [
    /\b(cup|mug)/,
    () => ({ height: 10, profile: [3.4, 4, 4.2, 4.3, 4.3, 4.3, 4.3, 4.4] }),
  ],
  [
    /\bbottle/,
    () => ({ height: 30, profile: [5, 5.6, 5.7, 5.6, 4.6, 2.2, 1.7, 2] }),
  ],
  [
    /\b(twist|spiral|swirl)/,
    (s) => ({
      ribs: s.ribs || 14,
      ribDepth: s.ribDepth || 0.07,
      twist: (s.twist ?? 0) + 0.3,
    }),
  ],
  [
    /\b(ribs?\b|ridge|flute|groove)/,
    (s) => ({ ribs: s.ribs || 14, ribDepth: 0.07 }),
  ],
  [/\b(smooth|plain|no ribs)/, () => ({ ribs: 0, ribDepth: 0, twist: 0 })],
  [/\b(bare\b|unglazed|raw clay)/, () => ({ glaze: undefined })],
];

/** Stands in for a model in the demo: matches a few words in the prompt. */
function interpret(prompt: string, spec: ModelSpec): Partial<ModelSpec> {
  const text = prompt.toLowerCase();
  let change: Partial<ModelSpec> = {};
  for (const [words, apply] of CHANGES) {
    if (words.test(text)) {
      change = { ...change, ...apply({ ...spec, ...change }) };
    }
  }
  const glaze = GLAZES.find(([words]) => words.test(text));
  return glaze ? { ...change, glaze: glaze[1] } : change;
}

/* ------------------------------------------------------------------ surface */

/** The numbers the surface is made of, as they glide between two specs. */
interface Form {
  height: number;
  profile: number[];
  ribs: number;
  depth: number;
  twist: number;
}

const PROFILE_STEPS = 24;

/** A smooth curve through the profile (Catmull-Rom), at even steps. */
function smooth(profile: number[]) {
  const at = (i: number) =>
    profile[Math.min(profile.length - 1, Math.max(0, i))];
  return Array.from({ length: PROFILE_STEPS + 1 }, (_, i) => {
    const x = (i / PROFILE_STEPS) * (profile.length - 1);
    const k = Math.floor(x);
    const t = x - k;
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    const r =
      b +
      0.5 *
        t *
        (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    return Math.max(0.5, r);
  });
}

const formOf = (spec: ModelSpec): Form => ({
  height: spec.height,
  profile: smooth(spec.profile),
  ribs: Math.round(spec.ribs ?? 0),
  depth: spec.ribs ? Math.min(0.2, spec.ribDepth ?? 0.06) : 0,
  twist: spec.twist ?? 0,
});

function radiusAt(form: Form, v: number) {
  const x = Math.min(1, Math.max(0, v)) * PROFILE_STEPS;
  const k = Math.min(PROFILE_STEPS - 1, Math.floor(x));
  return form.profile[k] + (form.profile[k + 1] - form.profile[k]) * (x - k);
}

/** Radius on the outside, ribs included. They fade at the foot and the rim. */
function outerRadius(form: Form, v: number, angle: number) {
  const fade = Math.min(1, v * 10) * Math.min(1, (1 - v) * 9);
  const rib = Math.cos(form.ribs * (angle + form.twist * TAU * v));
  return radiusAt(form, v) * (1 + form.depth * fade * rib);
}

const ROWS = OUTSIDE + RIM + INSIDE + 4;

/** Row by row: under the foot, up the outside, over the rim, down inside. */
function rowAt(form: Form, row: number, angle: number): [number, number] {
  if (row < 2) {
    return [row === 0 ? 0 : outerRadius(form, 0, angle) * 0.94, 0];
  }
  const up = row - 2;
  if (up <= OUTSIDE) {
    const v = up / OUTSIDE;
    // The foot turns in a little, so the object sits on a soft edge.
    return [
      outerRadius(form, v, angle) * (v === 0 ? 0.985 : 1),
      Math.max(0.12, v * form.height),
    ];
  }
  const over = up - OUTSIDE;
  const rim = radiusAt(form, 1);
  if (over <= RIM) {
    const a = (over / RIM) * Math.PI;
    return [
      rim - (WALL / 2) * (1 - Math.cos(a)),
      form.height + Math.sin(a) * WALL * 0.55,
    ];
  }
  const down = (over - RIM) / INSIDE;
  if (down <= 1) {
    const v = 1 - down * (1 - (WALL * 1.6) / form.height);
    return [Math.max(0.2, radiusAt(form, v) - WALL), v * form.height];
  }
  return [0, WALL * 1.6];
}

/** Writes the form into the mesh, normals included. */
function shapeMesh(geometry: BufferGeometry, form: Form) {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const p = position.array as Float32Array;
  const n = normal.array as Float32Array;
  const wide = AROUND + 1;
  for (let row = 0; row < ROWS; row++) {
    for (let i = 0; i < wide; i++) {
      const angle = ((i % AROUND) / AROUND) * TAU;
      const [r, y] = rowAt(form, row, angle);
      const at = (row * wide + i) * 3;
      p[at] = Math.cos(angle) * r;
      p[at + 1] = y;
      p[at + 2] = Math.sin(angle) * r;
    }
  }
  for (let row = 0; row < ROWS; row++) {
    const above = Math.min(ROWS - 1, row + 1) * wide;
    const below = Math.max(0, row - 1) * wide;
    for (let i = 0; i < wide; i++) {
      const next = (row * wide + ((i + 1) % AROUND)) * 3;
      const before = (row * wide + ((i + AROUND - 1) % AROUND)) * 3;
      const up = (above + i) * 3;
      const down = (below + i) * 3;
      const ax = p[up] - p[down];
      const ay = p[up + 1] - p[down + 1];
      const az = p[up + 2] - p[down + 2];
      const bx = p[next] - p[before];
      const by = p[next + 1] - p[before + 1];
      const bz = p[next + 2] - p[before + 2];
      const x = ay * bz - az * by;
      const y = az * bx - ax * bz;
      const z = ax * by - ay * bx;
      const length = Math.hypot(x, y, z);
      const at = (row * wide + i) * 3;
      if (length === 0) {
        // The two centres: straight down under the foot, straight up inside.
        n[at] = 0;
        n[at + 1] = row === 0 ? -1 : 1;
        n[at + 2] = 0;
        continue;
      }
      n[at] = x / length;
      n[at + 1] = y / length;
      n[at + 2] = z / length;
    }
  }
  position.needsUpdate = true;
  normal.needsUpdate = true;
}

function meshIndex() {
  const index: number[] = [];
  const wide = AROUND + 1;
  for (let row = 0; row < ROWS - 1; row++) {
    for (let i = 0; i < AROUND; i++) {
      const a = row * wide + i;
      // The first and last rows are a single point, so they need one triangle.
      if (row > 0) {
        index.push(a, a + wide, a + 1);
      }
      if (row < ROWS - 2) {
        index.push(a + 1, a + wide, a + wide + 1);
      }
    }
  }
  return index;
}

/** Moves one form toward another. Returns whether it is still on its way. */
function approach(form: Form, goal: Form, ease: number) {
  let far = 0;
  const step = (from: number, to: number) => {
    far = Math.max(far, Math.abs(to - from));
    return from + (to - from) * ease;
  };
  form.height = step(form.height, goal.height);
  form.profile = form.profile.map((r, i) => step(r, goal.profile[i]));
  form.twist = step(form.twist, goal.twist);
  if (form.ribs === goal.ribs) {
    form.depth = step(form.depth, goal.depth) || 0;
  } else {
    // A new rib count starts from a smooth wall, or the ribs would tear.
    form.depth = step(form.depth, 0);
    if (form.depth < 0.002) {
      form.ribs = goal.ribs;
    }
    far = 1;
  }
  return far > 0.0008;
}

/* ------------------------------------------------------------------ shaders */

// 4×4 Bayer matrix, for edges that break up into pixels.
const DITHER = /* glsl */ `
  float bayer(vec2 pixel) {
    vec2 p = mod(floor(pixel), 4.0);
    vec2 a = mod(p, 2.0);
    vec2 b = floor(p / 2.0);
    float low = a.x * 2.0 + a.y * 3.0 - 4.0 * a.x * a.y;
    float high = b.x * 2.0 + b.y * 3.0 - 4.0 * b.x * b.y;
    return (low * 4.0 + high + 0.5) / 16.0;
  }
`;

const GLAZE_PARS = /* glsl */ `
  uniform float uBuild;
  uniform float uPour;
  uniform float uHeight;
  uniform float uCell;
  uniform vec3 uFrom;
  uniform vec3 uTo;
  uniform float uFromShine;
  uniform float uToShine;
  varying vec3 vLocal;
  ${DITHER}
  float glazed() {
    float turn = atan(vLocal.z, vLocal.x);
    // Thin runs race ahead of the sheet, each at its own pace.
    float runs = pow(0.5 + 0.5 * sin(turn * 11.0 + sin(turn * 3.0) * 1.6), 5.0);
    float pace = 0.45 + 0.55 * sin(turn * 4.0 + 0.8) * sin(turn * 2.0);
    float reach = 0.03 * sin(turn * 5.0) + 0.24 * runs * pace;
    float high = vLocal.y / uHeight;
    return smoothstep(-0.006, 0.006, high - (uPour - reach));
  }
`;

const POINTS_VERTEX = /* glsl */ `
  uniform float uBuild;
  uniform float uTime;
  uniform float uSize;
  uniform float uSpread;
  attribute vec3 aFrom;
  attribute float aAt;
  attribute float aSeed;
  varying float vAlpha;
  void main() {
    float land = clamp((uBuild - aAt + 0.42) / 0.36 - aSeed * 0.18, 0.0, 1.0);
    float eased = land * land * (3.0 - 2.0 * land);
    float turn = uTime * (0.25 + aSeed * 0.35) + (1.0 - eased) * 1.6;
    float c = cos(turn);
    float s = sin(turn);
    vec3 cloud = vec3(aFrom.x * c - aFrom.z * s, aFrom.y, aFrom.x * s + aFrom.z * c);
    cloud.y += sin(uTime * 0.7 + aSeed * 20.0) * 0.6;
    vec3 place = mix(cloud * uSpread, position, eased);
    vAlpha = 1.0 - smoothstep(aAt + 0.02, aAt + 0.1, uBuild);
    vec4 seen = modelViewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = uSize * (0.75 + aSeed * 0.5);
  }
`;

const POINTS_FRAGMENT = /* glsl */ `
  uniform vec3 uInk;
  uniform float uShow;
  varying float vAlpha;
  void main() {
    float alpha = vAlpha * uShow * 0.7;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(uInk, alpha);
  }
`;

const SHADOW_FRAGMENT = /* glsl */ `
  uniform vec3 uInk;
  uniform float uShow;
  uniform float uCell;
  varying vec2 vUv;
  ${DITHER}
  void main() {
    float away = length(vUv - 0.5) * 2.0;
    float dark = pow(1.0 - clamp(away, 0.0, 1.0), 1.4) * 0.8 * uShow;
    if (dark < bayer(gl_FragCoord.xy / uCell)) discard;
    gl_FragColor = vec4(uInk, 0.55);
  }
`;

const SHADOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/* -------------------------------------------------------------------- scene */

interface Scene {
  /** Moves to a new spec. The first call builds the object from the cloud. */
  show: (spec: ModelSpec) => void;
  play: (on: boolean) => void;
  turn: (dx: number, dy: number) => void;
  hold: (on: boolean) => void;
  stl: () => Promise<Blob>;
  dispose: () => void;
}

interface SceneOptions {
  canvas: HTMLCanvasElement;
  still: boolean;
  onBuilt: () => void;
  /** Height in centimetres, and where the foot and rim are, 0 to 1. */
  onMeasure: (
    height: number,
    top: number,
    bottom: number,
    show: number
  ) => void;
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

/** Loads three.js on first use, so it stays out of your main bundle. */
async function createScene({
  canvas,
  still,
  onBuilt,
  onMeasure,
}: SceneOptions): Promise<Scene> {
  // Named one by one, so your bundler drops the rest of three.js.
  const {
    BufferAttribute,
    BufferGeometry,
    Color,
    DirectionalLight,
    DoubleSide,
    Group,
    Mesh,
    MeshPhysicalMaterial,
    NeutralToneMapping,
    PMREMGenerator,
    PerspectiveCamera,
    PlaneGeometry,
    Points,
    Scene,
    ShaderMaterial,
    Vector3,
    WebGLRenderer,
  } = await import("three");
  const { RoomEnvironment } = await import(
    "three/addons/environments/RoomEnvironment.js"
  );

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const density = () => Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(density());
  renderer.toneMapping = NeutralToneMapping;

  const scene = new Scene();
  const room = new RoomEnvironment();
  const baker = new PMREMGenerator(renderer);
  const light = baker.fromScene(room, 0.03);
  scene.environment = light.texture;
  scene.environmentIntensity = 0.62;
  const key = new DirectionalLight("#fff4e6", 1.9);
  key.position.set(-3, 4, 3.5);
  scene.add(key);

  const camera = new PerspectiveCamera(24, 1, 0.1, 40);
  const stand = new Group();
  const model = new Group();
  stand.add(model);
  scene.add(stand);

  const cell = { value: 2 * density() };
  const ink = { value: new Color("#18181b") };
  const shared: Record<string, IUniform> = {
    uBuild: { value: still ? 2 : -0.5 },
    uPour: { value: -1 },
    uHeight: { value: 28 },
    uCell: cell,
    uFrom: { value: new Color(CLAY) },
    uTo: { value: new Color(CLAY) },
    uFromShine: { value: 0 },
    uToShine: { value: 0 },
  };

  const geometry = new BufferGeometry();
  const size = ROWS * (AROUND + 1) * 3;
  for (const name of ["position", "normal"]) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(size), 3));
  }
  geometry.setIndex(meshIndex());

  const material = new MeshPhysicalMaterial({
    roughness: 0.8,
    clearcoat: 0,
    side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvLocal = position;"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLAZE_PARS}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float edge = uBuild - vLocal.y / uHeight;
        if (edge < bayer(gl_FragCoord.xy / uCell) * 0.12) discard;
        float wet = glazed();
        float shine = mix(uFromShine, uToShine, wet);
        diffuseColor.rgb = mix(uFrom, uTo, wet);
        // Glaze runs thin over the lip and lets the clay through.
        float lip = smoothstep(0.975, 1.0, vLocal.y / uHeight) * shine;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.24, 0.14), lip * 0.75);
        // Specks of iron in the clay.
        vec3 grain = floor(vLocal * 5.0);
        float speck = fract(sin(dot(grain, vec3(12.99, 78.23, 37.72))) * 43758.5);
        diffuseColor.rgb *= 1.0 - step(0.985, speck) * 0.35 * (1.0 - shine * 0.6);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = mix(roughness, 0.16, shine);"
      );
  };
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  model.add(mesh);

  const dots = new BufferGeometry();
  const seeds = Float32Array.from({ length: POINTS }, () => Math.random());
  const heights = Float32Array.from({ length: POINTS }, () => Math.random());
  const cloud = new Float32Array(POINTS * 3);
  for (let i = 0; i < POINTS; i++) {
    const angle = Math.random() * TAU;
    const r = 5 + Math.sqrt(Math.random()) * 12;
    cloud.set(
      [Math.cos(angle) * r, Math.random() * 28, Math.sin(angle) * r],
      i * 3
    );
  }
  dots.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(POINTS * 3), 3)
  );
  dots.setAttribute("aFrom", new BufferAttribute(cloud, 3));
  dots.setAttribute("aAt", new BufferAttribute(heights, 1));
  dots.setAttribute("aSeed", new BufferAttribute(seeds, 1));
  const dotMaterial = new ShaderMaterial({
    vertexShader: POINTS_VERTEX,
    fragmentShader: POINTS_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uBuild: shared.uBuild,
      uTime: { value: 0 },
      uSize: cell,
      uSpread: { value: 1 },
      uInk: ink,
      uShow: { value: 0 },
    },
  });
  const points = new Points(dots, dotMaterial);
  points.frustumCulled = false;
  points.visible = !still;
  model.add(points);

  const shadowMaterial = new ShaderMaterial({
    vertexShader: SHADOW_VERTEX,
    fragmentShader: SHADOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: { uInk: ink, uShow: { value: 0 }, uCell: cell },
  });
  const shadow = new Mesh(new PlaneGeometry(1, 1), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -1;
  stand.add(shadow);

  let form: Form | null = null;
  let goal: Form | null = null;
  let glaze: string | undefined;
  let moving = false;
  let built = still;
  let fit = 0.09;
  let spin = 0;
  let tilt = 0.24;
  let speed = still ? 0 : IDLE_SPIN;
  let held = false;
  let frame = 0;
  let last = 0;

  const reach = (f: Form) => Math.max(...f.profile);
  const wantedFit = (f: Form) =>
    Math.min(2.2 / f.height, 2.3 / (reach(f) * 2 + 2));

  const place = (now: Form) => {
    shapeMesh(geometry, now);
    shared.uHeight.value = now.height;
    shadow.scale.setScalar(Math.max(now.profile[0], reach(now) * 0.72) * 3.1);
  };

  const dip = (next?: string) => {
    shared.uTo.value.set(next ?? CLAY);
    shared.uToShine.value = next ? 1 : 0;
    glaze = next;
  };

  /** The first object: every point of the cloud gets a spot on its wall. */
  const begin = (first: Form) => {
    fit = wantedFit(first);
    place(first);
    const spots = dots.getAttribute("position");
    for (let i = 0; i < POINTS; i++) {
      const angle = seeds[i] * TAU * 97;
      const r = outerRadius(first, heights[i], angle) * 1.004;
      spots.setXYZ(
        i,
        Math.cos(angle) * r,
        heights[i] * first.height,
        Math.sin(angle) * r
      );
    }
    spots.needsUpdate = true;
    shared.uBuild.value = still ? 2 : -0.12;
    if (still) {
      onBuilt();
    }
  };

  const show = (spec: ModelSpec) => {
    goal = formOf(spec);
    if (!form) {
      form = formOf(spec);
      begin(form);
      dip(spec.glaze);
      return;
    }
    moving = true;
    if (spec.glaze !== glaze) {
      // The colour on the pot becomes the one being poured over.
      shared.uFrom.value.copy(shared.uTo.value);
      shared.uFromShine.value = shared.uToShine.value;
      shared.uPour.value = still ? -1 : 1.3;
      dip(spec.glaze);
    }
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w && h) {
      renderer.setPixelRatio(density());
      cell.value = 2 * density();
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  };
  const observer = new ResizeObserver(() => {
    resize();
    draw(0);
  });

  const measure = new Vector3();
  const levelOf = (y: number) => {
    measure.set(0, y, 0).applyMatrix4(stand.matrixWorld).project(camera);
    return (1 - measure.y) / 2;
  };

  /** The solid wall climbs through the points until it reaches the rim. */
  const build = (dt: number) => {
    shared.uBuild.value += (dt / BUILD_SECONDS) * 1.3;
    if (shared.uBuild.value > 1.25) {
      built = true;
      points.visible = false;
      shared.uBuild.value = 2;
      onBuilt();
    }
  };

  /** How much of the way to go in `dt`, or all of it with less motion. */
  const share = (rate: number, dt: number) =>
    still ? 1 : 1 - Math.exp(-dt * rate);

  const reshape = (now: Form, next: Form, dt: number) => {
    if (!built) {
      build(dt);
    }
    if (moving) {
      moving = approach(now, next, share(5, dt));
      place(now);
    }
    fit += (wantedFit(now) - fit) * share(4, dt);
    shadowMaterial.uniforms.uShow.value = Math.min(
      1,
      Math.max(0, shared.uBuild.value * 2)
    );
  };

  const advance = (dt: number) => {
    const uniforms = dotMaterial.uniforms;
    uniforms.uTime.value += dt;
    uniforms.uShow.value = Math.min(1, uniforms.uShow.value + dt * 2);
    if (form && goal) {
      reshape(form, goal, dt);
    }
    if (shared.uPour.value > -0.3) {
      shared.uPour.value -= (dt / POUR_SECONDS) * 1.6;
    }
    if (!held) {
      speed += ((still ? 0 : IDLE_SPIN) - speed) * (1 - Math.exp(-dt * 2.2));
      spin += speed * dt;
    }
  };

  const draw = (dt: number) => {
    advance(dt);
    ink.value.setStyle(getComputedStyle(canvas).color);
    model.rotation.y = spin;
    stand.scale.setScalar(fit);
    const height = form?.height ?? 28;
    stand.position.y = (-height * fit) / 2 + 0.03;
    const far = 6.9;
    camera.position.set(0, Math.sin(tilt) * far, Math.cos(tilt) * far);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    if (form) {
      onMeasure(height, levelOf(height), levelOf(0), built ? 1 : 0);
    }
  };

  const tick = (time: number) => {
    draw(Math.min(0.05, (time - last) / 1000));
    last = time;
    frame = requestAnimationFrame(tick);
  };

  resize();
  observer.observe(canvas);
  const unwatchRatio = watchPixelRatio(() => {
    resize();
    draw(0);
  });

  return {
    show,
    play: (on) => {
      cancelAnimationFrame(frame);
      if (on) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    turn: (dx, dy) => {
      spin += dx * 0.011;
      speed = dx * 0.35;
      tilt = Math.min(0.75, Math.max(-0.02, tilt + dy * 0.004));
    },
    hold: (on) => {
      held = on;
      speed = on ? 0 : Math.min(9, Math.max(-9, speed));
    },
    stl: async () => {
      const { STLExporter } = await import(
        "three/addons/exporters/STLExporter.js"
      );
      const solid = new Mesh(geometry.clone());
      if (goal) {
        shapeMesh(solid.geometry, goal);
      }
      // Printers read millimetres, with Z up.
      solid.scale.setScalar(10);
      solid.rotation.x = Math.PI / 2;
      solid.updateMatrixWorld();
      const data = new STLExporter().parse(solid, { binary: true });
      solid.geometry.dispose();
      return new Blob([data.buffer as ArrayBuffer], { type: "model/stl" });
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      unwatchRatio();
      for (const item of [geometry, dots, shadow.geometry]) {
        item.dispose();
      }
      for (const item of [material, dotMaterial, shadowMaterial]) {
        item.dispose();
      }
      light.dispose();
      baker.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}

/** Owns the scene: loads it in view, plays it on screen, cleans it up. */
function useScene(
  canvas: RefObject<HTMLCanvasElement | null>,
  box: RefObject<HTMLElement | null>,
  options: Pick<SceneOptions, "onBuilt" | "onMeasure">
) {
  const reduceMotion = useReducedMotion();
  const near = useInView(box, { once: true, margin: "200px" });
  const visible = useInView(box, { amount: 0.2 });
  const [scene, setScene] = useState<Scene | null>(null);
  const [failed, setFailed] = useState(false);
  const { onBuilt, onMeasure } = options;

  useEffect(() => {
    const surface = canvas.current;
    if (!(near && surface)) {
      return;
    }
    let current: Scene | null = null;
    let gone = false;
    createScene({
      canvas: surface,
      still: Boolean(reduceMotion),
      onBuilt,
      onMeasure,
    })
      .then((made) => {
        if (gone) {
          made.dispose();
          return;
        }
        current = made;
        setScene(made);
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      current?.dispose();
      setScene(null);
    };
  }, [near, canvas, reduceMotion, onBuilt, onMeasure]);

  useEffect(() => {
    scene?.play(visible);
  }, [scene, visible]);

  return { scene, failed, visible };
}

/* ---------------------------------------------------------------- component */

export default function AI3DModel({
  prompt = DEMO_PROMPT,
  spec: specProp,
  status,
  suggestions = DEMO_SUGGESTIONS,
  onPrompt = interpret,
  fileName = "model",
  className,
  ...props
}: AI3DModelProps) {
  const isDemo = specProp === undefined && status === undefined;
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const reading = useRef<HTMLSpanElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const [spec, setSpec] = useState(
    specProp ?? (isDemo ? DEMO_SPEC : undefined)
  );
  const [said, setSaid] = useState(prompt);
  const [value, setValue] = useState("");
  const [built, setBuilt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const onBuilt = useCallback(() => setBuilt(true), []);
  const onMeasure = useCallback(
    (height: number, top: number, bottom: number, show: number) => {
      if (ruler.current && reading.current) {
        ruler.current.style.top = `${top * 100}%`;
        ruler.current.style.height = `${(bottom - top) * 100}%`;
        ruler.current.style.opacity = String(show);
        reading.current.textContent = `${height.toFixed(0)} cm`;
      }
    },
    []
  );
  const { scene, failed, visible } = useScene(canvas, stage, {
    onBuilt,
    onMeasure,
  });

  useEffect(() => {
    if (specProp) {
      setSpec(specProp);
    }
  }, [specProp]);

  const ready = status !== "generating" && spec !== undefined;
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (visible) {
      setSeen(true);
    }
  }, [visible]);

  useEffect(() => {
    if (scene && ready && seen && spec) {
      scene.show(spec);
    }
  }, [scene, ready, seen, spec]);

  const send = async (text: string) => {
    if (!(text && spec) || busy) {
      return;
    }
    setSaid(text);
    setValue("");
    setNote("");
    setBusy(true);
    try {
      const change = await onPrompt(text, spec);
      if (Object.keys(change).length === 0) {
        setNote("Try a shape, a colour, ribs or a twist.");
      }
      setSpec({ ...spec, ...change });
    } catch {
      setNote("That didn't work. Try again.");
    }
    setBusy(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(value.trim());
  };

  const download = async () => {
    const file = await scene?.stl();
    if (!file) {
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `${fileName}.stl`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const grab = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = { x: event.clientX, y: event.clientY };
    scene?.hold(true);
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const from = pointer.current;
    if (from) {
      scene?.turn(event.clientX - from.x, event.clientY - from.y);
      pointer.current = { x: event.clientX, y: event.clientY };
    }
  };
  const release = () => {
    pointer.current = null;
    scene?.hold(false);
  };

  return (
    <div
      {...props}
      className={cn(
        "flex w-full max-w-md flex-col gap-4 text-zinc-900 dark:text-zinc-100",
        className
      )}
    >
      <div className="grid justify-items-end">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.p
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            className="max-w-[85%] rounded-[20px] rounded-br-md bg-zinc-100 px-3.5 py-2 text-[14px] leading-snug dark:bg-zinc-800"
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            initial={{ opacity: 0, transform: "translateY(8px)" }}
            key={said}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            {said}
          </motion.p>
        </AnimatePresence>
      </div>

      <div
        className={cn(
          "overflow-hidden rounded-[28px] bg-white ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:ring-white/[0.08]",
          "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_40px_-20px_rgb(0_0_0/0.2)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]"
        )}
      >
        <div
          className="relative aspect-[8/7] cursor-grab touch-pan-y select-none active:cursor-grabbing"
          onLostPointerCapture={release}
          onPointerDown={grab}
          onPointerMove={drag}
          ref={stage}
        >
          <canvas
            aria-label={`3D model: ${said}`}
            className="absolute inset-0 size-full text-[#18181b] dark:text-[#d4d4d8]"
            ref={canvas}
            role="img"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-5 flex items-center opacity-0 transition-opacity duration-300"
            ref={ruler}
          >
            <span
              className="mr-2 text-[12px] text-zinc-500 tabular-nums dark:text-zinc-400"
              ref={reading}
            />
            <span className="h-full w-1.5 border-zinc-300 border-y border-r dark:border-zinc-600" />
          </div>
          {failed ? (
            <p className="absolute inset-0 flex items-center justify-center px-10 text-center text-[14px] text-zinc-500 dark:text-zinc-400">
              This browser can't show 3D. Turn on WebGL, or open it in another
              one.
            </p>
          ) : null}
          <button
            aria-label="Download as STL"
            className={cn(
              "absolute top-3 left-3 flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 font-medium text-[13px] text-zinc-500 outline-hidden",
              "transition-[background-color,color,opacity] duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
              built ? "opacity-100" : "pointer-events-none opacity-0"
            )}
            disabled={!built}
            onClick={download}
            onPointerDown={(e) => e.stopPropagation()}
            type="button"
          >
            <Download aria-hidden="true" className="size-3.5" strokeWidth={2} />
            STL
          </button>
        </div>

        <div className="flex flex-col gap-2.5 p-3 pt-0">
          <ul className="flex flex-wrap gap-1.5">
            {suggestions.map((text) => (
              <li key={text}>
                <button
                  className="h-8 cursor-pointer rounded-full px-3 text-[13px] text-zinc-700 outline-hidden ring-1 ring-black/[0.08] transition-[background-color,color,opacity] duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:cursor-default disabled:opacity-40 dark:text-zinc-300 dark:ring-white/[0.1] dark:hover:bg-zinc-800 dark:hover:text-white"
                  disabled={!built || busy}
                  onClick={() => send(text)}
                  type="button"
                >
                  {text}
                </button>
              </li>
            ))}
          </ul>
          <form
            className="flex h-12 items-center gap-2 rounded-full bg-zinc-100 pr-1.5 pl-4 ring-1 ring-transparent transition-shadow duration-150 focus-within:ring-black/15 dark:bg-zinc-800 dark:focus-within:ring-white/20"
            onSubmit={submit}
          >
            <input
              aria-label="Change the model"
              className="min-w-0 flex-1 bg-transparent text-[14px] outline-hidden placeholder:text-zinc-500 dark:placeholder:text-zinc-400 [@media(pointer:coarse)]:text-base"
              onChange={(e) => {
                setValue(e.target.value);
                setNote("");
              }}
              placeholder={note || "Change anything"}
              value={value}
            />
            <button
              aria-label="Send"
              className={cn(
                "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-zinc-900 text-white outline-hidden",
                "shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] transition-[background-color,opacity] duration-150 hover:bg-zinc-800 active:bg-zinc-700 disabled:cursor-default disabled:opacity-25",
                "focus-visible:ring-2 focus-visible:ring-zinc-400/60 dark:bg-white dark:text-zinc-900 dark:active:bg-zinc-300 dark:hover:bg-zinc-200"
              )}
              disabled={!(built && value.trim()) || busy}
              type="submit"
            >
              <ArrowUp
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.25}
              />
            </button>
          </form>
        </div>
        <output className="sr-only">
          {note || (built ? "Model ready" : "")}
        </output>
      </div>
    </div>
  );
}
