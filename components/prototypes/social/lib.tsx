"use client";

import {
  type MotionValue,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export const EASE = [0.23, 1, 0.32, 1] as const;
export const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-zinc-900";
export const CARD =
  "rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]";

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds + 0.02));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const TINTS: Record<string, string> = {
  Yuna: "ffd5dc",
  Theo: "b6e3f4",
  Ines: "d6c6ef",
  Jun: "d1d4f9",
  Sofia: "ffdfbf",
  Noah: "c8e6c9",
  Lena: "f6d5b8",
  Priya: "b6e3f4",
  Leo: "ffd5dc",
  Chloe: "ffdfbf",
  Elias: "c8e6c9",
  Zoe: "d6c6ef",
  Marc: "f6d5b8",
  Sam: "d1d4f9",
};

const faceUrl = (name: string) =>
  `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=128&backgroundColor=${TINTS[name] ?? "e4e4e7"})`;

/** A drawn face on its own tint. */
export function Face({
  name,
  size = 32,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "block shrink-0 rounded-full bg-[length:138%] bg-[position:50%_30%] outline outline-1 outline-black/[0.06] -outline-offset-1",
        className
      )}
      style={{
        width: size,
        height: size,
        backgroundColor: `#${TINTS[name] ?? "e4e4e7"}`,
        backgroundImage: faceUrl(name),
      }}
    />
  );
}

export function useSize<T extends HTMLElement>(ref: RefObject<T | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const read = () =>
      setSize({ width: el.offsetWidth, height: el.offsetHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** Plays a media element and reports its time every frame as a motion value. */
export function useMedia(
  ref: RefObject<HTMLMediaElement | null>,
  duration: number
) {
  const time = useMotionValue(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const pending = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    let frame = 0;
    const tick = () => {
      if (!el.seeking && pending.current === null) {
        time.set(Math.min(duration, el.currentTime));
      }
      frame = requestAnimationFrame(tick);
    };
    const onPlay = () => {
      setPlaying(true);
      setEnded(false);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };
    const onPause = () => {
      setPlaying(false);
      cancelAnimationFrame(frame);
    };
    const onEnded = () => {
      setEnded(true);
      time.set(duration);
    };
    // A video can only seek so fast: keep the latest ask, drop the ones between.
    const onSeeked = () => {
      const next = pending.current;
      pending.current = null;
      if (next !== null && Math.abs(next - el.currentTime) > 0.03) {
        el.currentTime = next;
      }
    };
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnded);
    el.addEventListener("seeked", onSeeked);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("seeked", onSeeked);
    };
  }, [ref, time, duration]);

  const seek = useCallback(
    (to: number) => {
      const el = ref.current;
      const next = clamp(to, 0, duration - 0.05);
      time.set(next);
      setEnded(false);
      if (!el) {
        return;
      }
      if (el.seeking) {
        pending.current = next;
      } else {
        el.currentTime = next;
      }
    },
    [ref, time, duration]
  );

  const play = useCallback(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    for (const other of document.querySelectorAll<HTMLMediaElement>(
      "audio, video"
    )) {
      if (other !== el) {
        other.pause();
      }
    }
    el.play().catch(() => setPlaying(false));
  }, [ref]);

  const pause = useCallback(() => ref.current?.pause(), [ref]);

  const toggle = useCallback(() => {
    if (ref.current?.paused) {
      play();
    } else {
      pause();
    }
  }, [ref, play, pause]);

  return { time, playing, ended, seek, play, pause, toggle };
}

export function Clock({
  time,
  className,
}: {
  time: MotionValue<number>;
  className?: string;
}) {
  const text = useTransform(time, clock);
  return (
    <motion.span className={cn("tabular-nums", className)}>{text}</motion.span>
  );
}

const DIGITS = "0123456789".split("");

/** A whole number whose digits roll to their next value. */
export function Rolling({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const text = String(value);
  return (
    <span
      className={cn(
        "relative inline-block tabular-nums leading-[1.25em]",
        className
      )}
    >
      {/* Unseen, but it sets the width and the baseline, and is what's read out. */}
      <span className="opacity-0">{value}</span>
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 flex h-[1.25em] overflow-hidden"
      >
        {text.split("").map((char, i) => (
          <span
            className="flex h-[12.5em] flex-1 flex-col transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
            key={text.length - i}
            style={{ transform: `translateY(${-Number(char) * 10}%)` }}
          >
            {DIGITS.map((d) => (
              <span className="h-[1.25em] leading-[1.25em]" key={d}>
                {d}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Play and pause as one shape: the two halves of the triangle part into bars. */
export function PlayGlyph({
  playing,
  size = 18,
  className,
}: {
  playing: boolean;
  size?: number;
  className?: string;
}) {
  const bar =
    "transition-[d] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";
  const left = playing
    ? "M6 4.6 L10 4.6 L10 19.4 L6 19.4 Z"
    : "M7 4.2 L13 7.9 L13 16.1 L7 19.8 Z";
  const right = playing
    ? "M14 4.6 L18 4.6 L18 19.4 L14 19.4 Z"
    : "M12.8 7.8 L19.6 12 L19.6 12 L12.8 16.2 Z";
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      height={size}
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      width={size}
    >
      <path
        className={bar}
        d={left}
        style={{ d: `path("${left}")` } as never}
      />
      <path
        className={bar}
        d={right}
        style={{ d: `path("${right}")` } as never}
      />
    </svg>
  );
}

export const FILM = {
  src: "/prototypes/film.mp4",
  poster: "/prototypes/poster.jpg",
  title: "Five days off the map",
  duration: 48,
  chapters: [
    { title: "First light", start: 0 },
    { title: "The bay", start: 8 },
    { title: "Up the coast", start: 15 },
    { title: "Turning inland", start: 24 },
    { title: "Above the clouds", start: 36 },
  ],
};

export const chapterAt = (t: number) =>
  Math.max(
    0,
    FILM.chapters.findLastIndex((c) => c.start <= t + 0.01)
  );
export const chapterEnd = (i: number) =>
  FILM.chapters[i + 1]?.start ?? FILM.duration;

/** Walks a hidden copy of the video and hands over one frame per time. */
export function useFrames(
  times: number[],
  onFrame: (index: number, video: HTMLVideoElement) => void
) {
  const cb = useRef(onFrame);
  cb.current = onFrame;
  const list = useRef(times);
  useEffect(() => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = FILM.src;
    let i = 0;
    const next = () => {
      if (i < list.current.length) {
        video.currentTime = list.current[i] + 0.01;
      }
    };
    const onSeeked = () => {
      cb.current(i, video);
      i += 1;
      next();
    };
    video.addEventListener("loadeddata", next, { once: true });
    video.addEventListener("seeked", onSeeked);
    return () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeAttribute("src");
      video.load();
    };
  }, []);
}

/** Draws a frame into a canvas, cropped to cover it. */
export function drawCover(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  x: number,
  w: number,
  h: number
) {
  const ctx = canvas.getContext("2d");
  if (!(ctx && video.videoWidth)) {
    return;
  }
  const scale = Math.max(w / video.videoWidth, h / video.videoHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(
    video,
    (video.videoWidth - sw) / 2,
    (video.videoHeight - sh) / 2,
    sw,
    sh,
    x,
    0,
    w,
    h
  );
}
