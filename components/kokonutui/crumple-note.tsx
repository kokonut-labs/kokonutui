"use client";

/**
 * @author: @dorianbaffier
 * @description: Crumple Note
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Trash2, Undo2 } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type * as Three from "three";
import { cn } from "@/lib/utils";

export interface Note {
  id: string;
  title: string;
  body: ReactNode;
  /** Paper color, any CSS color. */
  paper: string;
}

export interface CrumpleNoteProps {
  notes?: Note[];
  onDelete?: (id: string) => void;
  onRestore?: (id: string) => void;
  className?: string;
}

// The sheet is a grid of points held together like paper: it bends anywhere
// and stretches nowhere.
const COLS = 28;
const ROWS = 34;
const COUNT = (COLS + 1) * (ROWS + 1);
const STEP = 1 / 120;
const PASSES = 9;
const GRAVITY = 2900;
// The ball, as a share of the sheet's width.
const BALL = 0.145;
const CRUMPLE_S = 0.72;
const UNFOLD_S = 0.95;
const FLY_S = 0.5;
// How much of its creases a sheet keeps once it's flat again.
const MEMORY = 0.3;
const BLEED = 70;
const CAMERA = 1150;

type Three3 = typeof Three;
type V3 = [number, number, number];

// ---------------------------------------------------------------------------
// Paper
// ---------------------------------------------------------------------------

type Stage = "flat" | "crumple" | "fly" | "rest" | "back" | "unfold";

interface Sheet {
  id: string;
  stage: Stage;
  /** Seconds spent in this stage. */
  clock: number;
  pos: Float32Array;
  old: Float32Array;
  /** The flat sheet, with whatever creases it kept. */
  flat: Float32Array;
  links: Uint16Array;
  lengths: Float32Array;
  /** Ball radius. */
  radius: number;
  reach: number;
  at: V3;
  speed: V3;
  spin: V3;
  slot: number;
  group: Three.Group;
  geometry: Three.BufferGeometry;
  texture: Three.CanvasTexture;
  dispose: () => void;
}

const index = (x: number, y: number) => y * (COLS + 1) + x;

/** The sheet lying flat, and which part of the drawing each point holds. */
function makeGrid(midX: number, midY: number, w: number, h: number) {
  const flat = new Float32Array(COUNT * 3);
  const uv = new Float32Array(COUNT * 2);
  // Points inside sit off the grid, so creases run at any angle.
  const jitter = (n: number, cells: number) =>
    (n + (n % cells ? Math.random() - 0.5 : 0) * 0.62) / cells;
  for (let y = 0; y <= ROWS; y++) {
    for (let x = 0; x <= COLS; x++) {
      const i = index(x, y);
      const u = jitter(x, COLS);
      const v = jitter(y, ROWS);
      flat[i * 3] = midX + (u - 0.5) * w;
      flat[i * 3 + 1] = midY + (0.5 - v) * h;
      uv[i * 2] = u;
      uv[i * 2 + 1] = 1 - v;
    }
  }
  return { flat, uv };
}

function makeFaces() {
  const faces: number[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const [a, b] = [index(x, y), index(x + 1, y)];
      const [c, d] = [index(x, y + 1), index(x + 1, y + 1)];
      // Alternating the cut stops creases from all leaning one way.
      faces.push(...((x + y) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b]));
    }
  }
  return faces;
}

function makeLinks(flat: Float32Array) {
  const pairs: number[] = [];
  const lengths: number[] = [];
  const link = (x: number, y: number, ox: number, oy: number) => {
    const [bx, by] = [x + ox, y + oy];
    if (bx >= 0 && bx <= COLS && by <= ROWS) {
      const [a, b] = [index(x, y), index(bx, by)];
      pairs.push(a, b);
      lengths.push(
        Math.hypot(flat[a * 3] - flat[b * 3], flat[a * 3 + 1] - flat[b * 3 + 1])
      );
    }
  };
  for (let y = 0; y <= ROWS; y++) {
    for (let x = 0; x <= COLS; x++) {
      link(x, y, 1, 0);
      link(x, y, 0, 1);
      link(x, y, 1, 1);
      link(x, y, -1, 1);
    }
  }
  return {
    links: new Uint16Array(pairs),
    lengths: new Float32Array(lengths),
  };
}

