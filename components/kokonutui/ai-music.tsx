"use client";

/**
 * @author: @kokonutui
 * @description: AI Music
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Pause, Play } from "lucide-react";
import { useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface AIMusicProps
  extends Omit<ComponentProps<"div">, "children" | "title" | "color"> {
  title?: string;
  /** The line under the title: a style, a tempo, the model. */
  detail?: string;
  /** The user's message, drawn as a bubble. Only the demo draws one. */
  prompt?: string;
  /** Leave it out and the demo cuts its own song. */
  status?: "generating" | "ready";
  /** How much of the song is done, 0 to 1. */
  progress?: number;
  /** The finished song. Its host must allow cross-origin reads. */
  src?: string;
  /** Vinyl colour. */
  color?: string;
  /** Colour of the grooves that have played. */
  playedColor?: string;
  onPlayingChange?: (playing: boolean) => void;
  className?: string;
}

const TAU = Math.PI * 2;
/** The disc turns once every 1.33 seconds, as a 45 does. */
const TURNS_PER_SECOND = 0.75;
const MAX_TURNS = 24;
const STEPS_PER_TURN = 220;
// Radii, as a share of the disc's.
const GROOVE_START = 0.945;
const GROOVE_END = 0.44;
const LABEL = 0.36;
// The arm's pivot sits off the disc's top right corner.
const PIVOT = { x: 0.96, y: -0.86 };
const ARM_LENGTH = 1.16;
const REST_RADIUS = 1.13;
const DEMO_CUT_MS = 9000;
const SEEK_SECONDS = 2;
const PEAKS_PER_SECOND = 40;

/* ------------------------------------------------------------ demo song */

const BEAT = 60 / 126;
const DEMO_RATE = 32_000;
type Voice = "guitar" | "bass" | "vibes" | "shaker";
interface Note {
  at: number;
  voice: Voice;
  midi: number;
  gain: number;
}

// Four guitar notes and two bass notes a bar.
const CHORDS = [
  [55, 60, 64, 71, 45, 40],
  [54, 60, 64, 71, 38, 45],
  [54, 59, 62, 69, 43, 38],
  [52, 59, 62, 67, 36, 43],
  [52, 57, 60, 66, 42, 36],
  [51, 57, 60, 66, 35, 42],
  [55, 59, 62, 66, 40, 47],
  [56, 59, 62, 65, 40, 47],
];
// Beat in the song, then the note.
const MELODY = [
  1.5, 76, 2.5, 74, 3, 71, 5, 69, 7.5, 71, 8, 74, 10, 78, 11, 76, 12.5, 71,
  17.5, 72, 18.5, 71, 19, 69, 21, 66, 23.5, 69, 24, 67, 26, 71, 29, 68, 30.5,
  71, 31.5, 74, 33.5, 76, 34.5, 79, 35, 76, 37, 74, 39.5, 72, 40, 71, 41.5, 74,
  43, 78, 44.5, 76, 49.5, 72, 50.5, 76, 51, 72, 53, 71, 54.5, 69, 55.5, 66, 56,
  67, 58, 64,
];
const BARS = 16;
/** Eighth notes in two bars where the guitar plays. */
const COMP = new Set([0, 3, 6, 10, 13]);
const DEMO_SECONDS = BARS * 4 * BEAT + 1.2;

/** Bass on one and three, with a push into each. */
function bassLine(chord: number[], inBar: number, at: number): Note[] {
  const beat = inBar % 4;
  if (beat !== 0 && beat !== 3) {
    return [];
  }
  const fifth = beat === 0 ? inBar > 0 : inBar > 4;
  const midi = chord[fifth ? 5 : 4];
  return [{ at, voice: "bass", midi, gain: beat === 0 ? 0.42 : 0.2 }];
}

/** A small bossa in E minor, note by note. */
function demoScore(): Note[] {
  const notes: Note[] = [];
  for (let eighth = 0; eighth < BARS * 8; eighth++) {
    const bar = Math.floor(eighth / 8);
    const last = bar === BARS - 1;
    const chord = CHORDS[last ? 6 : bar % CHORDS.length];
    const inBar = eighth % 8;
    const at = (eighth / 2) * BEAT;
    if (last && inBar > 0) {
      break;
    }
    if (COMP.has(eighth % 16) || last) {
      chord.slice(0, 4).forEach((midi, i) => {
        // The thumb lands a hair before the fingers.
        notes.push({ at: at + i * 0.008, voice: "guitar", midi, gain: 0.2 });
      });
    }
    notes.push(...bassLine(chord, inBar, at), {
      at,
      voice: "shaker",
      midi: 0,
      gain: inBar % 2 ? 0.05 : 0.025,
    });
  }
  for (let i = 0; i < MELODY.length; i += 2) {
    notes.push({
      at: MELODY[i] * BEAT + 0.012,
      voice: "vibes",
      midi: MELODY[i + 1],
      gain: 0.17,
    });
  }
  return notes;
}

