"use client";

/**
 * @author: @dorianbaffier
 * @description: Balloon Text
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { type ComponentProps, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface BalloonTextProps {
  text: string;
  /** Foil color, any CSS color. */
  color?: string;
  /** Largest letter size in px. The line shrinks to fit its container. */
  size?: number;
  /** Set false for balloons that ignore the cursor. */
  interactive?: boolean;
  className?: string;
}

// Each letter is solved on a square grid; the glyph fills EM of it, the rest
// is room for the seam.
const GRID = 224;
const EM = 132;
const BASELINE = 156;
// How far the flat welded seam sticks out past the air, in grid px.
const SEAM = 3.2;
const MESH = 40;
// Room around the line for letters that bob, get pushed or fly off.
const BLEED = 90;
const LETTER_GAP = 0.05;
const LINE_EM = 1.12;
const MAX_DPR = 2;

const VERTEX = `#version 300 es
precision highp float;
in vec2 aUv;
uniform sampler2D uShape;
uniform vec2 uRes;
uniform vec2 uAt;
uniform float uScale;
uniform mat3 uSpin;
uniform float uAir;
uniform vec3 uDent;
uniform vec2 uShift;
out vec2 vUv;
out vec4 vRoom;
void main() {
  vUv = aUv;
  float u = max(texture(uShape, aUv).r, 0.0);
  vec2 g = aUv * ${GRID}.0 - uDent.xy;
  float dent = uDent.z * exp(-dot(g, g) / 1100.0);
  float z = sqrt(u) * 0.8 * uAir * (1.0 - dent);
  vec3 p = vec3((aUv - 0.5) * ${GRID}.0, z);
  p.y = -p.y;
  p = uSpin * p;
  float near = 1.0 + p.z * 0.0011;
  vec2 px = uAt + uShift + vec2(p.x, -p.y) * near * uScale;
  vRoom = vec4(px, uRes - px);
  gl_Position = vec4(px / uRes * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y = -gl_Position.y;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vRoom;
out vec4 o;
uniform sampler2D uShape;
uniform sampler2D uCrease;
uniform mat3 uSpin;
uniform float uAir;
uniform float uSlack;
uniform vec3 uDent;
uniform vec3 uTint;
uniform float uFade;
uniform float uShadow;
uniform float uNight;
uniform vec2 uLook;

float box(vec2 p, vec2 c, vec2 half_, float soft) {
  vec2 d = abs(p - c) - half_;
  return smoothstep(soft, -soft, max(d.x, d.y));
}

// The room the foil reflects: a dark floor, a pale wall and three softboxes.
float room(vec3 r) {
  float y = r.y + uLook.y * 0.12;
  float x = r.x + uLook.x * 0.18;
  float wall = mix(0.36, 1.0, smoothstep(-0.5, 0.6, y));
  // The horizon is where floor meets wall, and it is the darkest thing here.
  wall *= 1.0 - 0.6 * exp(-pow((y + 0.16 + 0.1 * x) * 5.0, 2.0));
  float floorBounce = 0.5 * smoothstep(-0.35, -0.95, y);
  float key = 1.5 * box(vec2(x, y), vec2(-0.42, 0.62), vec2(0.3, 0.17), 0.05);
  float strip = 0.95 * box(vec2(x, y), vec2(0.74, 0.18), vec2(0.07, 0.42), 0.05);
  float low = 0.42 * box(vec2(x, y), vec2(0.16, -0.66), vec2(0.34, 0.06), 0.07);
  return (wall + floorBounce) * mix(1.0, 0.8, uNight) + key + strip + low;
}

void main() {
  vec4 s = texture(uShape, vUv);
  float edge = s.a + ${SEAM.toFixed(1)};
  // Letters floating off thin out before the canvas ends.
  float inset = min(min(vRoom.x, vRoom.y), min(vRoom.z, vRoom.w));
  float shown = uFade * smoothstep(0.0, 56.0, inset);
  if (uShadow > 0.5) {
    float soft = smoothstep(-15.0, 9.0, s.a);
    float a = soft * soft * mix(0.2, 0.5, uNight) * shown;
    o = vec4(uTint * 0.12 * a, a);
    return;
  }
  float aa = clamp(fwidth(s.a), 0.2, 2.0);
  float alpha = smoothstep(-aa * 0.5, aa * 0.5, edge) * shown;
  if (alpha < 0.004) discard;

  // The skin follows h = sqrt(u). Working with u keeps the slope finite at
  // the seam, where the foil turns fully sideways.
  float u = max(s.r, 0.0);
  vec2 du = s.gb;
  vec2 g = vUv * ${GRID}.0 - uDent.xy;
  float r2 = dot(g, g);
  float dent = uDent.z * exp(-r2 / 1100.0);
  float keep = 1.0 - dent;
  vec2 dDent = -dent * g * 2.0 / 1100.0;
  du = keep * keep * du - 2.0 * u * keep * dDent;
  u *= keep * keep;
  float h2 = 2.0 * sqrt(u);

  vec2 crease = texture(uCrease, vUv).rg;
  // Foil pulled into a dent puckers around it.
  float around = atan(g.y, g.x);
  float ring = uDent.z * exp(-pow((sqrt(r2) - 30.0) / 15.0, 2.0));
  vec2 pucker = vec2(-g.y, g.x) / max(sqrt(r2), 1.0)
    * cos(around * 11.0 + sin(around * 3.0) * 1.7) * ring * 0.4;

  float slack = 0.55 + uSlack * 1.7;
  float bulge = max(h2, 2.4);
  vec2 slope = 0.8 * uAir * du + (crease * slack + pucker) * bulge;
  vec3 n = normalize(vec3(-slope.x, slope.y, max(h2, 0.9)));
  // The seam is flat foil, crimped by the weld.
  float flat_ = smoothstep(0.9, -0.5, s.a);
  vec3 seam = normalize(vec3(-crease.x * 1.4, crease.y * 1.4, 1.0));
  n = normalize(mix(n, seam, flat_));
  n = uSpin * n;

  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float light = room(r);
  float fres = pow(1.0 - max(n.z, 0.0), 4.0);
  // Metal tints what it mirrors, and tints it twice in the dark parts where
  // foil mirrors foil. Lamps burn out to white.
  vec3 deep = uTint * mix(uTint, vec3(1.0), 0.45);
  vec3 col = mix(deep, uTint, smoothstep(0.1, 0.6, light)) * light * 1.12;
  col = mix(col, vec3(1.0), smoothstep(1.05, 1.95, light) * 0.94);
  col += (vec3(1.0) - uTint) * fres * 0.22 * light;
  // The weld line, and the shade the air throws on it.
  float weld = exp(-pow((s.a + 0.2) / 0.75, 2.0));
  col *= 1.0 - 0.34 * weld;
  col = mix(col, col * 0.82 + uTint * 0.14, flat_);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.92));
  o = vec4(col * alpha, alpha);
}`;

