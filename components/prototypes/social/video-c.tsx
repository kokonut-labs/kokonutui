"use client";

import { Maximize, Volume2, VolumeX } from "lucide-react";
import {
  type AnimationPlaybackControls,
  animate,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  Clock,
  chapterAt,
  clamp,
  clock,
  drawCover,
  FILM,
  PlayGlyph,
  useFrames,
  useMedia,
  useSize,
} from "./lib";

/** Seconds per frame on the strip, and how wide a second is. */
const EVERY = 1.5;
const PPS = 38;
const HEIGHT = 52;
const SPEEDS = [1, 1.25, 1.5, 2];
const CELL = EVERY * PPS;
const COUNT = Math.ceil(FILM.duration / EVERY);
const BUTTON =
  "flex size-11 shrink-0 items-center justify-center rounded-full text-white outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset";

/** Pull the film under a fixed needle, like the photo roll on a phone. */
export default function VideoFilmstrip() {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width } = useSize(strip);
  const { time, playing, seek, play, pause, toggle } = useMedia(
    video,
    FILM.duration
  );
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [touched, setTouched] = useState(false);
  const [holding, setHolding] = useState(false);
  const [ready, setReady] = useState(0);
  const [second, setSecond] = useState(0);
  useMotionValueEvent(time, "change", (t) => setSecond(Math.floor(t)));
  useEffect(() => {
    if (video.current) {
      video.current.playbackRate = SPEEDS[speed];
    }
  }, [speed]);
  useEffect(() => {
    if (playing || holding) {
      setTouched(true);
    }
  }, [playing, holding]);
  const x = useTransform(time, (t) => -t * PPS);
  const glide = useRef<AnimationPlaybackControls>(undefined);
  const drag = useRef({
    x: 0,
    start: 0,
    resume: false,
    v: 0,
    last: 0,
    lastX: 0,
    on: false,
  });

  const times = useMemo(
    () => Array.from({ length: COUNT }, (_, i) => (i + 0.5) * EVERY),
    []
  );
  useFrames(times, (i, el) => {
    if (canvas.current) {
      drawCover(canvas.current, el, i * CELL * 2, CELL * 2, HEIGHT * 2);
      setReady(i + 1);
    }
  });

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    glide.current?.stop();
    drag.current = {
      x: e.clientX,
      start: time.get(),
      resume: playing || drag.current.resume,
      v: 0,
      last: e.timeStamp,
      lastX: e.clientX,
      on: true,
    };
    pause();
    setHolding(true);
  };

  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d.on) {
      return;
    }
    const dt = e.timeStamp - d.last;
    if (dt > 0) {
      d.v = 0.6 * d.v + 0.4 * ((e.clientX - d.lastX) / dt);
      d.last = e.timeStamp;
      d.lastX = e.clientX;
    }
    seek(d.start - (e.clientX - d.x) / PPS);
  };

  const finish = () => {
    setHolding(false);
    if (drag.current.resume) {
      drag.current.resume = false;
      play();
    }
  };

  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (!d.on) {
      return;
    }
    d.on = false;
    const still = e.timeStamp - d.last > 90;
    const from = time.get();
    const throwBy = still ? 0 : (-d.v * 260) / PPS;
    if (Math.abs(throwBy) < 0.2) {
      finish();
      return;
    }
    glide.current = animate(
      from,
      clamp(from + throwBy, 0, FILM.duration - 0.05),
      {
        duration: 0.7,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: seek,
        onComplete: finish,
      }
    );
  };

  const onKey = (e: KeyboardEvent) => {
    const now = time.get();
    const to: Record<string, number> = {
      ArrowRight: now + 1,
      ArrowLeft: now - 1,
      ArrowUp: now + 5,
      ArrowDown: now - 5,
      Home: 0,
      End: FILM.duration,
    };
    if (e.key === " ") {
      e.preventDefault();
      toggle();
    } else if (e.key in to) {
      e.preventDefault();
      seek(to[e.key]);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="w-full max-w-3xl rounded-[28px] bg-zinc-950 p-2 text-white dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]"
        ref={root}
      >
        <div className="relative aspect-video overflow-hidden rounded-[20px] bg-black">
          <video
            className="absolute inset-0 size-full object-cover"
            muted={muted}
            onClick={toggle}
            playsInline
            poster={FILM.poster}
            preload="auto"
            ref={video}
            src={FILM.src}
          >
            <track kind="captions" />
          </video>
          <div
            className={cn(
              "pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-baseline gap-2 whitespace-nowrap rounded-full bg-zinc-950/65 px-3.5 py-1.5 font-medium text-[13px] backdrop-blur-xl transition-[opacity,translate] duration-200 ease-out",
              playing && !holding ? "translate-y-1 opacity-0" : "opacity-100"
            )}
          >
            {touched ? FILM.chapters[chapterAt(second)].title : FILM.title}
            {touched ? (
              <Clock className="text-white/70" time={time} />
            ) : (
              <span className="text-white/70 tabular-nums">
                {clock(FILM.duration)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 pt-2">
          <button
            aria-label={playing ? "Pause" : "Play"}
            className={BUTTON}
            onClick={toggle}
            type="button"
          >
            <PlayGlyph playing={playing} size={20} />
          </button>
          <button
            aria-label={muted ? "Unmute" : "Mute"}
            className={cn(BUTTON, "max-sm:hidden")}
            onClick={() => setMuted((v) => !v)}
            type="button"
          >
            {muted ? (
              <VolumeX aria-hidden className="size-[18px]" />
            ) : (
              <Volume2 aria-hidden className="size-[18px]" />
            )}
          </button>
          <div className="relative min-w-0 flex-1">
            <div
              aria-label="Seek"
              aria-valuemax={FILM.duration}
              aria-valuemin={0}
              aria-valuenow={second}
              aria-valuetext={`${clock(second)}, ${FILM.chapters[chapterAt(second)].title}`}
              className="relative cursor-grab touch-pan-y select-none overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white active:cursor-grabbing"
              onKeyDown={onKey}
              onPointerCancel={up}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              ref={strip}
              role="slider"
              style={{
                height: HEIGHT,
                maskImage:
                  "linear-gradient(90deg, transparent, black 14%, black 86%, transparent)",
              }}
              tabIndex={0}
            >
              <motion.div
                className="absolute inset-y-0 left-0 overflow-hidden rounded-xl bg-white/[0.07]"
                style={{ x, marginLeft: width / 2, width: FILM.duration * PPS }}
              >
                <canvas
                  className="h-full transition-opacity duration-300"
                  height={HEIGHT * 2}
                  ref={canvas}
                  style={{ width: COUNT * CELL, opacity: ready ? 1 : 0 }}
                  width={COUNT * CELL * 2}
                />
                {FILM.chapters.slice(1).map((c) => (
                  <span
                    aria-hidden
                    className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-zinc-950 dark:bg-zinc-900"
                    key={c.title}
                    style={{ left: c.start * PPS }}
                  />
                ))}
              </motion.div>
            </div>
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute -inset-y-1 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_2px_rgb(9_9_11/0.55)] transition-[scale] duration-200 ease-out",
                holding && "scale-y-110"
              )}
            />
          </div>
          <button
            aria-label={`Speed ${SPEEDS[speed]}x`}
            className={cn(
              BUTTON,
              "font-medium text-[13px] tabular-nums max-sm:hidden"
            )}
            onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
            type="button"
          >
            {SPEEDS[speed]}×
          </button>
          <button
            aria-label="Full screen"
            className={BUTTON}
            onClick={() => video.current?.requestFullscreen?.()}
            type="button"
          >
            <Maximize aria-hidden className="size-[17px]" />
          </button>
        </div>
      </div>
    </MotionConfig>
  );
}
