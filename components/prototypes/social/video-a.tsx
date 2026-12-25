"use client";

import { Maximize, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  Clock,
  chapterAt,
  chapterEnd,
  clamp,
  clock,
  FILM,
  PlayGlyph,
  useMedia,
  useSize,
} from "./lib";

const MORPH = { type: "spring", duration: 0.5, bounce: 0.08 } as const;
const SPEEDS = [1, 1.25, 1.5, 2];
const RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset";

function Segment({
  index,
  time,
  hovered,
}: {
  index: number;
  time: MotionValue<number>;
  hovered: boolean;
}) {
  const start = FILM.chapters[index].start;
  const length = chapterEnd(index) - start;
  const scaleX = useTransform(time, (t) => clamp((t - start) / length, 0, 1));
  return (
    <span
      className="relative flex h-full min-w-0 items-center"
      style={{ flexGrow: length, flexBasis: 0 }}
    >
      <span
        className={cn(
          "relative h-full max-h-1 w-full overflow-hidden rounded-[3px] bg-white/30 shadow-[0_0_3px_rgb(0_0_0/0.25)] transition-[max-height] duration-200 ease-out",
          hovered && "max-h-2"
        )}
      >
        <motion.span
          className="absolute inset-0 origin-left bg-white"
          style={{ scaleX }}
        />
      </span>
    </span>
  );
}