/** Overtones as [multiple, level, decay per second], and length in seconds. */
const TIMBRE: Record<
  Exclude<Voice, "shaker">,
  { partials: [number, number, number][]; length: number; attack: number }
> = {
  guitar: {
    partials: [
      [1, 1, 3.2],
      [2, 0.55, 4.6],
      [3, 0.28, 7],
      [4, 0.14, 10],
      [5, 0.07, 14],
    ],
    length: 1.3,
    attack: 0.004,
  },
  bass: {
    partials: [
      [1, 1, 2.6],
      [2, 0.35, 5],
      [3, 0.1, 9],
    ],
    length: 1.1,
    attack: 0.008,
  },
  vibes: {
    partials: [
      [1, 1, 1.9],
      [4, 0.16, 6],
      [10, 0.03, 16],
    ],
    length: 2,
    attack: 0.003,
  },
};

/** One note, rendered once and reused wherever the score plays it. */
function strike(voice: Voice, midi: number): Float32Array {
  if (voice === "shaker") {
    let before = 0;
    return Float32Array.from({ length: DEMO_RATE * 0.06 }, (_, i) => {
      const white = Math.random() * 2 - 1;
      const high = white - before;
      before = white;
      return high * Math.min(1, i / 160) * Math.exp((-i / DEMO_RATE) * 70);
    });
  }
  const { partials, length, attack } = TIMBRE[voice];
  const pitch = 440 * 2 ** ((midi - 69) / 12);
  return Float32Array.from({ length: DEMO_RATE * length }, (_, i) => {
    const t = i / DEMO_RATE;
    let sum = 0;
    for (const [multiple, level, decay] of partials) {
      sum +=
        level * Math.exp(-decay * t) * Math.sin(TAU * pitch * multiple * t);
    }
    return sum * Math.min(1, t / attack) * Math.min(1, (length - t) * 12);
  });
}

/** Plays the score into samples, with a little room around it. */
function renderDemo() {
  const out = new Float32Array(Math.ceil(DEMO_SECONDS * DEMO_RATE));
  const strikes = new Map<string, Float32Array>();
  for (const { at, voice, midi, gain } of demoScore()) {
    const key = `${voice}${midi}`;
    const sound = strikes.get(key) ?? strike(voice, midi);
    strikes.set(key, sound);
    const start = Math.floor(at * DEMO_RATE);
    const end = Math.min(sound.length, out.length - start);
    for (let i = 0; i < end; i++) {
      out[start + i] += sound[i] * gain;
    }
  }
  for (const [delay, level] of [
    [1511, 0.13],
    [2237, 0.1],
    [3469, 0.07],
  ]) {
    for (let i = delay; i < out.length; i++) {
      out[i] += out[i - delay] * level;
    }
  }
  let loudest = 0;
  for (const sample of out) {
    loudest = Math.max(loudest, Math.abs(sample));
  }
  const fade = DEMO_RATE * 0.8;
  return out.map(
    (sample, i) =>
      (sample / loudest) * 0.75 * Math.min(1, (out.length - i) / fade)
  );
}

/** The song's loudness over time, read off the score without playing it. */
function demoPeaks() {
  const peaks = new Float32Array(Math.ceil(DEMO_SECONDS * PEAKS_PER_SECOND));
  for (const { at, voice, gain } of demoScore()) {
    const start = Math.floor(at * PEAKS_PER_SECOND);
    const decay = voice === "vibes" ? 3 : 7;
    for (let i = start; i < Math.min(peaks.length, start + 40); i++) {
      peaks[i] += gain * Math.exp((-(i - start) / PEAKS_PER_SECOND) * decay);
    }
  }
  return normalise(peaks);
}

function normalise(peaks: Float32Array) {
  const top = Math.max(0.001, ...peaks);
  return peaks.map((p) => (p / top) ** 0.8);
}