function holdTogether(s: Sheet, backwards: boolean) {
  const { pos, links, lengths } = s;
  const n = lengths.length;
  for (let k = 0; k < n; k++) {
    const i = backwards ? n - 1 - k : k;
    const a = links[i * 2] * 3;
    const b = links[i * 2 + 1] * 3;
    const dx = pos[b] - pos[a];
    const dy = pos[b + 1] - pos[a + 1];
    const dz = pos[b + 2] - pos[a + 2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
    const push = ((d - lengths[i]) / d) * 0.5;
    pos[a] += dx * push;
    pos[a + 1] += dy * push;
    pos[a + 2] += dz * push;
    pos[b] -= dx * push;
    pos[b + 1] -= dy * push;
    pos[b + 2] -= dz * push;
  }
}

/**
 * The hand: nothing stays outside its grip, and nothing goes into the desk.
 * Fingers don't press evenly, so the grip is lumpy until it's nearly shut.
 */
function squeeze(s: Sheet, reach: number, firm: number, lumps: number) {
  const { pos } = s;
  const [cx, cy, cz] = s.at;
  for (let i = 0; i < pos.length; i += 3) {
    const dx = pos[i] - cx;
    const dy = pos[i + 1] - cy;
    const dz = pos[i + 2] - cz;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < reach * (1 - lumps)) {
      continue;
    }
    const turn = Math.atan2(dy, dx);
    const grip =
      reach *
      (1 +
        lumps *
          (Math.sin(turn * 3 + s.slot * 2) * 0.6 +
            Math.sin(turn * 5 + 1.3) * 0.4));
    if (d > grip) {
      const k = (1 - grip / d) * firm;
      pos[i] -= dx * k;
      pos[i + 1] -= dy * k;
      pos[i + 2] -= dz * k;
    }
    if (pos[i + 2] < 0) {
      pos[i + 2] *= 0.2;
    }
  }
}

function coast(s: Sheet, keep: number) {
  const { pos, old } = s;
  for (let i = 0; i < pos.length; i++) {
    const v = (pos[i] - old[i]) * keep;
    old[i] = pos[i];
    pos[i] += v;
  }
}

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** A hand closes in two goes: gather the sheet, then crush it. */
function gripAt(t: number, reach: number, ball: number) {
  const gathered = ball * 2.5;
  const first = reach + (gathered - reach) * smooth(t / 0.5);
  return first + (ball - gathered) * smooth((t - 0.52) / 0.48);
}

function stepCrumple(s: Sheet) {
  const t = s.clock / CRUMPLE_S;
  if (s.clock === 0) {
    // The first touch. These small pushes decide where the paper buckles.
    for (let i = 0; i < COUNT; i++) {
      const [x, y] = [s.pos[i * 3], s.pos[i * 3 + 1]];
      s.old[i * 3 + 2] -=
        0.5 +
        0.45 * Math.sin(x * 0.043 + s.slot * 2.1) * Math.cos(y * 0.037) +
        Math.random() * 0.25;
    }
  }
  coast(s, 0.9);
  const grip = gripAt(t, s.reach * 1.08, s.radius);
  // The palm is above the desk, so the edges come up and over the writing.
  s.at[2] =
    14 * smooth(t * 5) + grip * 0.5 * smooth(t * 5) + smooth(t) * s.radius;
  for (let pass = 0; pass < PASSES; pass++) {
    holdTogether(s, pass % 2 === 1);
    squeeze(s, grip, 0.75, 0.26 * (1 - smooth(t / 0.8)));
  }
}