// ---------------------------------------------------------------------------
// Turning a letter into a balloon
// ---------------------------------------------------------------------------

interface Shape {
  /** u, du/dx, du/dy and the signed distance to the edge, per grid cell. */
  shape: Float32Array;
  /** Slope of the creases that run in from the seam. */
  crease: Float32Array;
}

/** Repeatable noise, so a letter is always creased the same way. */
function hash(x: number, y: number, seed: number) {
  const a = (x * 0.1031 + seed * 0.317) % 1;
  const b = (y * 0.1147 + seed * 0.171) % 1;
  const s = (a + b * 1.37 + 3.33) * (a * 5.1 + b * 7.7 + 11.13) * 37.7;
  return s - Math.floor(s);
}

function noise(x: number, y: number, seed: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top =
    hash(ix, iy, seed) + (hash(ix + 1, iy, seed) - hash(ix, iy, seed)) * sx;
  const low =
    hash(ix, iy + 1, seed) +
    (hash(ix + 1, iy + 1, seed) - hash(ix, iy + 1, seed)) * sx;
  return top + (low - top) * sy;
}

function blurPass(from: Float32Array, to: Float32Array, step: number) {
  const n = from.length;
  for (let i = 0; i < n; i++) {
    const a = i >= step * 2 ? from[i - step * 2] : 0;
    const b = i >= step ? from[i - step] : 0;
    const d = i + step < n ? from[i + step] : 0;
    const e = i + step * 2 < n ? from[i + step * 2] : 0;
    to[i] = (a + b * 4 + from[i] * 6 + d * 4 + e) / 16;
  }
}

function blur(field: Float32Array, passes: number) {
  const other = new Float32Array(field.length);
  for (let i = 0; i < passes; i++) {
    blurPass(field, other, 1);
    blurPass(other, field, GRID);
  }
}