function readPeaks(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0);
  const size = Math.floor(buffer.sampleRate / PEAKS_PER_SECOND);
  const peaks = new Float32Array(Math.ceil(data.length / size));
  for (let i = 0; i < data.length; i += 4) {
    const at = Math.floor(i / size);
    peaks[at] = Math.max(peaks[at], Math.abs(data[i]));
  }
  return normalise(peaks);
}

/* ---------------------------------------------------------------- the deck */

/** Where on the disc the needle sits when it is `radius` from the middle. */
function needleAt(radius: number) {
  const reach = Math.hypot(PIVOT.x, PIVOT.y);
  const toMiddle = Math.atan2(-PIVOT.y, -PIVOT.x);
  const swing = Math.acos(
    Math.min(
      1,
      Math.max(
        -1,
        (reach ** 2 + ARM_LENGTH ** 2 - radius ** 2) / (2 * reach * ARM_LENGTH)
      )
    )
  );
  const angle = toMiddle - swing;
  const x = PIVOT.x + Math.cos(angle) * ARM_LENGTH;
  const y = PIVOT.y + Math.sin(angle) * ARM_LENGTH;
  return { angle, around: Math.atan2(y, x), x, y };
}

const radiusAt = (share: number) =>
  GROOVE_START + (GROOVE_END - GROOVE_START) * share;

interface Song {
  seconds: number;
  peaks: Float32Array;
}

const turnsOf = (song: Song) =>
  Math.min(MAX_TURNS, song.seconds * TURNS_PER_SECOND);

/** How far the disc has turned when the needle is at `share` of the song. */
const turnAt = (song: Song, share: number) => share * turnsOf(song) * TAU;