function stepUnfold(s: Sheet) {
  const t = s.clock / UNFOLD_S;
  const pull = 0.004 + 0.3 * smooth(t) ** 2;
  coast(s, 0.9 - 0.5 * smooth(t));
  for (let i = 0; i < s.pos.length; i++) {
    s.pos[i] += (s.flat[i] - s.pos[i]) * pull;
  }
  for (let pass = 0; pass < PASSES; pass++) {
    holdTogether(s, pass % 2 === 1);
  }
  for (let i = 2; i < s.pos.length; i += 3) {
    s.pos[i] = Math.max(s.pos[i], 0);
  }
}

/** From here the ball is solid: points become offsets from its middle. */
function harden(s: Sheet) {
  let [x, y, z] = [0, 0, 0];
  for (let i = 0; i < s.pos.length; i += 3) {
    x += s.pos[i] / COUNT;
    y += s.pos[i + 1] / COUNT;
    z += s.pos[i + 2] / COUNT;
  }
  s.at = [x, y, z];
  for (let i = 0; i < s.pos.length; i += 3) {
    s.pos[i] -= x;
    s.pos[i + 1] -= y;
    s.pos[i + 2] -= z;
    // Where a point ended up in the ball is the crease it keeps.
    const deep = Math.hypot(s.pos[i], s.pos[i + 1], s.pos[i + 2]);
    s.flat[i + 2] = Math.max(0, deep * MEMORY);
  }
  s.old.set(s.pos);
  // Real creases are longer than one cell, so even them out a little.
  for (let y = 1; y < ROWS; y++) {
    for (let x = 1; x < COLS; x++) {
      const z = (ox: number, oy: number) =>
        s.flat[index(x + ox, y + oy) * 3 + 2];
      s.flat[index(x, y) * 3 + 2] =
        z(0, 0) * 0.4 + (z(1, 0) + z(-1, 0) + z(0, 1) + z(0, -1)) * 0.15;
    }
  }
}