/** Draws the letter and rounds its corners: a balloon can't hold a sharp one. */
function coverage(char: string, family: string, ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, GRID, GRID);
  ctx.font = `800 ${EM}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.lineWidth = EM * 0.02;
  ctx.fillStyle = "#000";
  ctx.strokeStyle = "#000";
  ctx.fillText(char, GRID / 2, BASELINE);
  ctx.strokeText(char, GRID / 2, BASELINE);
  const { data } = ctx.getImageData(0, 0, GRID, GRID);
  const cover = new Float32Array(GRID * GRID);
  for (let i = 0; i < cover.length; i++) {
    cover[i] = data[i * 4 + 3] / 255;
  }
  blur(cover, 9);
  for (let i = 0; i < cover.length; i++) {
    cover[i] = Math.min(1, Math.max(0, (cover[i] - 0.5) * 7 + 0.5));
  }
  return cover;
}

/** One row or column of the exact distance transform, keeping the nearest. */
function transformLine(
  dist: Float32Array,
  near: Int32Array,
  offset: number,
  stride: number,
  work: { f: Float32Array; z: Float32Array; v: Int32Array; at: Int32Array }
) {
  const { f, z, v, at } = work;
  for (let q = 0; q < GRID; q++) {
    f[q] = dist[offset + q * stride];
    at[q] = near[offset + q * stride];
  }
  let k = 0;
  v[0] = 0;
  z[0] = Number.NEGATIVE_INFINITY;
  z[1] = Number.POSITIVE_INFINITY;
  for (let q = 1; q < GRID; q++) {
    let s = 0;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Number.POSITIVE_INFINITY;
  }
  k = 0;
  for (let q = 0; q < GRID; q++) {
    while (z[k + 1] < q) {
      k++;
    }
    const r = v[k];
    dist[offset + q * stride] = f[r] + (q - r) * (q - r);
    near[offset + q * stride] = at[r];
  }
}

function distances(seed: (i: number) => number) {
  const dist = new Float32Array(GRID * GRID);
  const near = new Int32Array(GRID * GRID);
  for (let i = 0; i < dist.length; i++) {
    dist[i] = seed(i);
    near[i] = i;
  }
  const work = {
    f: new Float32Array(GRID),
    z: new Float32Array(GRID + 1),
    v: new Int32Array(GRID),
    at: new Int32Array(GRID),
  };
  for (let x = 0; x < GRID; x++) {
    transformLine(dist, near, x, GRID, work);
  }
  for (let y = 0; y < GRID; y++) {
    transformLine(dist, near, y * GRID, 1, work);
  }
  return { dist, near };
}

/**
 * Blows the letter up: solves for the surface a skin takes when pressure
 * pushes on it and the seam holds it down. The square root of the answer is
 * a half circle across every stroke, which is what a foil letter looks like.
 */
function inflate(cover: Float32Array) {
  let coarse = new Float32Array(0);
  let from = 0;
  for (const cell of [8, 4, 2, 1]) {
    const n = GRID / cell;
    const u = new Float32Array(n * n);
    const c = new Float32Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        c[y * n + x] =
          cover[
            Math.min(GRID - 1, y * cell + Math.floor(cell / 2)) * GRID +
              Math.min(GRID - 1, x * cell + Math.floor(cell / 2))
          ];
        if (from) {
          u[y * n + x] = coarse[Math.floor(y / 2) * from + Math.floor(x / 2)];
        }
      }
    }
    relax(u, c, n, cell, cell === 1 ? 26 : 44);
    coarse = u;
    from = n;
  }
  return coarse;
}

function relax(
  u: Float32Array,
  c: Float32Array,
  n: number,
  cell: number,
  rounds: number
) {
  const push = 2 * cell * cell;
  for (let round = 0; round < rounds; round++) {
    for (let color = 0; color < 2; color++) {
      for (let y = 1; y < n - 1; y++) {
        for (let x = 1 + ((y + color) % 2); x < n - 1; x += 2) {
          const i = y * n + x;
          const next =
            (u[i - 1] + u[i + 1] + u[i - n] + u[i + n] + push * c[i]) /
            (4 + 60 * (1 - c[i]));
          u[i] += (next - u[i]) * 1.55;
        }
      }
    }
  }
}

function balloon(cover: Float32Array, seed: number): Shape {
  const FAR = 2e5;
  // Partly covered cells hold the edge, so they start the transform with the
  // part of a pixel they're short of.
  const inside = distances((i) =>
    cover[i] >= 1 ? FAR : Math.max(0, cover[i] - 0.5) ** 2
  );
  const outside = distances((i) =>
    cover[i] <= 0 ? FAR : Math.max(0, 0.5 - cover[i]) ** 2
  );
  const u = inflate(cover);
  const cells = GRID * GRID;
  const sdf = new Float32Array(cells);
  const crease = new Float32Array(cells);
  for (let i = 0; i < cells; i++) {
    const d = Math.sqrt(inside.dist[i]) - Math.sqrt(outside.dist[i]);
    sdf[i] = d;
    // Every point asks its nearest bit of seam how it's gathered, so creases
    // run straight in from the edge and fade with the distance.
    if (d < -SEAM * 3) {
      continue;
    }
    const edge = d > 0 ? inside.near[i] : outside.near[i];
    const ex = edge % GRID;
    const ey = Math.floor(edge / GRID);
    const reach = 4 + 15 * noise(ex / 13, ey / 13, seed + 5) ** 2;
    const fold =
      noise(ex / 4.2, ey / 4.2, seed) * 0.65 +
      noise(ex / 9, ey / 9, seed + 9) * 0.5;
    // Broad dimples keep the wide parts from looking like glass.
    const dimple = noise((i % GRID) / 21, i / GRID / 21, seed + 3) * 1.6;
    crease[i] = (fold - 0.57) * 6.2 * Math.exp(-Math.abs(d) / reach) + dimple;
  }
  blur(crease, 2);
  const shape = new Float32Array(cells * 4);
  const slope = new Float32Array(cells * 2);
  const across = (f: Float32Array, i: number, step: number) =>
    ((f[i + step] ?? 0) - (f[i - step] ?? 0)) / 2;
  for (let i = 0; i < cells; i++) {
    shape[i * 4] = u[i];
    shape[i * 4 + 1] = across(u, i, 1);
    shape[i * 4 + 2] = across(u, i, GRID);
    shape[i * 4 + 3] = sdf[i];
    slope[i * 2] = across(crease, i, 1);
    slope[i * 2 + 1] = across(crease, i, GRID);
  }
  return { shape, crease: slope };
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

interface Skin {
  shape: WebGLTexture;
  crease: WebGLTexture;
}

/** One letter in the air. Positions are css px, angles are radians. */
interface Letter {
  id: number;
  char: string;
  skin: Skin | null;
  /** Where it belongs on the line, and where it is. */
  homeX: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Tilt around x and y, and turn around z, each on its own spring. */
  tilt: [number, number, number];
  spin: [number, number, number];
  /** 0 is flat foil, 1 is full. Overshoots a little as it fills. */
  air: number;
  vAir: number;
  /** Seconds before the pump reaches it. */
  wait: number;
  /** Seconds since it was let go, or -1 while it's on the line. */
  loose: number;
  heading: number;
  dent: number;
  vDent: number;
  dentTo: number;
  dentAt: [number, number];
  phase: number;
}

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

/** Column-major rotation for the shader: turn, then tilt. */
function rotation([ax, ay, az]: [number, number, number]) {
  const [sx, cx] = [Math.sin(ax), Math.cos(ax)];
  const [sy, cy] = [Math.sin(ay), Math.cos(ay)];
  const [sz, cz] = [Math.sin(az), Math.cos(az)];
  return new Float32Array([
    cy * cz,
    sx * sy * cz + cx * sz,
    -cx * sy * cz + sx * sz,
    -cy * sz,
    -sx * sy * sz + cx * cz,
    cx * sy * sz + sx * cz,
    sy,
    -sx * cy,
    cx * cy,
  ]);
}

interface Painter {
  skin: (shape: Shape) => Skin | null;
  /** The canvas in device and CSS pixels, and its overhang on each side. */
  size: (
    w: number,
    h: number,
    cssW: number,
    cssH: number,
    side: number
  ) => void;
  clear: () => void;
  letter: (letter: Letter, scale: number, shadow: boolean) => void;
  light: (
    tint: [number, number, number],
    night: number,
    look: [number, number]
  ) => void;
  destroy: () => void;
}

function createPainter(gl: WebGL2RenderingContext): Painter | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!(vertex && fragment && program)) {
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aUv");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }

  // A grid of triangles, so the skin has real depth when a letter tilts.
  const points: number[] = [];
  for (let y = 0; y < MESH; y++) {
    for (let x = 0; x < MESH; x++) {
      const [a, b, c, d] = [x, x + 1, y, y + 1].map((v) => v / MESH);
      points.push(a, c, b, c, a, d, a, d, b, c, b, d);
    }
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook.
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const loc = {
    res: at("uRes"),
    at: at("uAt"),
    scale: at("uScale"),
    spin: at("uSpin"),
    air: at("uAir"),
    slack: at("uSlack"),
    dent: at("uDent"),
    shift: at("uShift"),
    tint: at("uTint"),
    fade: at("uFade"),
    shadow: at("uShadow"),
    night: at("uNight"),
    look: at("uLook"),
  };
  gl.uniform1i(at("uShape"), 0);
  gl.uniform1i(at("uCrease"), 1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let side = 0;
  const made: WebGLTexture[] = [];
  const field = (data: Float32Array, wide: boolean) => {
    const tex = gl.createTexture();
    if (!tex) {
      return null;
    }
    made.push(tex);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      wide ? gl.RGBA16F : gl.RG16F,
      GRID,
      GRID,
      0,
      wide ? gl.RGBA : gl.RG,
      gl.FLOAT,
      data
    );
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    return tex;
  };

  return {
    skin: (data) => {
      const shape = field(data.shape, true);
      const crease = field(data.crease, false);
      return shape && crease ? { shape, crease } : null;
    },
    size: (w, h, cssW, cssH, bleed) => {
      side = bleed;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(loc.res, cssW, cssH);
    },
    clear: () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    light: (tint, night, look) => {
      gl.uniform3f(loc.tint, ...tint);
      gl.uniform1f(loc.night, night);
      gl.uniform2f(loc.look, ...look);
    },
    letter: (letter, scale, shadow) => {
      if (!letter.skin) {
        return;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, letter.skin.shape);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, letter.skin.crease);
      const air = Math.max(0, letter.air);
      // Foil draws in as it fills, and a squeezed balloon swells elsewhere.
      const swell = 1.05 - 0.05 * Math.min(air, 1) + letter.dent * 0.025;
      const fade =
        letter.loose < 0
          ? Math.min(1, air * 5)
          : Math.min(1, Math.max(0, (1.5 - letter.loose) * 3));
      gl.uniform2f(loc.at, letter.x + side, letter.y + BLEED);
      gl.uniform1f(loc.scale, scale * swell);
      gl.uniformMatrix3fv(loc.spin, false, rotation(letter.tilt));
      gl.uniform1f(loc.air, 0.08 + 0.92 * air);
      gl.uniform1f(loc.slack, Math.max(0, 1 - air) + letter.dent * 0.25);
      gl.uniform3f(loc.dent, letter.dentAt[0], letter.dentAt[1], letter.dent);
      gl.uniform1f(loc.fade, fade);
      gl.uniform1f(loc.shadow, shadow ? 1 : 0);
      const drop = shadow ? scale * 13 : 0;
      gl.uniform2f(loc.shift, drop * 0.35, drop);
      gl.drawArrays(gl.TRIANGLES, 0, points.length / 2);
    },
    destroy: () => {
      for (const tex of made) {
        gl.deleteTexture(tex);
      }
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
}

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

let nextId = 0;

function makeLetter(char: string, wait: number): Letter {
  nextId += 1;
  const side = hash(nextId, 1, 2) - 0.5;
  return {
    id: nextId,
    char,
    skin: null,
    homeX: 0,
    x: Number.NaN,
    y: 0,
    vx: 0,
    vy: 0,
    tilt: [0.2, side * 0.6, side * 0.5],
    spin: [0, 0, 0],
    air: 0,
    vAir: 0,
    wait,
    loose: -1,
    heading: 0,
    dent: 0,
    vDent: 0,
    dentTo: 0,
    dentAt: [GRID / 2, GRID / 2],
    phase: hash(nextId, 4, 7) * 6.28,
  };
}

/** A balloon let go: air rushes out one end and it corkscrews away. */
function flyOff(l: Letter, dt: number) {
  l.loose += dt;
  l.air = Math.max(0, 1 - l.loose / 1.15);
  const thrust = 2600 * l.air;
  l.heading += (Math.sin(l.loose * 13 + l.phase) * 9 + 3.5) * dt;
  l.vx += Math.cos(l.heading) * thrust * dt;
  l.vy += (Math.sin(l.heading) * thrust + 900 * (1 - l.air)) * dt;
  l.vx *= Math.exp(-3 * dt);
  l.vy *= Math.exp(-3 * dt);
  l.x += l.vx * dt;
  l.y += l.vy * dt;
  l.tilt[2] += (7 + Math.sin(l.loose * 17) * 8) * dt * (0.3 + l.air);
  l.tilt[1] = Math.sin(l.loose * 21 + l.phase) * 0.6;
  l.tilt[0] = Math.cos(l.loose * 16) * 0.5;
}

/** On the line: each letter hangs in place on soft springs. */
function hang(l: Letter, dt: number, time: number, homeY: number) {
  if (l.wait > 0) {
    l.wait -= dt;
  } else if (l.skin) {
    l.vAir += ((1 - l.air) * 130 - l.vAir * 13) * dt;
    l.air += l.vAir * dt;
  }
  const bob = Math.sin(time * 1.1 + l.phase) * 2.2;
  l.vx += ((l.homeX - l.x) * 70 - l.vx * 6.5) * dt;
  l.vy += ((homeY + bob - l.y) * 70 - l.vy * 6.5) * dt;
  l.x += l.vx * dt;
  l.y += l.vy * dt;
  const rest = [
    Math.sin(time * 0.9 + l.phase * 2) * 0.05 + l.vy * 0.0009,
    Math.sin(time * 0.7 + l.phase) * 0.09 + l.vx * 0.0011,
    Math.sin(time * 0.8 + l.phase * 1.7) * 0.03 + l.vx * 0.0006,
  ];
  for (let i = 0; i < 3; i++) {
    l.spin[i] += ((rest[i] - l.tilt[i]) * 60 - l.spin[i] * 5.5) * dt;
    l.tilt[i] += l.spin[i] * dt;
  }
  l.vDent += ((l.dentTo - l.dent) * 420 - l.vDent * 19) * dt;
  l.dent += l.vDent * dt;
}

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** Splits into user-perceived characters, so emoji and accents stay whole. */
function splitGraphemes(value: string): string[] {
  return segmenter
    ? Array.from(segmenter.segment(value), (s) => s.segment)
    : Array.from(value);
}

/** Keeps the letters both words share and lets the rest go. */
function reconcile(letters: Letter[], text: string) {
  const kept = letters.filter((l) => l.loose < 0);
  const loose = letters.filter((l) => l.loose >= 0);
  const chars = splitGraphemes(text);
  let head = 0;
  while (
    head < kept.length &&
    head < chars.length &&
    kept[head].char === chars[head]
  ) {
    head++;
  }
  let tail = 0;
  while (
    tail < kept.length - head &&
    tail < chars.length - head &&
    kept.at(-1 - tail)?.char === chars.at(-1 - tail)
  ) {
    tail++;
  }
  const fresh = chars
    .slice(head, chars.length - tail)
    .map((char, i) => makeLetter(char, i * 0.07));
  for (const l of kept.slice(head, kept.length - tail)) {
    if (l.char.trim() && l.skin) {
      l.loose = 0;
      l.heading = -Math.PI / 2 + (hash(l.id, 3, 1) - 0.5) * 2;
      l.dentTo = 0;
      l.dent = 0;
      loose.push(l);
    }
  }
  return {
    line: [...kept.slice(0, head), ...fresh, ...kept.slice(kept.length - tail)],
    loose,
  };
}

/**
 * Any CSS color, oklch and `var()` included, as linear-ish 0 to 1 channels.
 * It is read on `host`, where the variable has its value.
 */
function toRgb(color: string, host: HTMLElement): [number, number, number] {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) {
    return [0.8, 0.8, 0.8];
  }
  const probe = document.createElement("span");
  probe.style.color = color;
  host.append(probe);
  ctx.fillStyle = getComputedStyle(probe).color;
  probe.remove();
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

interface Engine {
  setText: (text: string) => void;
  setColor: (color: string) => void;
  destroy: () => void;
}

interface EngineOptions {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  size: number;
  interactive: boolean;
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

function createEngine({
  stage,
  canvas,
  size,
  interactive,
}: EngineOptions): Engine | null {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
  });
  const painter = gl ? createPainter(gl) : null;
  const pen = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!(gl && painter && pen)) {
    return null;
  }
  pen.canvas.width = GRID;
  pen.canvas.height = GRID;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const skins = new Map<string, Skin | null>();
  let line: Letter[] = [];
  let loose: Letter[] = [];
  let family = getComputedStyle(stage).fontFamily;
  let tint: [number, number, number] = [0.8, 0.8, 0.8];
  let tintTo: [number, number, number] | null = null;
  let width = 0;
  let height = 0;
  let scale = 1;
  let vScale = 0;
  let scaleTo = 1;
  let raf = 0;
  let last = 0;
  let time = 0;
  let onScreen = true;
  const look: [number, number] = [0, 0];
  const lookTo: [number, number] = [0, 0];
  let pressed: Letter | null = null;
  let hand = { x: 0, y: 0, t: 0 };

  const skinFor = (char: string) => {
    if (!char.trim()) {
      return null;
    }
    const known = skins.get(char);
    if (known !== undefined) {
      return known;
    }
    const seed = (char.codePointAt(0) ?? 0) % 97;
    const skin = painter.skin(balloon(coverage(char, family, pen), seed));
    skins.set(char, skin);
    return skin;
  };

  const layout = () => {
    pen.font = `800 ${EM}px ${family}`;
    const gap = EM * LETTER_GAP;
    const widths = line.map((l) =>
      l.char.trim() ? pen.measureText(l.char).width + gap : EM * 0.3
    );
    const total = Math.max(
      1,
      widths.reduce((sum, w) => sum + w, 0)
    );
    scaleTo = Math.min(size / EM, (width - 12) / total);
    if (still || line.every((l) => Number.isNaN(l.x))) {
      scale = scaleTo;
    }
    let x = width / 2 - (total * scaleTo) / 2;
    line.forEach((l, i) => {
      l.homeX = x + (widths[i] * scaleTo) / 2;
      x += widths[i] * scaleTo;
      if (Number.isNaN(l.x)) {
        l.x = l.homeX;
        l.y = height / 2 + (still ? 0 : 14);
      }
      if (still) {
        l.skin ??= skinFor(l.char);
        Object.assign(l, { x: l.homeX, y: height / 2, air: 1, wait: 0 });
        l.tilt = [0, 0, 0];
      }
    });
  };

  const paint = () => {
    painter.clear();
    const night = document.documentElement.classList.contains("dark") ? 1 : 0;
    painter.light(tint, night, look);
    const all = [...line, ...loose];
    for (const l of all) {
      painter.letter(l, scale, true);
    }
    for (const l of all) {
      painter.letter(l, scale, false);
    }
  };

  const step = (dt: number) => {
    time += dt;
    vScale += ((scaleTo - scale) * 110 - vScale * 19) * dt;
    scale += vScale * dt;
    for (const l of line) {
      hang(l, dt, time, height / 2);
    }
    for (const l of loose) {
      flyOff(l, dt);
    }
  };

  /** Cutting a letter takes a few ms, so it's one letter a frame. */
  const cutNext = () => {
    const next = line.find((l) => !l.skin && l.char.trim());
    if (next) {
      next.skin = skinFor(next.char);
    }
  };

  const frame = (now: number) => {
    raf = 0;
    cutNext();
    const dt = Math.min((now - (last || now - 16)) / 1000, 1 / 20);
    last = now;
    const steps = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < steps; i++) {
      step(dt / steps);
    }
    loose = loose.filter((l) => l.loose < 1.5);
    const ease = 1 - Math.exp(-dt * 7);
    look[0] += (lookTo[0] - look[0]) * ease;
    look[1] += (lookTo[1] - look[1]) * ease;
    if (tintTo) {
      const to = tintTo;
      tint = tint.map((c, i) => c + (to[i] - c) * ease) as typeof tint;
    }
    paint();
    start();
  };

  const start = () => {
    if (still) {
      paint();
      return;
    }
    if (!raf && onScreen && document.visibilityState === "visible") {
      raf = requestAnimationFrame(frame);
    }
  };

  const resize = () => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (width < 2 || height < 2) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    // As far past the sides as the page allows without scrolling sideways.
    const rect = stage.getBoundingClientRect();
    const page = document.documentElement.clientWidth;
    const side = Math.floor(
      Math.max(0, Math.min(BLEED, rect.left, page - rect.right))
    );
    if (canvas.parentElement) {
      canvas.parentElement.style.inset = `${-BLEED}px ${-side}px`;
    }
    const [w, h] = [width + side * 2, height + BLEED * 2];
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    painter.size(canvas.width, canvas.height, w, h, side);
    layout();
    paint();
  };

  const local = (event: PointerEvent) => {
    const rect = stage.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const under = (x: number, y: number) => {
    const reach = EM * scale * 0.5;
    let best: Letter | null = null;
    let near = reach;
    for (const l of line) {
      const d = Math.abs(l.x - x);
      if (l.skin && d < near && Math.abs(l.y - y) < reach * 1.2) {
        near = d;
        best = l;
      }
    }
    return best;
  };
  const press = (l: Letter, x: number, y: number) => {
    l.dentAt = [GRID / 2 + (x - l.x) / scale, GRID / 2 + (y - l.y) / scale];
  };

  const onMove = (event: PointerEvent) => {
    const { x, y } = local(event);
    const now = performance.now();
    const dt = Math.max(8, now - hand.t);
    const fresh = now - hand.t < 120;
    const vx = fresh ? ((x - hand.x) / dt) * 1000 : 0;
    const vy = fresh ? ((y - hand.y) / dt) * 1000 : 0;
    hand = { x, y, t: now };
    lookTo[0] = (x / width) * 2 - 1;
    lookTo[1] = 1 - (y / height) * 2;
    if (pressed) {
      press(pressed, x, y);
      return;
    }
    // A passing hand moves air: letters near it drift and turn with it.
    const reach = EM * scale * 0.75;
    for (const l of line) {
      const near = Math.exp(-(((l.x - x) ** 2 + (l.y - y) ** 2) / reach ** 2));
      l.vx += Math.max(-900, Math.min(900, vx)) * near * 0.07;
      l.vy += Math.max(-900, Math.min(900, vy)) * near * 0.07;
      l.spin[2] += vx * near * 0.0007;
    }
  };
  const onDown = (event: PointerEvent) => {
    const { x, y } = local(event);
    const l = under(x, y);
    if (!l || pressed || event.button !== 0) {
      return;
    }
    pressed = l;
    stage.setPointerCapture(event.pointerId);
    press(l, x, y);
    l.dentTo = 0.8;
    l.spin[1] += ((x - l.x) / (EM * scale)) * 5;
    l.spin[0] += ((y - l.y) / (EM * scale)) * 5;
    start();
  };
  const onUp = () => {
    if (pressed) {
      pressed.dentTo = 0;
      pressed = null;
    }
    start();
  };
  const onLeave = () => {
    lookTo[0] = 0;
    lookTo[1] = 0;
  };
  if (interactive && !still) {
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    stage.addEventListener("pointerleave", onLeave);
  }

  const resizeObserver = new ResizeObserver(() => {
    resize();
    start();
  });
  resizeObserver.observe(stage);
  const unwatchRatio = watchPixelRatio(() => {
    resize();
    start();
  });
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    last = 0;
    start();
  });
  intersection.observe(stage);
  const onVisibility = () => {
    last = 0;
    start();
  };
  document.addEventListener("visibilitychange", onVisibility);
  const theme = new MutationObserver(() => paint());
  theme.observe(document.documentElement, { attributeFilter: ["class"] });

  let gone = false;
  // The letters are cut from the page's own font, so cut them again once it
  // arrives.
  document.fonts?.ready.then(() => {
    const now = getComputedStyle(stage).fontFamily;
    if (gone || (now === family && document.fonts.size === 0)) {
      return;
    }
    family = now;
    skins.clear();
    for (const l of line) {
      l.skin = null;
    }
    resize();
  });

  return {
    setText: (text) => {
      const next = reconcile([...line, ...loose], text);
      line = next.line;
      loose = still ? [] : next.loose;
      resize();
      start();
    },
    setColor: (color) => {
      tintTo = toRgb(color, stage);
      if (still || line.length === 0) {
        tint = tintTo;
      }
      start();
    },
    destroy: () => {
      gone = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      unwatchRatio();
      intersection.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("pointerleave", onLeave);
      painter.destroy();
    },
  };
}

/** A line of foil balloon letters, cut from the page's own font. */
export function BalloonText({
  text,
  color = "#ff4f9a",
  size = 150,
  interactive = true,
  className,
}: BalloonTextProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!(stage && canvas)) {
      return;
    }
    const engine = createEngine({ stage, canvas, size, interactive });
    engineRef.current = engine;
    setFlat(!engine);
    return () => {
      engineRef.current = null;
      engine?.destroy();
    };
  }, [size, interactive]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new size or mode makes a new engine, which needs the color again.
  useEffect(() => {
    engineRef.current?.setColor(color);
  }, [color, size, interactive]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: same for the text.
  useEffect(() => {
    engineRef.current?.setText(text);
  }, [text, size, interactive]);

  return (
    <div
      className={cn(
        "relative w-full touch-pan-y select-none",
        interactive && "cursor-pointer",
        className
      )}
      ref={stageRef}
      style={{ height: size * LINE_EM }}
    >
      {/* Real text for readers and search, and for browsers without WebGL. */}
      <span
        className={cn(
          flat
            ? "flex h-full items-center justify-center whitespace-pre font-extrabold leading-none"
            : "sr-only"
        )}
        style={flat ? { color, fontSize: size * 0.6 } : undefined}
      >
        {text}
      </span>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{ inset: `${-BLEED}px 0` }}
      >
        <canvas className="block size-full" ref={canvasRef} />
      </div>
    </div>
  );
}

const FOILS = [
  { name: "Pink", value: "#ff4f9a" },
  { name: "Silver", value: "#d9dce3" },
  { name: "Gold", value: "#f2b84b" },
  { name: "Blue", value: "#3f7bff" },
  { name: "Green", value: "#2fc48d" },
];

const MAX_LETTERS = 10;

/** The balloons with a field to type into and foils to pick from. */
export interface BalloonTextDemoProps
  extends Omit<ComponentProps<"div">, "children"> {
  defaultText?: string;
  className?: string;
}

export default function BalloonTextDemo({
  defaultText = "hello",
  className,
  ...props
}: BalloonTextDemoProps) {
  const [text, setText] = useState(defaultText);
  const [foil, setFoil] = useState(FOILS[0]);
  const id = useId();

  return (
    <div
      {...props}
      className={cn(
        "relative flex w-full max-w-2xl flex-col items-center gap-10 overflow-hidden px-4 pt-16 pb-6",
        // Letters on their way out fade at the edges instead of being cut.
        "[mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_1.5rem,black_calc(100%-1.5rem),transparent),linear-gradient(transparent,black_3rem)]",
        className
      )}
    >
      <BalloonText color={foil.value} text={text} />
      <div className="relative flex w-full max-w-sm items-center gap-3 rounded-full border border-zinc-200 bg-white py-1.5 pr-3.5 pl-1.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <label className="sr-only" htmlFor={id}>
          Balloon text
        </label>
        <input
          autoComplete="off"
          className="h-9 min-w-0 flex-1 rounded-full bg-transparent px-3.5 text-sm text-zinc-900 outline-none placeholder:text-zinc-500 focus-visible:bg-zinc-100 dark:text-zinc-100 dark:focus-visible:bg-zinc-800 [@media(pointer:coarse)]:text-base"
          id={id}
          maxLength={MAX_LETTERS}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type a name"
          spellCheck={false}
          type="text"
          value={text}
        />
        <fieldset className="flex items-center gap-1">
          <legend className="sr-only">Foil color</legend>
          {FOILS.map((option) => (
            <label
              className="relative flex size-6 cursor-pointer items-center justify-center"
              key={option.name}
            >
              <input
                checked={option.name === foil.name}
                className="peer sr-only"
                name={`${id}-foil`}
                onChange={() => setFoil(option)}
                type="radio"
                value={option.value}
              />
              <span
                aria-hidden="true"
                className="absolute inset-0.5 rounded-full border-2 border-transparent transition-colors duration-150 peer-checked:border-zinc-900 peer-focus-visible:border-blue-500 dark:peer-checked:border-zinc-100"
              />
              <span
                aria-hidden="true"
                className="size-3.5 rounded-full ring-1 ring-black/10 ring-inset dark:ring-white/15"
                style={{ backgroundColor: option.value }}
              />
              <span className="sr-only">{option.name}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </div>
  );
}