/** One object in three sizes: a play pill, a control dock, then a hairline. */
export default function VideoDock() {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const { width: W } = useSize(root);
  const { time, playing, ended, seek, play, toggle } = useMedia(
    video,
    FILM.duration
  );
  const [started, setStarted] = useState(false);
  const [awake, setAwake] = useState(true);
  const [scrubbing, setScrubbing] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [over, setOver] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [speed, setSpeed] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wantFrame = useRef<number | null>(null);
  const bubbleX = useMotionValue(0);
  const needleX = useMotionValue(0);
  const [second, setSecond] = useState(0);
  useMotionValueEvent(time, "change", (t) => setSecond(Math.floor(t)));

  const compact = W > 0 && W < 460;
  const resting = playing && !(awake || scrubbing || over || hover !== null);
  let phase: "start" | "open" | "idle" = resting ? "idle" : "open";
  if (!started || ended) {
    phase = "start";
  }

  const wake = () => {
    setAwake(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAwake(false), 2200);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (video.current) {
      video.current.volume = muted ? 0 : volume;
      video.current.playbackRate = SPEEDS[speed];
    }
  }, [muted, volume, speed]);

  const begin = () => {
    if (ended) {
      seek(0);
    }
    setStarted(true);
    wake();
    play();
  };

  const showFrame = (t: number) => {
    const el = preview.current;
    if (!el) {
      return;
    }
    if (el.seeking) {
      wantFrame.current = t;
    } else {
      el.currentTime = t;
    }
  };

  const pointAt = (e: PointerEvent) => {
    const rect = track.current?.getBoundingClientRect();
    const box = root.current?.getBoundingClientRect();
    if (!(rect && box)) {
      return 0;
    }
    const x = clamp(e.clientX - rect.left, 0, rect.width);
    const t = (x / rect.width) * FILM.duration;
    const at = rect.left - box.left + x;
    const half = compact ? 66 : 84;
    bubbleX.set(clamp(at, half + 12, box.width - half - 12));
    needleX.set(at);
    setHover(t);
    setShown(t);
    showFrame(t);
    return t;
  };

  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT") {
      return;
    }
    const onButton = (e.target as HTMLElement).tagName === "BUTTON";
    const now = time.get();
    const keys: Record<string, () => void> = {
      k: toggle,
      ArrowRight: () => seek(now + 5),
      ArrowLeft: () => seek(now - 5),
      m: () => setMuted((v) => !v),
      f: fullscreen,
      ...(onButton ? {} : { " ": started && !ended ? toggle : begin }),
    };
    const run = keys[e.key];
    if (run) {
      e.preventDefault();
      wake();
      run();
    }
  };

  function fullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      root.current?.requestFullscreen?.();
    }
  }

  const inset = 12;
  const right = (compact ? 84 : 132) + (volumeOpen ? 68 : 0);
  const dock = {
    start: { width: 132, height: 48, y: -20 },
    open: { width: Math.max(0, W - inset * 2), height: 48, y: -inset },
    idle: { width: Math.max(0, W - inset * 2), height: 3, y: -14 },
  }[phase];
  // The bubble keeps its last words while it fades out.
  const [shown, setShown] = useState(0);
  const chapter = chapterAt(shown);

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label={`Video: ${FILM.title}`}
        className={cn(
          "relative aspect-video w-full max-w-3xl select-none overflow-hidden rounded-3xl outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-zinc-400",
          phase === "idle" && "cursor-none"
        )}
        onKeyDown={onKey}
        onPointerLeave={() => playing && setAwake(false)}
        onPointerMove={wake}
        ref={root}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the player takes its own shortcuts
        tabIndex={0}
      >
        <video
          className="absolute inset-0 size-full object-cover"
          onClick={() => {
            wake();
            if (started && !ended) {
              toggle();
            } else {
              begin();
            }
          }}
          onDoubleClick={fullscreen}
          playsInline
          poster={FILM.poster}
          preload="metadata"
          ref={video}
          src={FILM.src}
        >
          <track kind="captions" />
        </video>

        {/* Title, only while the pill waits. */}
        <motion.p
          animate={{
            opacity: phase === "start" ? 1 : 0,
            y: phase === "start" ? 0 : -6,
          }}
          className="pointer-events-none absolute inset-x-0 top-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.38),rgb(0_0_0/0.18)_50%,transparent)] px-5 pt-4 pb-14 font-medium text-[15px] text-white sm:px-6 sm:pt-5 sm:text-[17px]"
          initial={false}
          transition={{ duration: 0.25 }}
        >
          {FILM.title}
        </motion.p>

        {/* Real frame under the pointer. */}
        <motion.div
          animate={
            hover === null
              ? { opacity: 0, scale: 0.94, y: 6 }
              : { opacity: 1, scale: 1, y: 0 }
          }
          className="pointer-events-none absolute bottom-[72px] left-0 z-10 origin-bottom"
          initial={false}
          style={{ x: bubbleX }}
          transition={{
            duration: hover === null ? 0.12 : 0.18,
            ease: [0.23, 1, 0.32, 1],
          }}
        >
          <div className="w-[132px] -translate-x-1/2 overflow-hidden rounded-2xl bg-zinc-950/80 p-1 text-white shadow-[0_0_0_0.5px_rgb(255_255_255/0.16),0_12px_32px_-8px_rgb(0_0_0/0.6)] backdrop-blur-xl sm:w-[168px]">
            <video
              aria-hidden
              className="aspect-video w-full rounded-xl object-cover"
              muted
              onSeeked={() => {
                if (wantFrame.current !== null && preview.current) {
                  preview.current.currentTime = wantFrame.current;
                  wantFrame.current = null;
                }
              }}
              playsInline
              preload={started ? "auto" : "none"}
              ref={preview}
              src={FILM.src}
              tabIndex={-1}
            />
            <span className="flex items-baseline justify-between gap-2 px-2 pt-1.5 pb-1 text-[12px]">
              <span className="truncate font-medium">
                {FILM.chapters[chapter].title}
              </span>
              <span className="text-white/65 tabular-nums">{clock(shown)}</span>
            </span>
          </div>
        </motion.div>
        <motion.span
          animate={{ opacity: hover === null ? 0 : 1 }}
          aria-hidden
          className="pointer-events-none absolute bottom-[23px] left-0 z-10 h-[26px] w-0.5 -translate-x-px rounded-full bg-white"
          initial={false}
          style={{ x: needleX }}
          transition={{ duration: 0.12 }}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
          {W > 0 && (
            <motion.div
              animate={dock}
              className="pointer-events-auto relative"
              initial={false}
              // Keyboard focus keeps it open too, or the focused button would vanish.
              onBlur={() => setOver(false)}
              onFocus={(e) =>
                e.target.matches(":focus-visible") && setOver(true)
              }
              onPointerEnter={() => setOver(true)}
              onPointerLeave={() => setOver(false)}
              transition={MORPH}
            >
              <motion.div
                animate={{ opacity: phase === "idle" ? 0 : 1 }}
                aria-hidden
                className="absolute inset-0 rounded-full bg-zinc-950/60 shadow-[inset_0_0_0_0.5px_rgb(255_255_255/0.18)] backdrop-blur-xl"
                initial={false}
                transition={{ duration: 0.2 }}
              />
              <AnimatePresence initial={false}>
                {phase === "start" && (
                  <motion.button
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    className={cn(
                      "absolute inset-0 flex items-center justify-center gap-2 rounded-full font-medium text-[14px] text-white transition-colors hover:bg-white/10",
                      RING
                    )}
                    exit={{ opacity: 0, filter: "blur(4px)" }}
                    initial={{ opacity: 0, filter: "blur(4px)" }}
                    key="start"
                    onClick={begin}
                    transition={{ duration: 0.18 }}
                    type="button"
                  >
                    {ended ? (
                      <RotateCcw aria-hidden className="size-4" />
                    ) : (
                      <Play aria-hidden className="size-4 fill-current" />
                    )}
                    {ended ? "Replay" : "Play"}
                    <span className="text-white/65 tabular-nums">
                      {clock(FILM.duration)}
                    </span>
                  </motion.button>
                )}
              </AnimatePresence>

              <motion.div
                animate={{
                  opacity: phase === "open" ? 1 : 0,
                  filter: phase === "open" ? "blur(0px)" : "blur(4px)",
                }}
                className="absolute inset-0 flex items-center justify-between overflow-hidden px-1.5 text-white"
                inert={phase !== "open"}
                initial={false}
                transition={{ duration: phase === "open" ? 0.25 : 0.14 }}
              >
                <div className="flex items-center">
                  <button
                    aria-label={playing ? "Pause" : "Play"}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full transition-colors hover:bg-white/15",
                      RING
                    )}
                    onClick={toggle}
                    type="button"
                  >
                    <PlayGlyph playing={playing} />
                  </button>
                  <Clock className="w-10 pl-1 text-[13px]" time={time} />
                </div>
                <div className="flex items-center">
                  <div
                    className="flex items-center"
                    onPointerEnter={(e) =>
                      e.pointerType === "mouse" &&
                      !compact &&
                      setVolumeOpen(true)
                    }
                    onPointerLeave={() => setVolumeOpen(false)}
                  >
                    <button
                      aria-label={muted ? "Unmute" : "Mute"}
                      className={cn(
                        "flex size-9 items-center justify-center rounded-full transition-colors hover:bg-white/15",
                        RING
                      )}
                      onClick={() => setMuted((v) => !v)}
                      type="button"
                    >
                      {muted || volume === 0 ? (
                        <VolumeX aria-hidden className="size-[18px]" />
                      ) : (
                        <Volume2 aria-hidden className="size-[18px]" />
                      )}
                    </button>
                    <span
                      className="relative block h-9 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                      style={{ width: volumeOpen ? 68 : 0 }}
                    >
                      <span className="absolute top-1/2 left-1 h-1 w-14 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
                        <span
                          className="block h-full origin-left bg-white"
                          style={{ transform: `scaleX(${muted ? 0 : volume})` }}
                        />
                      </span>
                      <input
                        aria-label="Volume"
                        className="absolute inset-y-0 left-1 w-14 cursor-pointer opacity-0"
                        max={1}
                        min={0}
                        onChange={(e) => {
                          setMuted(false);
                          setVolume(Number(e.target.value));
                        }}
                        onFocus={() => setVolumeOpen(true)}
                        step={0.01}
                        type="range"
                        value={muted ? 0 : volume}
                      />
                    </span>
                  </div>
                  {!compact && (
                    <button
                      aria-label={`Speed ${SPEEDS[speed]}x`}
                      className={cn(
                        "h-9 w-12 rounded-full text-[13px] tabular-nums transition-colors hover:bg-white/15",
                        RING
                      )}
                      onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
                      type="button"
                    >
                      {SPEEDS[speed]}×
                    </button>
                  )}
                  <button
                    aria-label="Full screen"
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full transition-colors hover:bg-white/15",
                      RING
                    )}
                    onClick={fullscreen}
                    type="button"
                  >
                    <Maximize aria-hidden className="size-4" />
                  </button>
                </div>
              </motion.div>

              {/* The one track both the dock and the hairline use. */}
              <motion.div
                animate={{
                  left: phase === "open" ? 96 : 0,
                  right: phase === "open" ? right : 0,
                  opacity: phase === "start" ? 0 : 1,
                }}
                aria-label="Seek"
                aria-valuemax={FILM.duration}
                aria-valuemin={0}
                aria-valuenow={second}
                aria-valuetext={`${clock(second)}, ${FILM.chapters[chapterAt(second)].title}`}
                className={cn(
                  "absolute inset-y-0 flex cursor-pointer touch-none items-center gap-[3px] rounded-lg",
                  RING,
                  phase !== "open" && "pointer-events-none"
                )}
                initial={false}
                onPointerCancel={() => {
                  setScrubbing(false);
                  setHover(null);
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setScrubbing(true);
                  seek(pointAt(e));
                }}
                onPointerLeave={() => !scrubbing && setHover(null)}
                onPointerMove={(e) => {
                  const t = pointAt(e);
                  if (scrubbing) {
                    seek(t);
                  }
                }}
                onPointerUp={(e) => {
                  setScrubbing(false);
                  if (e.pointerType !== "mouse") {
                    setHover(null);
                  }
                }}
                ref={track}
                role="slider"
                tabIndex={phase === "open" ? 0 : -1}
                transition={MORPH}
              >
                {FILM.chapters.map((c, i) => (
                  <Segment
                    hovered={hover !== null && chapter === i}
                    index={i}
                    key={c.title}
                    time={time}
                  />
                ))}
              </motion.div>
            </motion.div>
          )}
        </div>
      </section>
    </MotionConfig>
  );
}