/** Cuts the groove between two points of the song, louder parts wider. */
function cutGroove(
  ctx: CanvasRenderingContext2D,
  song: Song,
  from: number,
  to: number,
  radius: number
) {
  const steps = Math.ceil(turnsOf(song) * STEPS_PER_TURN);
  const pitch = (radius * (GROOVE_START - GROOVE_END)) / turnsOf(song);
  const place = (step: number) => {
    const share = step / steps;
    const r = radiusAt(share);
    const angle = needleAt(r).around - turnAt(song, share);
    return [Math.cos(angle) * r * radius, Math.sin(angle) * r * radius];
  };
  ctx.lineCap = "round";
  for (let step = Math.floor(from * steps); step < to * steps; step++) {
    const [x1, y1] = place(step);
    const [x2, y2] = place(step + 1);
    const loud =
      song.peaks[Math.floor((step / steps) * song.peaks.length)] ?? 0;
    ctx.lineWidth = pitch * (0.1 + loud * 0.72);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

/** A turntable for sound: its pitch follows the disc, as on a real one. */
class Deck {
  private readonly context = new AudioContext();
  private readonly level = this.context.createGain();
  private node: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;

  constructor() {
    this.level.connect(this.context.destination);
  }

  async load(src?: string) {
    if (src) {
      const response = await fetch(src);
      this.buffer = await this.context.decodeAudioData(
        await response.arrayBuffer()
      );
    } else {
      const samples = renderDemo();
      this.buffer = this.context.createBuffer(1, samples.length, DEMO_RATE);
      this.buffer.copyToChannel(samples, 0);
    }
    return this.buffer;
  }

  /** Call it from a click: browsers keep sound off until then. */
  wake() {
    return this.context.resume();
  }

  drop(seconds: number) {
    this.lift();
    if (!this.buffer) {
      return;
    }
    this.node = this.context.createBufferSource();
    this.node.buffer = this.buffer;
    this.node.connect(this.level);
    this.node.playbackRate.value = 0.01;
    this.node.start(0, Math.max(0, seconds));
  }

  turn(speed: number) {
    const now = this.context.currentTime;
    const rate = Math.min(3, Math.max(0.01, speed));
    this.node?.playbackRate.setTargetAtTime(rate, now, 0.015);
    this.level.gain.setTargetAtTime(
      Math.min(1, Math.max(0, speed * 2.5)),
      now,
      0.015
    );
  }

  lift() {
    this.node?.stop();
    this.node?.disconnect();
    this.node = null;
  }

  close() {
    this.lift();
    this.context.close().catch(() => undefined);
  }
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export default function AIMusic({
  title = "Rain on Sunday",
  detail = "Bossa nova, 126 bpm",
  prompt,
  status: statusProp,
  progress = 0,
  src,
  color = "#e2502b",
  playedColor = "#ffe9d2",
  onPlayingChange,
  className,
  ref,
  ...props
}: AIMusicProps) {
  const isDemo = statusProp === undefined;
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const arm = useRef<SVGGElement>(null);
  const inView = useInView(root, { amount: 0.3 });
  const reduceMotion = useReducedMotion();
  const [cut, setCut] = useState(statusProp === "ready");
  const [playing, setPlaying] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [failed, setFailed] = useState(false);
  /** The audio is in, so Play has something to play. */
  const [loaded, setLoaded] = useState(false);
  const [song, setSong] = useState<Song | null>(null);
  const deck = useRef<Deck | null>(null);

  // Everything that moves lives here, so a frame never renders React.
  const state = useRef({
    /** Seconds into the song. */
    at: 0,
    /** 1 is normal speed, 0 is still. */
    speed: 0,
    /** How much of the groove is cut, 0 to 1. */
    done: statusProp === "ready" ? 1 : 0,
    drawn: 0,
    armRadius: REST_RADIUS,
    playing: false,
    down: false,
    drag: null as null | { angle: number; time: number },
  });
  const goal = useRef(progress);
  useEffect(() => {
    goal.current = statusProp === "ready" ? 1 : progress;
  }, [progress, statusProp]);

  // The demo reads its own score. A real song shows a level groove until its
  // audio is in, then gets its own.
  useEffect(() => {
    setSong(
      isDemo
        ? { seconds: DEMO_SECONDS, peaks: demoPeaks() }
        : { seconds: 30, peaks: new Float32Array([0.3]) }
    );
  }, [isDemo]);

  useEffect(() => {
    if (statusProp !== "ready" || !src) {
      return;
    }
    let current = true;
    setFailed(false);
    setLoaded(false);
    const next = new Deck();
    next
      .load(src)
      .then((buffer) => {
        if (current) {
          deck.current = next;
          state.current.drawn = 0;
          state.current.at = 0;
          setLoaded(true);
          setSong({ seconds: buffer.duration, peaks: readPeaks(buffer) });
        }
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
      deck.current = null;
      next.close();
    };
  }, [src, statusProp]);
  useEffect(() => () => deck.current?.close(), []);

  // In a ref, so an inline handler doesn't restart the loop below, which
  // would stop the song.
  const onChange = useRef(onPlayingChange);
  useEffect(() => {
    onChange.current = onPlayingChange;
  });
  const change = useCallback((next: boolean) => {
    state.current.playing = next;
    setPlaying(next);
    onChange.current?.(next);
  }, []);

  // One loop draws the disc, the needle and the sound's speed. It rests when
  // nothing moves.
  const wake = useRef<() => void>(() => undefined);
  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext("2d");
    const box = stage.current;
    if (!(surface && ctx && box && song && inView)) {
      return;
    }
    const s = state.current;
    const density = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.round(box.clientWidth * density);
    surface.width = size;
    surface.height = size;
    const radius = size / 2;
    const grooves = [color, playedColor].map((_, i) => {
      const layer = document.createElement("canvas");
      layer.width = size;
      layer.height = size;
      const layerCtx = layer.getContext("2d") as CanvasRenderingContext2D;
      layerCtx.translate(radius, radius);
      layerCtx.strokeStyle = i ? playedColor : "rgb(0 0 0 / 0.42)";
      return { layer, ctx: layerCtx };
    });
    s.drawn = 0;

    // Played grooves are the ring outside the needle.
    const drawPlayed = (share: number, turn: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.arc(0, 0, radiusAt(share) * radius, 0, TAU, true);
      ctx.clip();
      ctx.rotate(turn);
      ctx.drawImage(grooves[1].layer, -radius, -radius);
      ctx.restore();
    };

    const drawDisc = (turn: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.translate(radius, radius);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgb(0 0 0 / 0.22)";
      ctx.lineWidth = density * 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius - density, 0, TAU);
      ctx.stroke();
      ctx.save();
      ctx.rotate(turn);
      ctx.drawImage(grooves[0].layer, -radius, -radius);
      ctx.restore();
    };

    const cutNew = () => {
      if (s.done > s.drawn) {
        for (const groove of grooves) {
          cutGroove(groove.ctx, song, s.drawn, s.done, radius);
        }
        s.drawn = s.done;
      }
    };

    const draw = (time: number) => {
      const share = s.at / song.seconds;
      const cutting = s.done < 1;
      const turn = reduceMotion ? 0 : turnAt(song, cutting ? s.done : share);
      cutNew();
      drawDisc(turn);
      if (share > 0 && !cutting) {
        drawPlayed(share, turn);
      }
      if (cutting && s.done > 0 && !reduceMotion) {
        drawShaving(ctx, needleAt(radiusAt(s.done)), radius, time, color);
      }
      if (label.current) {
        label.current.style.transform = `rotate(${turn}rad)`;
      }
      const { angle } = needleAt(s.armRadius);
      arm.current?.setAttribute(
        "transform",
        `rotate(${(angle * 360) / TAU} ${(PIVOT.x + 1) * 100} ${(PIVOT.y + 1) * 100})`
      );
    };

    let frame = 0;
    let last = performance.now();
    let shown = -1;

    /** Cuts a little more of the groove, as far as the song has come. */
    const cutMore = (dt: number) => {
      const by = isDemo
        ? (dt * 1000) / DEMO_CUT_MS
        : (goal.current - s.done) * Math.min(1, dt * 3);
      s.done = Math.min(1, s.done + by);
      if (s.done > 0.999) {
        s.done = 1;
        setCut(true);
      }
    };

    /** Swings the arm to where it should be. Returns whether it is there. */
    const swing = (dt: number, cutting: boolean) => {
      const over = cutting || s.playing || s.drag || s.at > 0;
      const share = cutting ? s.done : s.at / song.seconds;
      const wanted = over ? radiusAt(share) : REST_RADIUS;
      s.armRadius += (wanted - s.armRadius) * Math.min(1, dt * 9);
      return Math.abs(wanted - s.armRadius) < 0.004;
    };

    const rewind = () => {
      s.at = 0;
      s.speed = 0;
      s.down = false;
      deck.current?.lift();
      change(false);
    };

    const isMoving = (cutting: boolean) =>
      cutting
        ? isDemo || goal.current - s.done >= 0.001
        : s.playing || s.drag !== null || s.speed > 0.002;

    const tick = (time: number) => {
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      const cutting = s.done < 1;
      if (cutting) {
        cutMore(dt);
      }

      // The arm swings over, then the needle drops.
      const settled = swing(dt, cutting);

      if (!cutting) {
        spin(s, dt, settled, deck.current);
      }
      if (s.at >= song.seconds) {
        rewind();
      }
      draw(time);

      const second = Math.floor(cutting ? s.done * song.seconds : s.at);
      if (second !== shown) {
        shown = second;
        setSeconds(second);
      }
      frame = isMoving(cutting) || !settled ? requestAnimationFrame(tick) : 0;
    };

    const start = () => {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    wake.current = start;
    start();
    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      wake.current = () => undefined;
      // Off screen the record stops, and so does the sound.
      deck.current?.lift();
      s.down = false;
      s.speed = 0;
      if (s.playing) {
        change(false);
      }
    };
  }, [song, inView, isDemo, reduceMotion, color, playedColor, change]);

  useEffect(() => {
    if (progress >= 0) {
      wake.current();
    }
  }, [progress]);

  const toggle = async () => {
    if (state.current.playing) {
      change(false);
      return;
    }
    if (!deck.current && isDemo) {
      deck.current = new Deck();
      await deck.current.load();
    }
    await deck.current?.wake();
    change(true);
    wake.current();
  };

  /** Takes the needle off, so the loop puts it down again in the new place. */
  const lift = () => {
    state.current.down = false;
    // Paused, the loop won't: the sound still running down ends here.
    if (!state.current.playing) {
      deck.current?.lift();
    }
    wake.current();
  };

  /** Moves the needle, from the keyboard. */
  const seek = (to: number) => {
    const end = (song?.seconds ?? 0) - 0.1;
    state.current.at = Math.min(end, Math.max(0, to));
    lift();
  };

  const angleOf = (event: PointerEvent) => {
    const box = stage.current?.getBoundingClientRect();
    return box
      ? Math.atan2(
          event.clientY - box.top - box.height / 2,
          event.clientX - box.left - box.width / 2
        )
      : 0;
  };

  const grab = (event: PointerEvent<HTMLDivElement>) => {
    if (!cut || state.current.drag || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    state.current.drag = { angle: angleOf(event), time: event.timeStamp };
    wake.current();
  };

  // Turning the disc by hand moves the song, and bends its pitch.
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const s = state.current;
    if (!(s.drag && song)) {
      return;
    }
    const angle = angleOf(event);
    let by = angle - s.drag.angle;
    by -= Math.round(by / TAU) * TAU;
    const elapsed = Math.max(1, event.timeStamp - s.drag.time) / 1000;
    const moved = (by / (turnsOf(song) * TAU)) * song.seconds;
    s.at = Math.min(song.seconds - 0.05, Math.max(0, s.at + moved));
    s.speed += (moved / elapsed - s.speed) * 0.4;
    s.drag = { angle, time: event.timeStamp };
  };

  const release = () => {
    state.current.drag = null;
    lift();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[
      event.key
    ];
    if (step && cut) {
      event.preventDefault();
      seek(state.current.at + step * SEEK_SECONDS);
    }
  };

  const total = song?.seconds ?? 0;
  const bubble = prompt ?? (isDemo ? "A slow bossa for a rainy Sunday" : null);
  let line = detail;
  if (failed) {
    line = "The song didn't load. Try again.";
  } else if (!cut) {
    line = `Cutting, ${clock(seconds)} so far`;
  }

  return (
    <div
      {...props}
      className={cn("flex w-full max-w-sm flex-col gap-4", className)}
      ref={root}
    >
      {bubble ? (
        <p className="max-w-[85%] self-end rounded-[20px] rounded-br-md bg-zinc-100 px-3.5 py-2 text-[14px] text-zinc-900 leading-snug dark:bg-zinc-800 dark:text-zinc-100">
          {bubble}
        </p>
      ) : null}
      <div
        className={cn(
          "overflow-hidden rounded-[28px] bg-white text-zinc-900 ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/[0.08]",
          "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_40px_-20px_rgb(0_0_0/0.2)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]"
        )}
      >
        <div className="px-[13%] pt-[9%] pb-[7%]">
          <div className="relative aspect-square" ref={stage}>
            <div
              aria-label="Position in the song"
              aria-valuemax={Math.floor(total)}
              aria-valuemin={0}
              aria-valuenow={cut ? seconds : 0}
              aria-valuetext={`${clock(cut ? seconds : 0)} of ${clock(total)}`}
              className={cn(
                "absolute inset-0 touch-none rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-400/60 focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900",
                "shadow-[0_2px_4px_rgb(0_0_0/0.16),0_18px_30px_-12px_rgb(0_0_0/0.35)]",
                cut && "cursor-grab active:cursor-grabbing"
              )}
              onKeyDown={onKeyDown}
              onLostPointerCapture={release}
              onPointerDown={grab}
              onPointerMove={drag}
              role="slider"
              tabIndex={cut ? 0 : -1}
            >
              <canvas className="absolute inset-0 size-full" ref={canvas} />
              {/* Light stays where it is while the disc turns under it. */}
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-[conic-gradient(from_24deg,transparent_0deg,rgb(255_255_255/0.3)_22deg,transparent_48deg,transparent_180deg,rgb(255_255_255/0.22)_204deg,transparent_232deg)]"
              />
              <RecordLabel ref={label} title={title} />
            </div>
            <ToneArm ref={arm} />
          </div>
        </div>

        <div className="flex items-center gap-3 pr-4 pb-4 pl-5">
          <div className="min-w-0 flex-1">
            <p
              className="truncate font-medium text-[15px] leading-5"
              title={title}
            >
              {title}
            </p>
            <p
              aria-live="polite"
              className="truncate text-[13px] text-zinc-500 leading-5 dark:text-zinc-400"
              title={line}
            >
              {line}
            </p>
          </div>
          <span
            className={cn(
              "text-[13px] text-zinc-500 tabular-nums transition-opacity duration-200 dark:text-zinc-400",
              cut ? "opacity-100" : "opacity-0"
            )}
          >
            {clock(playing || seconds > 0 ? seconds : total)}
          </span>
          <button
            aria-label={playing ? "Pause" : "Play"}
            className={cn(
              "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-zinc-900 text-white outline-hidden",
              "shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] transition-[background-color,opacity] duration-150 hover:bg-zinc-800 active:bg-zinc-700 disabled:cursor-default disabled:opacity-30",
              "focus-visible:ring-2 focus-visible:ring-zinc-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-white dark:text-zinc-900 dark:active:bg-zinc-300 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
            )}
            disabled={!cut || failed || !(isDemo || (src && loaded))}
            onClick={toggle}
            type="button"
          >
            {playing ? (
              <Pause aria-hidden="true" className="size-4 fill-current" />
            ) : (
              <Play
                aria-hidden="true"
                className="size-4 translate-x-px fill-current"
              />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface Motion {
  at: number;
  speed: number;
  playing: boolean;
  down: boolean;
  drag: unknown;
}

/** Brings the disc up to speed or lets it run down, and the sound with it. */
function spin(s: Motion, dt: number, settled: boolean, deck: Deck | null) {
  if (s.drag) {
    // A held disc loses the speed of the last push.
    s.speed *= 1 - Math.min(1, dt * 8);
  } else {
    const wanted = s.playing && settled ? 1 : 0;
    s.speed += (wanted - s.speed) * Math.min(1, dt * (wanted ? 7 : 5));
    s.at += Math.max(0, s.speed) * dt;
  }
  const sounding = s.playing || (s.down && s.speed > 0.02);
  if (sounding && settled && !s.down) {
    deck?.drop(s.at);
    s.down = true;
  }
  if (s.down) {
    deck?.turn(s.speed);
    if (s.speed <= 0.02 && !s.playing) {
      deck?.lift();
      s.down = false;
    }
  }
}

/** The thread of vinyl that curls away from the cutting needle. */
function drawShaving(
  ctx: CanvasRenderingContext2D,
  needle: { x: number; y: number },
  radius: number,
  time: number,
  color: string
) {
  const t = time / 1000;
  ctx.save();
  ctx.translate(needle.x * radius, needle.y * radius);
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (const [width, shade] of [
    [radius * 0.018, "rgb(0 0 0 / 0.35)"],
    [radius * 0.01, color],
  ] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = shade;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const curl = u * 9 - t * 11;
      const spread = radius * 0.075 * u;
      const x = radius * 0.2 * u + Math.cos(curl) * spread;
      const y = -radius * 0.1 * u + Math.sin(curl) * spread;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function RecordLabel({
  title,
  ref,
}: {
  title: string;
  ref: React.Ref<HTMLDivElement>;
}) {
  return (
    <div
      aria-hidden="true"
      className="absolute flex flex-col items-center justify-between rounded-full bg-[#f7ecdc] py-[4.5%] text-center text-[#7a2a14]"
      ref={ref}
      style={{ inset: `${50 - LABEL * 50}%` }}
    >
      <span className="absolute inset-[5%] rounded-full border border-[#7a2a14]/25" />
      <span className="font-medium text-[7px] uppercase tracking-[0.14em]">
        Side A
      </span>
      <span className="absolute size-2.5 self-center rounded-full bg-white shadow-[inset_0_1px_2px_rgb(0_0_0/0.4)] [top:calc(50%-5px)] dark:bg-zinc-900" />
      <span
        className="line-clamp-2 max-w-[70%] pb-[4%] font-semibold text-[8.5px] leading-[1.15]"
        title={title}
      >
        {title}
      </span>
    </div>
  );
}

/** Drawn along the x axis from its pivot; the loop turns it into place. */
function ToneArm({ ref }: { ref: React.Ref<SVGGElement> }) {
  const x = (PIVOT.x + 1) * 100;
  const y = (PIVOT.y + 1) * 100;
  const tip = x + ARM_LENGTH * 100;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
      viewBox="0 0 200 200"
    >
      <circle
        className="fill-zinc-200 stroke-black/10 dark:fill-zinc-700 dark:stroke-white/10"
        cx={x}
        cy={y}
        r={13}
      />
      <g
        className="[filter:drop-shadow(0_3px_2px_rgb(0_0_0/0.3))]"
        ref={ref}
        transform={`rotate(100 ${x} ${y})`}
      >
        <rect
          className="fill-zinc-500 dark:fill-zinc-400"
          height={9}
          rx={2.5}
          width={13}
          x={x - 19}
          y={y - 4.5}
        />
        <path
          className="fill-none stroke-zinc-400 dark:stroke-zinc-300"
          d={`M${x - 8} ${y}H${tip - 12}`}
          strokeLinecap="round"
          strokeWidth={3}
        />
        <rect
          className="fill-zinc-800 dark:fill-zinc-100"
          height={8}
          rx={2}
          width={17}
          x={tip - 15}
          y={y - 4}
        />
      </g>
      <circle
        className="fill-zinc-700 dark:fill-zinc-200"
        cx={x}
        cy={y}
        r={5}
      />
    </svg>
  );
}