/** Back to loose paper, wherever the ball has turned to. */
function loosen(s: Sheet) {
  s.group.updateMatrix();
  const m = s.group.matrix.elements;
  for (let i = 0; i < s.pos.length; i += 3) {
    const [x, y, z] = [s.pos[i], s.pos[i + 1], s.pos[i + 2]];
    s.pos[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    s.pos[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    s.pos[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
  s.old.set(s.pos);
  s.group.position.set(0, 0, 0);
  s.group.rotation.set(0, 0, 0);
}

function launch(s: Sheet, to: V3, seconds: number) {
  s.speed = [
    (to[0] - s.at[0]) / seconds,
    (to[1] - s.at[1]) / seconds + (GRAVITY * seconds) / 2,
    (to[2] - s.at[2]) / seconds,
  ];
}

function goTo(s: Sheet, stage: Stage) {
  s.stage = stage;
  s.clock = 0;
}

// ---------------------------------------------------------------------------
// Turning the note on the page into a texture
// ---------------------------------------------------------------------------

/** Draws a simple element: its color, its rules and every word where it sits. */
function snapshot(el: HTMLElement, scale: number) {
  const canvas = document.createElement("canvas");
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }
  ctx.scale(scale, scale);
  ctx.fillStyle = getComputedStyle(el).backgroundColor;
  ctx.fillRect(0, 0, w, h);
  const box = el.getBoundingClientRect();
  for (const child of el.querySelectorAll<HTMLElement>("*")) {
    const style = getComputedStyle(child);
    const rect = child.getBoundingClientRect();
    const line = Number.parseFloat(style.borderBottomWidth);
    if (line > 0) {
      ctx.fillStyle = style.borderBottomColor;
      ctx.fillRect(
        rect.left - box.left,
        rect.bottom - box.top - line,
        rect.width,
        line
      );
    }
  }
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (!parent) {
      continue;
    }
    const style = getComputedStyle(parent);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.letterSpacing =
      style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
    ctx.fillStyle = style.color;
    for (const word of (node.textContent ?? "").matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const rect = range.getBoundingClientRect();
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
        ctx.measureText(word[0]);
      ctx.fillText(
        word[0],
        rect.left - box.left,
        rect.top - box.top + (rect.height - up - down) / 2 + up
      );
    }
  }
  return canvas;
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

/** Wire paper basket, standing on y = 0. */
function makeBasket(T: Three3, top: number, bottom: number, tall: number) {
  const group = new T.Group();
  const wire = new T.MeshStandardMaterial({ metalness: 0.55, roughness: 0.42 });
  const parts: Three.BufferGeometry[] = [];
  const add = (geometry: Three.BufferGeometry) => {
    const mesh = new T.Mesh(geometry, wire);
    mesh.castShadow = true;
    parts.push(geometry);
    group.add(mesh);
    return mesh;
  };
  const ring = (y: number, thick: number) => {
    const r = bottom + (top - bottom) * (y / tall);
    const mesh = add(new T.TorusGeometry(r, thick, 8, 56));
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y;
  };
  ring(tall, 2.1);
  ring(0.8, 1.7);
  for (let i = 1; i < 6; i++) {
    ring((tall * i) / 6, 0.62);
  }
  const lean = Math.atan2(top - bottom, tall);
  const length = Math.hypot(top - bottom, tall);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const r = (top + bottom) / 2;
    const mesh = add(new T.CylinderGeometry(0.62, 0.62, length, 6));
    mesh.position.set(Math.cos(a) * r, tall / 2, Math.sin(a) * r);
    mesh.rotation.set(0, -a, -lean, "YXZ");
  }
  const base = add(new T.CylinderGeometry(bottom, bottom, 1.2, 40));
  base.position.y = 0.6;
  base.receiveShadow = true;
  return {
    group,
    wire,
    dispose: () => {
      for (const geometry of parts) {
        geometry.dispose();
      }
      wire.dispose();
    },
  };
}

interface Desk {
  /** Crumples the note in `el` and throws it away. */
  toss: (id: string, el: HTMLElement) => void;
  /** Takes the last ball back out and flattens it. */
  fetch: (id: string) => void;
  destroy: () => void;
}

interface DeskOptions {
  T: Three3;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Called when the page should draw a note again, after a new layout. */
  onHandBack: (id: string) => void;
}

function createDesk({ T, stage, canvas, onHandBack }: DeskOptions): Desk {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 200, 2400);
  camera.position.z = CAMERA;

  // Together these light a flat sheet at exactly the color it has on the
  // page, so swapping the note for its mesh doesn't show.
  const sun = new T.DirectionalLight(0xff_ff_ff, 1);
  sun.position.set(-260, 420, 620);
  sun.intensity = (0.7 * Math.PI) / sun.position.clone().normalize().z;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 1.2;
  scene.add(sun, new T.AmbientLight(0xff_f6_f0, 0.32 * Math.PI));

  const shade = new T.ShadowMaterial({ opacity: 0.22 });
  const ground = new T.Mesh(new T.PlaneGeometry(4000, 4000), shade);
  ground.position.z = -1;
  ground.receiveShadow = true;
  scene.add(ground);

  const sheets = new Map<string, Sheet>();
  let basket: ReturnType<typeof makeBasket> | null = null;
  let size = { w: 0, h: 0, top: 50, tall: 100 };
  let sway = 0;
  let vSway = 0;
  let raf = 0;
  let last = 0;
  let gone = false;

  /** Balls in the basket or on their way to it, so quick deletes stack. */
  const inBin = () =>
    Array.from(sheets.values()).filter((s) =>
      ["crumple", "fly", "rest"].includes(s.stage)
    ).length;

  /** Where the nth ball comes to rest, in scene space. */
  const slotAt = (slot: number, radius: number): V3 => {
    const at = basket?.group.position ?? { x: 0, y: 0, z: 0 };
    const [x, y, z] = [
      [-0.32, 0.42, 0.1],
      [0.36, 0.5, 0.15],
      [-0.02, 1.02, 0.25],
      [0.1, 1.5, 0],
    ][slot % 4];
    return [
      at.x + x * size.top,
      at.y + y * size.tall * 0.62 + radius * 0.3,
      at.z + z * size.top,
    ];
  };

  const applyTheme = () => {
    const dark = document.documentElement.classList.contains("dark");
    shade.opacity = dark ? 0.5 : 0.2;
    basket?.wire.color.set(dark ? "#8b8b94" : "#3f3f46");
  };

  const place = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w < 2 || h < 2) {
      return;
    }
    const full = h + BLEED * 2;
    renderer.setSize(w + BLEED * 2, full, false);
    camera.aspect = (w + BLEED * 2) / full;
    camera.fov = (Math.atan(full / 2 / CAMERA) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    const span = Math.max(w, h) * 0.62;
    Object.assign(sun.shadow.camera, {
      left: -span,
      right: span,
      top: span,
      bottom: -span,
      near: 200,
      far: 1500,
    });
    sun.shadow.camera.updateProjectionMatrix();
    const top = Math.min(58, w * 0.135);
    size = { w, h, top, tall: top * 1.85 };
    if (basket) {
      scene.remove(basket.group);
      basket.dispose();
    }
    basket = makeBasket(T, top, top * 0.78, size.tall);
    // Tipped towards you a little, so you see into it.
    basket.group.rotation.x = 0.3;
    basket.group.position.set(w / 2 - top - 14, -h / 2 + 18, top);
    scene.add(basket.group);
    applyTheme();
    for (const s of sheets.values()) {
      if (s.stage === "rest") {
        s.at = slotAt(s.slot, s.radius);
      }
    }
    draw();
  };

  const makeSheet = (id: string, el: HTMLElement): Sheet => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const frame = stage.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const midX = box.left + box.width / 2 - frame.left - frame.width / 2;
    const midY = frame.top + frame.height / 2 - box.top - box.height / 2;
    const { flat, uv } = makeGrid(midX, midY, w, h);
    const pos = flat.slice();
    const geometry = new T.BufferGeometry();
    geometry.setIndex(makeFaces());
    geometry.setAttribute("position", new T.BufferAttribute(pos, 3));
    geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
    geometry.setAttribute(
      "color",
      new T.BufferAttribute(new Float32Array(COUNT * 3).fill(1), 3)
    );
    const texture = new T.CanvasTexture(snapshot(el, 3));
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const look = { flatShading: true, vertexColors: true };
    const front = new T.MeshLambertMaterial({ ...look, map: texture });
    const back = new T.MeshLambertMaterial({
      ...look,
      color: new T.Color().setStyle(getComputedStyle(el).backgroundColor),
      side: T.BackSide,
    });
    const group = new T.Group();
    for (const material of [front, back]) {
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = material === front;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    front.shadowSide = T.DoubleSide;
    scene.add(group);
    return {
      id,
      stage: "flat",
      clock: 0,
      pos,
      old: pos.slice(),
      flat,
      ...makeLinks(flat),
      radius: w * BALL,
      reach: Math.hypot(w, h) / 2,
      at: [midX, midY, 0],
      speed: [0, 0, 0],
      spin: [0, 0, 0],
      slot: sheets.size,
      group,
      geometry,
      texture,
      dispose: () => {
        scene.remove(group);
        geometry.dispose();
        texture.dispose();
        front.dispose();
        back.dispose();
      },
    };
  };

  /** Pushes points to the mesh. Deep folds get less light than the skin. */
  const upload = (s: Sheet) => {
    const color = s.geometry.getAttribute("color") as Three.BufferAttribute;
    const solid = s.stage === "fly" || s.stage === "rest" || s.stage === "back";
    const [cx, cy, cz] = solid ? [0, 0, 0] : s.at;
    const bend = { crumple: s.clock / CRUMPLE_S, unfold: 1 - s.clock / 0.4 }[
      s.stage as string
    ];
    const amount = smooth(bend ?? (solid ? 1 : 0)) * 0.62;
    for (let i = 0; i < COUNT; i++) {
      const d = Math.hypot(
        s.pos[i * 3] - cx,
        s.pos[i * 3 + 1] - cy,
        s.pos[i * 3 + 2] - cz
      );
      const lit = 1 - amount * (1 - smooth(d / s.radius / 1.02 - 0.05));
      color.setXYZ(i, lit, lit, lit);
    }
    color.needsUpdate = true;
    s.geometry.getAttribute("position").needsUpdate = true;
  };

  const draw = () => {
    if (basket) {
      basket.group.rotation.z = sway;
    }
    for (const s of sheets.values()) {
      if (s.stage === "fly" || s.stage === "rest" || s.stage === "back") {
        s.group.position.set(...s.at);
      }
    }
    renderer.render(scene, camera);
  };

  const flight = (s: Sheet, dt: number) => {
    s.speed[1] -= GRAVITY * dt;
    for (let i = 0; i < 3; i++) {
      s.at[i] += s.speed[i] * dt;
    }
    s.group.rotation.x += s.spin[0] * dt;
    s.group.rotation.y += s.spin[1] * dt;
    s.group.rotation.z += s.spin[2] * dt;
  };

  /** Drops into the basket, knocks it, bounces once or twice and stays. */
  const stepFly = (s: Sheet, dt: number) => {
    flight(s, dt);
    if (s.clock < FLY_S) {
      return;
    }
    const [x, y, z] = slotAt(s.slot, s.radius);
    s.speed[0] += ((x - s.at[0]) * 240 - s.speed[0] * 16) * dt;
    s.speed[2] += ((z - s.at[2]) * 240 - s.speed[2] * 16) * dt;
    if (s.at[1] < y) {
      s.at[1] = y;
      const hit = -s.speed[1];
      vSway +=
        (s.at[0] < (basket?.group.position.x ?? 0) ? 1 : -1) * hit * 0.0016;
      s.speed[1] = hit * 0.28;
      s.spin = s.spin.map((v) => v * 0.35) as V3;
      if (hit < 170) {
        s.at = [x, y, z];
        goTo(s, "rest");
      }
    }
  };

  const step = (s: Sheet, dt: number) => {
    if (s.stage === "crumple") {
      stepCrumple(s);
      if (s.clock > CRUMPLE_S) {
        harden(s);
        const mouth = basket?.group.position ?? { x: 0, y: 0, z: 0 };
        launch(s, [mouth.x, mouth.y + size.tall * 1.05, mouth.z + 14], FLY_S);
        s.spin = [-7, 4, -9];
        goTo(s, "fly");
        upload(s);
      }
    } else if (s.stage === "fly") {
      stepFly(s, dt);
    } else if (s.stage === "back") {
      flight(s, dt);
      if (s.clock > FLY_S) {
        loosen(s);
        goTo(s, "unfold");
      }
    } else if (s.stage === "unfold") {
      stepUnfold(s);
      if (s.clock > UNFOLD_S) {
        s.pos.set(s.flat);
        s.old.set(s.flat);
        goTo(s, "flat");
        upload(s);
      }
    }
    s.clock += dt;
  };

  const moving = () =>
    Array.from(sheets.values()).some(
      (s) => s.stage !== "flat" && s.stage !== "rest"
    );

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min((now - (last || now - 16)) / 1000, 1 / 30);
    last = now;
    const steps = Math.max(1, Math.round(dt / STEP));
    for (let i = 0; i < steps; i++) {
      vSway += (-sway * 320 - vSway * 9) * STEP;
      sway += vSway * STEP;
      for (const s of sheets.values()) {
        step(s, STEP);
      }
    }
    for (const s of sheets.values()) {
      if (s.stage === "crumple" || s.stage === "unfold") {
        upload(s);
      }
    }
    draw();
    if (moving() || Math.abs(sway) + Math.abs(vSway) * 0.05 > 0.0006) {
      raf = requestAnimationFrame(frame);
    } else {
      last = 0;
    }
  };

  const wake = () => {
    if (still) {
      // No flight: the sheet is simply in its next place.
      for (let i = 0; i < 1200 && moving(); i++) {
        for (const s of sheets.values()) {
          step(s, STEP);
        }
      }
      sway = 0;
      vSway = 0;
      draw();
    } else if (!raf) {
      raf = requestAnimationFrame(frame);
    }
  };

  place();
  let seen = stage.clientWidth;
  const observer = new ResizeObserver(() => {
    if (!gone && Math.abs(stage.clientWidth - seen) > 0) {
      seen = stage.clientWidth;
      // Flat sheets are pinned to the old layout; let the page draw them.
      for (const [id, s] of sheets) {
        if (s.stage === "flat") {
          s.dispose();
          sheets.delete(id);
          onHandBack(id);
        }
      }
      place();
    }
  });
  observer.observe(stage);
  const theme = new MutationObserver(() => {
    applyTheme();
    draw();
  });
  theme.observe(document.documentElement, { attributeFilter: ["class"] });

  return {
    toss: (id, el) => {
      const s = sheets.get(id) ?? makeSheet(id, el);
      sheets.set(id, s);
      s.slot = inBin();
      s.at = [
        s.flat[index(COLS / 2, ROWS / 2) * 3],
        s.flat[index(COLS / 2, ROWS / 2) * 3 + 1],
        0,
      ];
      goTo(s, "crumple");
      draw();
      wake();
    },
    fetch: (id) => {
      const s = sheets.get(id);
      if (!s) {
        return;
      }
      if (s.stage === "crumple") {
        harden(s);
        loosen(s);
        goTo(s, "unfold");
      } else {
        const mid = index(COLS / 2, ROWS / 2) * 3;
        launch(s, [s.flat[mid], s.flat[mid + 1], s.radius * 2], FLY_S);
        s.spin = [5, -4, 7];
        vSway -= 0.7;
        goTo(s, "back");
      }
      wake();
    },
    destroy: () => {
      gone = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      theme.disconnect();
      for (const s of sheets.values()) {
        s.dispose();
      }
      basket?.dispose();
      ground.geometry.dispose();
      shade.dispose();
      renderer.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// The notes
// ---------------------------------------------------------------------------

export default function CrumpleNote({
  notes = NOTES,
  onDelete,
  onRestore,
  className,
}: CrumpleNoteProps) {
  // Newest last, so Undo takes the ball on top.
  const undoRef = useRef<HTMLButtonElement>(null);
  const [binned, setBinned] = useState<string[]>([]);
  // Notes the scene is drawing. Their page copy stays for screen readers.
  const [drawn, setDrawn] = useState<string[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const deskRef = useRef<Desk | null>(null);
  const papers = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    let live = true;
    let desk: Desk | null = null;
    import("three")
      .then((T) => {
        if (live && stageRef.current && canvasRef.current) {
          desk = createDesk({
            T,
            stage: stageRef.current,
            canvas: canvasRef.current,
            onHandBack: (id) =>
              setDrawn((ids) => ids.filter((other) => other !== id)),
          });
          deskRef.current = desk;
        }
      })
      .catch(() => {
        // No WebGL: notes still come and go, without the paper.
      });
    return () => {
      live = false;
      deskRef.current = null;
      desk?.destroy();
    };
  }, []);

  const left = notes.filter((note) => !binned.includes(note.id));
  const top = left[0];
  const empty = !top;

  // The delete button switches off with the last note and would drop the
  // keyboard focus with it, so Undo takes over.
  useEffect(() => {
    if (empty && document.activeElement?.matches("body, :disabled")) {
      undoRef.current?.focus({ preventScroll: true });
    }
  }, [empty]);

  const remove = () => {
    if (!top) {
      return;
    }
    const el = papers.current.get(top.id);
    if (deskRef.current && el) {
      deskRef.current.toss(top.id, el);
      setDrawn((ids) => [...new Set([...ids, top.id])]);
    }
    setBinned((ids) => [...ids, top.id]);
    onDelete?.(top.id);
  };

  const undo = () => {
    const id = binned.at(-1);
    if (id) {
      deskRef.current?.fetch(id);
      setBinned((ids) => ids.slice(0, -1));
      onRestore?.(id);
    }
  };

  return (
    <div className={cn("w-full max-w-lg select-none", className)}>
      <div className="relative h-[23rem]" ref={stageRef}>
        {/* Where the notes were. */}
        <div className="absolute top-6 left-[7%] flex h-[19rem] w-[56%] max-w-60 items-center justify-center rounded-lg border border-zinc-300 border-dashed text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          No notes left
        </div>
        {notes.toReversed().map((note) => {
          const depth = left.indexOf(note);
          const out = depth < 0;
          return (
            <article
              aria-hidden={depth !== 0}
              className={cn(
                "absolute top-6 left-[7%] h-[19rem] w-[56%] max-w-60 origin-bottom p-5 text-zinc-800 sm:p-6",
                "shadow-[0_1px_2px_rgba(0,0,0,0.12),0_6px_16px_-6px_rgba(0,0,0,0.16)]",
                (drawn.includes(note.id) || out) && "opacity-0 shadow-none",
                out && "pointer-events-none"
              )}
              key={note.id}
              ref={(el) => {
                if (el) {
                  papers.current.set(note.id, el);
                } else {
                  papers.current.delete(note.id);
                }
              }}
              style={{ backgroundColor: note.paper }}
            >
              <h3 className="border-zinc-900/15 border-b pb-3 font-semibold text-base tracking-tight">
                {note.title}
              </h3>
              <div className="mt-3 text-[13px] leading-[1.7]">{note.body}</div>
            </article>
          );
        })}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10"
          style={{
            inset: -BLEED,
            width: `calc(100% + ${BLEED * 2}px)`,
            height: `calc(100% + ${BLEED * 2}px)`,
          }}
        >
          <canvas className="block size-full" ref={canvasRef} />
        </div>
      </div>
      <div className="relative z-20 flex items-center gap-2 pl-[7%]">
        <button
          className="inline-flex h-10 items-center gap-2 rounded-full bg-zinc-900 pr-4 pl-3.5 font-medium text-sm text-white outline-none transition-colors duration-150 hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:bg-zinc-100 disabled:text-zinc-500 dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:bg-zinc-900 dark:disabled:text-zinc-500 dark:focus-visible:ring-offset-zinc-950 dark:hover:bg-zinc-300"
          disabled={empty}
          onClick={remove}
          type="button"
        >
          <Trash2 aria-hidden="true" className="size-4" />
          Delete note
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-full px-3.5 font-medium text-sm text-zinc-700 outline-none transition-[background-color,opacity] duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-blue-500 disabled:pointer-events-none disabled:opacity-0 dark:text-zinc-300 dark:hover:bg-zinc-800"
          disabled={binned.length === 0}
          onClick={undo}
          ref={undoRef}
          type="button"
        >
          <Undo2 aria-hidden="true" className="size-4" />
          Undo
        </button>
        <span aria-live="polite" className="sr-only">
          {left.length} {left.length === 1 ? "note" : "notes"} left
        </span>
      </div>
    </div>
  );
}

const NOTES: Note[] = [
  {
    id: "names",
    title: "Name ideas",
    paper: "#ffe7b3",
    body: (
      <>
        <p>Paperclip, Papertrail, Paperboy.</p>
        <p className="mt-3">
          All taken. Also my sister says they sound like a stationery shop, and
          she is right.
        </p>
      </>
    ),
  },
  {
    id: "launch",
    title: "Launch day",
    paper: "#ffd9e4",
    body: (
      <>
        <p>Ship at 9, post at 10.</p>
        <p className="mt-3">
          Reply to every comment before lunch. Do not refresh the dashboard
          while people are talking to you.
        </p>
      </>
    ),
  },
  {
    id: "sunday",
    title: "Sunday",
    paper: "#d5ecff",
    body: (
      <>
        <p>Long run, then eggs.</p>
        <p className="mt-3">
          Call grandma about the train. She will say she already bought the
          tickets.
        </p>
      </>
    ),
  },
];
