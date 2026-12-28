"use client";

/**
 * @author: @dorianbaffier
 * @description: Clip Trimmer
 * @version: 2.0.0
 * @date: 2027-01-01
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const FRAMES = 8;
// The size each frame is drawn at, sharp on dense screens.
const FRAME_W = 120;
const FRAME_H = 112;
// Handles pull to whole seconds within this many px.
const SNAP_PX = 5;

type Part = "start" | "end" | "range" | "seek";

export interface ClipRange {
  start: number;
  end: number;
}

export interface ClipTrimmerProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The video to trim. */
  src?: string;
  /** A picture shown until the video has loaded. */
  poster?: string;
  /** What the video shows, for screen readers. */
  label?: string;
  /** Clip length in seconds, until the file gives its own. */
  duration?: number;
  defaultRange?: ClipRange;
  /** The shortest clip you can trim to, in seconds. */
  minLength?: number;
  /** Starts without sound. */
  defaultMuted?: boolean;
  onRangeChange?: (range: ClipRange) => void;
  className?: string;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

const formatClock = (s: number) => {
  const tenths = Math.round(s * 10);
  const whole = Math.floor(tenths / 10);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}.${tenths % 10}`;
};

/** Finds a frame of the video, and waits until it can be drawn. */
const frameAt = (video: HTMLVideoElement, t: number) =>
  new Promise<void>((resolve) => {
    video.addEventListener("seeked", () => resolve(), { once: true });
    video.currentTime = t;
  });

/** Fills a canvas with the middle of the current frame. */
function drawFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  const { videoWidth: w, videoHeight: h } = video;
  const scale = Math.max(FRAME_W / w, FRAME_H / h);
  canvas
    .getContext("2d")
    ?.drawImage(
      video,
      (FRAME_W - w * scale) / 2,
      (FRAME_H - h * scale) / 2,
      w * scale,
      h * scale
    );
}

/** Real frames of the video, read one by one by a second, unseen player. */
function Filmstrip({ src, poster }: { src: string; poster?: string }) {
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const video = document.createElement("video");
    let stopped = false;
    const read = async () => {
      const slots = strip.current?.querySelectorAll("canvas") ?? [];
      for (const [i, canvas] of [...slots].entries()) {
        await frameAt(video, ((i + 0.5) / FRAMES) * video.duration);
        if (stopped) {
          return;
        }
        drawFrame(video, canvas);
        canvas.style.opacity = "1";
      }
    };
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.addEventListener("loadeddata", read, { once: true });
    video.src = src;
    return () => {
      stopped = true;
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex gap-px overflow-hidden rounded-xl bg-zinc-200 dark:bg-zinc-800"
      ref={strip}
    >
      {Array.from({ length: FRAMES }, (_, i) => (
        <div
          className="h-full min-w-0 flex-1 bg-center bg-cover"
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed frame slots
          key={i}
          style={poster ? { backgroundImage: `url("${poster}")` } : undefined}
        >
          <canvas
            className="size-full object-cover opacity-0 transition-opacity duration-300 ease-out"
            height={FRAME_H}
            width={FRAME_W}
          />
        </div>
      ))}
    </div>
  );
}

export default function ClipTrimmer({
  src = "https://kokonutui.com/media/five-days.mp4",
  poster = "https://kokonutui.com/media/five-days.jpg",
  label = "Five days, a short film",
  duration: knownDuration = 48,
  defaultRange = { start: 12, end: 27 },
  minLength = 1,
  defaultMuted = false,
  onRangeChange,
  className,
  ...props
}: ClipTrimmerProps) {
  const [duration, setDuration] = useState(knownDuration);
  const [range, setRange] = useState<ClipRange>(() => {
    const start = clamp(
      defaultRange.start,
      0,
      Math.max(0, duration - minLength)
    );
    const end = Math.max(defaultRange.end, start + minLength);
    return { start, end: Math.min(end, duration) };
  });
  const [time, setTime] = useState(range.start);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(defaultMuted);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState<Part | null>(null);
  const [snapped, setSnapped] = useState<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef(range);
  const timeRef = useRef(time);
  const drag = useRef<{
    part: Part;
    pointerId: number;
    x: number;
    from: ClipRange;
    moved: boolean;
  } | null>(null);

  rangeRef.current = range;

  const change = (next: ClipRange) => {
    const { start, end } = rangeRef.current;
    if (next.start === start && next.end === end) {
      return;
    }
    rangeRef.current = next;
    setRange(next);
    onRangeChange?.(next);
  };

  // The file gives its real length, which can be shorter than the range.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    const onLength = () => {
      const length = video.duration;
      if (Number.isFinite(length) && length > 0) {
        setDuration(length);
        setRange(({ start, end }) => ({
          start: Math.min(start, Math.max(0, length - 1)),
          end: Math.min(end, length),
        }));
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => {
      // The end of the file is not a pause: the clip goes around.
      if (!video.ended) {
        setPlaying(false);
      }
    };
    // While one frame loads, a drag may have moved on: show the latest.
    const onSeeked = () => {
      if (
        video.paused &&
        Math.abs(video.currentTime - timeRef.current) > 0.04
      ) {
        video.currentTime = timeRef.current;
      }
    };
    onLength();
    video.addEventListener("durationchange", onLength);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("seeked", onSeeked);
    return () => {
      video.removeEventListener("durationchange", onLength);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("seeked", onSeeked);
    };
  }, []);

  // Playback loops inside the kept range.
  useEffect(() => {
    const video = videoRef.current;
    if (!(playing && video)) {
      return;
    }
    let frame = 0;
    const tick = () => {
      const { start, end } = rangeRef.current;
      if (!video.seeking) {
        const t = video.currentTime;
        if (t >= end || t < start - 0.1 || video.ended) {
          video.currentTime = start;
          timeRef.current = start;
          if (video.paused) {
            video.play().catch(() => setPlaying(false));
          }
        } else {
          timeRef.current = t;
        }
        setTime(timeRef.current);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  /** Moves the playhead, and the video once it's done with the last move. */
  const show = (t: number) => {
    timeRef.current = t;
    setTime(t);
    const video = videoRef.current;
    if (video && !(video.seeking && video.paused)) {
      video.currentTime = t;
    }
  };

  const seek = (t: number) =>
    show(clamp(t, rangeRef.current.start, rangeRef.current.end));

  const pxPerSecond = () =>
    (stripRef.current?.getBoundingClientRect().width ?? 1) / duration;

  const secondsAt = (clientX: number) => {
    const rect = stripRef.current?.getBoundingClientRect();
    if (!rect) {
      return 0;
    }
    return clamp(((clientX - rect.left) / rect.width) * duration, 0, duration);
  };

  // A handle near a whole second pulls onto it, like a magnet.
  const snap = (t: number) => {
    const whole = Math.round(t);
    if (Math.abs(whole - t) * pxPerSecond() < SNAP_PX) {
      setSnapped(whole);
      return whole;
    }
    setSnapped(null);
    return t;
  };

  const moveHandle = (part: "start" | "end", t: number) => {
    const { start, end } = rangeRef.current;
    const next =
      part === "start"
        ? { start: clamp(snap(t), 0, end - minLength), end }
        : { start, end: clamp(snap(t), start + minLength, duration) };
    change(next);
    // The preview shows the frame you're cutting at.
    const at = part === "start" ? next.start : next.end;
    show(at);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || drag.current) {
      return;
    }
    const target = event.target as HTMLElement;
    const part = (target.closest("[data-part]")?.getAttribute("data-part") ??
      "seek") as Part;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      part,
      pointerId: event.pointerId,
      x: event.clientX,
      from: range,
      moved: false,
    };
    setActive(part);
    if (part === "start" || part === "end") {
      videoRef.current?.pause();
    } else if (part === "seek") {
      seek(secondsAt(event.clientX));
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d?.pointerId !== event.pointerId) {
      return;
    }
    const dx = event.clientX - d.x;
    if (Math.abs(dx) > 3) {
      d.moved = true;
    }
    if (d.part === "start" || d.part === "end") {
      moveHandle(d.part, d.from[d.part] + dx / pxPerSecond());
    } else if (d.part === "range" && d.moved) {
      const length = d.from.end - d.from.start;
      const start = clamp(
        d.from.start + dx / pxPerSecond(),
        0,
        duration - length
      );
      const next = { start, end: start + length };
      change(next);
      // The video only moves when the frame it shows is cut off.
      if (timeRef.current < next.start || timeRef.current > next.end) {
        seek(timeRef.current);
      }
    } else if (d.part === "seek") {
      seek(secondsAt(event.clientX));
    }
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d?.pointerId !== event.pointerId) {
      return;
    }
    // A tap inside the kept range moves the playhead.
    if (d.part === "range" && !d.moved) {
      seek(secondsAt(event.clientX));
    }
    if (d.part === "start" || d.part === "end") {
      seek(rangeRef.current.start);
    }
    drag.current = null;
    setActive(null);
    setSnapped(null);
  };

  const handleKeyDown =
    (part: "start" | "end") => (event: KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 1 : 0.1;
      const moves: Record<string, number> = {
        ArrowLeft: -step,
        ArrowDown: -step,
        ArrowRight: step,
        ArrowUp: step,
        Home: -duration,
        End: duration,
      };
      const move = moves[event.key];
      if (move === undefined) {
        return;
      }
      event.preventDefault();
      const { start, end } = rangeRef.current;
      const from = part === "start" ? start : end;
      const t = Math.round((from + move) * 10) / 10;
      const next =
        part === "start"
          ? { start: clamp(t, 0, end - minLength), end }
          : { start, end: clamp(t, start + minLength, duration) };
      change(next);
      seek(part === "start" ? next.start : next.end);
    };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    if (playing) {
      video.pause();
      return;
    }
    const at = timeRef.current;
    if (at < range.start || at >= range.end - 0.05) {
      seek(range.start);
    }
    video.play().catch(() => undefined);
  };

  const pct = (t: number) => (t / duration) * 100;
  const kept = range.end - range.start;
  const trimming = active === "start" || active === "end";
  const ticks = Array.from({ length: Math.floor(duration) + 1 }, (_, i) => i);
  // A longer, labelled tick now and then, like a tape ruler.
  const labelEvery = duration > 30 ? 10 : 5;

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-lg select-none rounded-[28px] border border-zinc-200 bg-white p-4 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100",
        className
      )}
    >
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">
        <video
          aria-label={label}
          className="size-full object-cover"
          muted={muted}
          onClick={togglePlay}
          playsInline
          poster={poster}
          preload="auto"
          ref={videoRef}
          src={src}
        />
        <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 font-medium text-[11px] text-white tabular-nums">
          {formatClock(time)}
        </span>
        <button
          aria-label="Mute"
          aria-pressed={muted}
          className="absolute right-13 bottom-3 flex size-8 items-center justify-center rounded-full bg-black/55 text-white outline-none transition-colors duration-150 ease-out hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white"
          onClick={() => setMuted((m) => !m)}
          type="button"
        >
          {muted ? (
            <VolumeX aria-hidden className="size-4" />
          ) : (
            <Volume2 aria-hidden className="size-4" />
          )}
        </button>
        <button
          aria-label={playing ? "Pause" : "Play"}
          className="absolute right-3 bottom-3 flex size-8 items-center justify-center rounded-full bg-black/55 text-white outline-none transition-colors duration-150 ease-out hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white"
          onClick={togglePlay}
          type="button"
        >
          {playing ? (
            <Pause aria-hidden className="size-3.5" fill="currentColor" />
          ) : (
            <Play
              aria-hidden
              className="size-3.5 translate-x-px"
              fill="currentColor"
            />
          )}
        </button>
      </div>

      <div className="mt-5 px-4">
        <div
          className="relative h-14 cursor-pointer touch-none"
          onLostPointerCapture={endDrag}
          onPointerCancel={endDrag}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          ref={stripRef}
        >
          <Filmstrip poster={poster} src={src} />

          {/* What gets cut is dimmed. Full-width layers moved by transform. */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
            <div
              className="absolute inset-0 bg-white/75 dark:bg-zinc-900/80"
              style={{ transform: `translateX(${pct(range.start) - 100}%)` }}
            />
            <div
              className="absolute inset-0 bg-white/75 dark:bg-zinc-900/80"
              style={{ transform: `translateX(${pct(range.end)}%)` }}
            />
          </div>

          {/* Playhead */}
          <div
            className={cn(
              "pointer-events-none absolute -inset-y-1 w-px transition-opacity duration-150 ease-out",
              trimming ? "opacity-0" : "opacity-100"
            )}
            style={{ left: `${pct(time)}%` }}
          >
            <div className="relative h-full w-px -translate-x-1/2 bg-zinc-900 dark:bg-white">
              <span className="absolute -top-0.5 left-1/2 size-[7px] -translate-x-1/2 rounded-full bg-zinc-900 dark:bg-white" />
            </div>
          </div>

          {/* Kept range: the frame, its two handles and the drag area. */}
          <div
            className={cn(
              "absolute inset-y-0 border-orange-600 border-y-[3px]",
              active === "range" ? "cursor-grabbing" : "cursor-grab"
            )}
            data-part="range"
            style={{
              left: `${pct(range.start)}%`,
              width: `${pct(kept)}%`,
            }}
          >
            {(["start", "end"] as const).map((part) => (
              <div
                aria-label={part === "start" ? "Trim start" : "Trim end"}
                aria-valuemax={Math.round(duration * 10) / 10}
                aria-valuemin={0}
                aria-valuenow={Math.round(range[part] * 10) / 10}
                aria-valuetext={`${range[part].toFixed(1)} seconds`}
                className={cn(
                  "group absolute -inset-y-[3px] flex w-4 cursor-ew-resize items-center justify-center bg-orange-600 outline-none after:absolute after:inset-y-0 after:content-[''] focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
                  part === "start"
                    ? "-left-4 rounded-l-xl after:right-0 after:-left-3"
                    : "-right-4 rounded-r-xl after:-right-3 after:left-0"
                )}
                data-part={part}
                key={part}
                onKeyDown={handleKeyDown(part)}
                role="slider"
                tabIndex={0}
              >
                <span
                  className={cn(
                    "h-5 w-[3px] rounded-full bg-white/60 transition-colors duration-150 ease-out",
                    active === part && "bg-white"
                  )}
                />
                {/* The exact cut point, while trimming. */}
                <span
                  className={cn(
                    "pointer-events-none absolute -top-8 rounded-md bg-zinc-900 px-1.5 py-0.5 text-[11px] text-white tabular-nums transition-opacity duration-150 ease-out dark:bg-zinc-100 dark:text-zinc-900",
                    active === part ? "opacity-100" : "opacity-0"
                  )}
                >
                  {formatClock(range[part])}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Ruler: whole seconds, the one a handle snapped to lights up. */}
        <div aria-hidden className="relative mt-2 h-5">
          {ticks.map((s) => (
            <span
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
              key={s}
              style={{ left: `${pct(s)}%` }}
            >
              <span
                className={cn(
                  "w-px transition-colors duration-150 ease-out",
                  s % labelEvery === 0 ? "h-2" : "h-1",
                  snapped === s
                    ? "bg-orange-600"
                    : "bg-zinc-300 dark:bg-zinc-700"
                )}
              />
              {s % labelEvery === 0 && (
                <span
                  className={cn(
                    "mt-0.5 text-[10px] tabular-nums transition-colors duration-150 ease-out",
                    snapped === s
                      ? "text-orange-700 dark:text-orange-400"
                      : "text-zinc-500 dark:text-zinc-400"
                  )}
                >
                  {s}s
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 px-1 text-sm">
        <p className="text-zinc-500 tabular-nums dark:text-zinc-400">
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            {kept.toFixed(1)}s
          </span>{" "}
          of {duration.toFixed(1)}s
        </p>
        <button
          className="rounded-full px-3 py-1 text-xs text-zinc-500 outline-none transition-colors duration-150 ease-out hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:pointer-events-none disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          disabled={range.start === 0 && range.end >= duration}
          onClick={() => {
            const full = { start: 0, end: duration };
            change(full);
            seek(timeRef.current);
          }}
          type="button"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
