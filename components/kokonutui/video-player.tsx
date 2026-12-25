"use client";

/**
 * @author: @dorianbaffier
 * @description: Video Player
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  Captions,
  Maximize,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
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
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface VideoChapter {
  title: string;
  /** Seconds from the start. */
  start: number;
}

export interface VideoPlayerProps
  extends Omit<ComponentProps<"section">, "children" | "title"> {
  src?: string;
  /** Still shown before the video plays. */
  poster?: string;
  title?: string;
  /** Splits the timeline, and names the part under the pointer. */
  chapters?: VideoChapter[];
  /** Seconds. Read from the file; pass it to show the length before it loads. */
  duration?: number;
  /** URL of a WebVTT file. Adds a captions button. */
  captions?: string;
  onPlayingChange?: (playing: boolean) => void;
  onTimeChange?: (seconds: number) => void;
}

const WHOLE: VideoChapter[] = [{ title: "", start: 0 }];

const MORPH = { type: "spring", duration: 0.5, bounce: 0.08 } as const;
const SPEEDS = [1, 1.25, 1.5, 2];
/** How long the controls stay after the pointer stops, in ms. */
const LINGER = 2200;
const INSET = 12;
/** The volume slider, opened out. */
const SLIDER = 68;
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset";
const ROUND =
  "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/15";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds + 0.02));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  const tail = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${tail}` : `${m}:${tail}`;
}

const chapterAt = (chapters: VideoChapter[], t: number) =>
  Math.max(
    0,
    chapters.findLastIndex((c) => c.start <= t + 0.01)
  );

/** Plays the video and reports its time every frame as a motion value. */
function useVideo(ref: RefObject<HTMLVideoElement | null>, known: number) {
  const time = useMotionValue(0);
  const [duration, setDuration] = useState(known);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const wanted = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    let frame = 0;
    const tick = () => {
      if (!el.seeking && wanted.current === null) {
        time.set(el.currentTime);
      }
      frame = requestAnimationFrame(tick);
    };
    const onLength = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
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
      time.set(el.duration);
    };
    // A video can only seek so fast: keep the latest ask, drop the ones between.
    const onSeeked = () => {
      const next = wanted.current;
      wanted.current = null;
      if (next !== null && Math.abs(next - el.currentTime) > 0.03) {
        el.currentTime = next;
      }
    };
    // The file can be ready before React is.
    onLength();
    el.addEventListener("loadedmetadata", onLength);
    el.addEventListener("durationchange", onLength);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnded);
    el.addEventListener("seeked", onSeeked);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("loadedmetadata", onLength);
      el.removeEventListener("durationchange", onLength);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("seeked", onSeeked);
    };
  }, [ref, time]);

  const seek = useCallback(
    (to: number) => {
      const el = ref.current;
      if (!(el && duration)) {
        return;
      }
      const next = clamp(to, 0, duration - 0.05);
      time.set(next);
      setEnded(false);
      if (el.seeking) {
        wanted.current = next;
      } else {
        el.currentTime = next;
      }
    },
    [ref, time, duration]
  );

  const play = useCallback(() => {
    ref.current?.play().catch(() => setPlaying(false));
  }, [ref]);

  const toggle = useCallback(() => {
    if (ref.current?.paused) {
      play();
    } else {
      ref.current?.pause();
    }
  }, [ref, play]);

  return { time, duration, playing, ended, seek, play, toggle };
}

/** The line being spoken, read from the file so it can sit above the dock. */
function useCaption(
  ref: RefObject<HTMLVideoElement | null>,
  src: string | undefined
) {
  const [line, setLine] = useState("");
  useEffect(() => {
    const track = src ? ref.current?.textTracks[0] : undefined;
    if (!track) {
      return;
    }
    track.mode = "hidden";
    const read = () =>
      setLine(
        Array.from(track.activeCues ?? [])
          .map((cue) => (cue as VTTCue).getCueAsHTML().textContent ?? "")
          .join("\n")
      );
    track.addEventListener("cuechange", read);
    return () => track.removeEventListener("cuechange", read);
  }, [ref, src]);
  return line;
}

/** Play and pause as one shape: the triangle's halves part into bars. */
function PlayGlyph({ playing }: { playing: boolean }) {
  const paths = playing
    ? [
        "M6 4.6 L10 4.6 L10 19.4 L6 19.4 Z",
        "M14 4.6 L18 4.6 L18 19.4 L14 19.4 Z",
      ]
    : [
        "M7 4.2 L13 7.9 L13 16.1 L7 19.8 Z",
        "M12.8 7.8 L19.6 12 L19.6 12 L12.8 16.2 Z",
      ];
  return (
    <svg
      aria-hidden="true"
      className="size-[18px]"
      fill="currentColor"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      {["left", "right"].map((side, i) => (
        <path
          className="transition-[d] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          d={paths[i]}
          key={side}
          style={{ d: `path("${paths[i]}")` } as never}
        />
      ))}
    </svg>
  );
}

function Segment({
  start,
  length,
  time,
  hovered,
}: {
  start: number;
  length: number;
  time: MotionValue<number>;
  hovered: boolean;
}) {
  const scaleX = useTransform(time, (t) =>
    length > 0 ? clamp((t - start) / length, 0, 1) : 0
  );
  return (
    <span
      className="relative flex h-full min-w-0 items-center"
      style={{ flexGrow: length || 1, flexBasis: 0 }}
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

type Phase = "start" | "open" | "idle";

/** Volume, speed and captions, kept on the video element. */
function useSettings(ref: RefObject<HTMLVideoElement | null>) {
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [speed, setSpeed] = useState(0);
  const [captionsOn, setCaptionsOn] = useState(true);
  useEffect(() => {
    if (ref.current) {
      ref.current.volume = volume;
      ref.current.muted = muted;
      ref.current.playbackRate = SPEEDS[speed];
    }
  }, [ref, muted, volume, speed]);
  return {
    level: muted ? 0 : volume,
    speed: SPEEDS[speed],
    captionsOn,
    setLevel: (next: number) => {
      setMuted(false);
      setVolume(next);
    },
    toggleMute: () => setMuted((v) => !v),
    toggleCaptions: () => setCaptionsOn((v) => !v),
    nextSpeed: () => setSpeed((v) => (v + 1) % SPEEDS.length),
  };
}

type Settings = ReturnType<typeof useSettings>;

/** Mute, and a short slider that slides out for a mouse or a keyboard. */
function Volume({
  open,
  setOpen,
  slides,
  settings,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  slides: boolean;
  settings: Settings;
}) {
  const { level, setLevel, toggleMute } = settings;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: pointing only reveals the slider, which takes focus itself
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: same
    <div
      className="flex items-center"
      onBlur={(e) =>
        !e.currentTarget.contains(e.relatedTarget) && setOpen(false)
      }
      onPointerEnter={(e) =>
        slides && e.pointerType === "mouse" && setOpen(true)
      }
      onPointerLeave={() => setOpen(false)}
    >
      <button
        aria-label={level === 0 ? "Unmute" : "Mute"}
        className={cn(ROUND, FOCUS)}
        onClick={toggleMute}
        type="button"
      >
        {level === 0 ? (
          <VolumeX aria-hidden className="size-[18px]" />
        ) : (
          <Volume2 aria-hidden className="size-[18px]" />
        )}
      </button>
      {slides && (
        <span
          className="relative block h-9 overflow-hidden rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] has-focus-visible:ring-2 has-focus-visible:ring-white has-focus-visible:ring-inset motion-reduce:transition-none"
          style={{ width: open ? SLIDER : 0 }}
        >
          <span className="absolute top-1/2 left-1.5 h-1 w-14 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
            <span
              className="block h-full origin-left bg-white"
              style={{ transform: `scaleX(${level})` }}
            />
          </span>
          <input
            aria-label="Volume"
            className="absolute inset-y-0 left-1.5 w-14 cursor-pointer opacity-0"
            max={1}
            min={0}
            onChange={(e) => setLevel(Number(e.target.value))}
            onFocus={() => setOpen(true)}
            step={0.05}
            type="range"
            value={level}
          />
        </span>
      )}
    </div>
  );
}

function StartPill({
  ended,
  duration,
  onPress,
}: {
  ended: boolean;
  duration: number;
  onPress: () => void;
}) {
  const Icon = ended ? RotateCcw : Play;
  return (
    <motion.button
      animate={{ opacity: 1, filter: "blur(0px)" }}
      className={cn(
        "absolute inset-0 flex items-center justify-center gap-2 rounded-full font-medium text-[14px] text-white transition-colors hover:bg-white/10",
        FOCUS
      )}
      exit={{ opacity: 0, filter: "blur(4px)" }}
      initial={{ opacity: 0, filter: "blur(4px)" }}
      onClick={onPress}
      transition={{ duration: 0.18 }}
      type="button"
    >
      <Icon aria-hidden className={cn("size-4", !ended && "fill-current")} />
      {ended ? "Replay" : "Play"}
      {duration > 0 && (
        <span className="text-white/65 tabular-nums">{clock(duration)}</span>
      )}
    </motion.button>
  );
}

function Controls({
  open,
  compact,
  playing,
  time,
  settings,
  captions,
  volumeOpen,
  setVolumeOpen,
  onToggle,
  onFullscreen,
}: {
  open: boolean;
  compact: boolean;
  playing: boolean;
  time: MotionValue<number>;
  settings: Settings;
  captions: boolean;
  volumeOpen: boolean;
  setVolumeOpen: (open: boolean) => void;
  onToggle: () => void;
  onFullscreen: () => void;
}) {
  const readout = useTransform(time, clock);
  return (
    <motion.div
      animate={{ opacity: open ? 1 : 0, filter: `blur(${open ? 0 : 4}px)` }}
      className="absolute inset-0 flex items-center justify-between overflow-hidden px-1.5 text-white"
      inert={!open}
      initial={false}
      transition={{ duration: open ? 0.25 : 0.14 }}
    >
      <div className="flex items-center">
        <button
          aria-label={playing ? "Pause" : "Play"}
          className={cn(ROUND, FOCUS)}
          onClick={onToggle}
          type="button"
        >
          <PlayGlyph playing={playing} />
        </button>
        <motion.span className="pl-1 text-[13px] tabular-nums">
          {readout}
        </motion.span>
      </div>
      <div className="flex items-center">
        <Volume
          open={volumeOpen}
          setOpen={setVolumeOpen}
          settings={settings}
          slides={!compact}
        />
        {captions && (
          <button
            aria-label="Captions"
            aria-pressed={settings.captionsOn}
            className={cn(
              ROUND,
              !settings.captionsOn && "text-white/50",
              FOCUS
            )}
            onClick={settings.toggleCaptions}
            type="button"
          >
            <Captions aria-hidden className="size-[18px]" />
          </button>
        )}
        {!compact && (
          <button
            aria-label={`Speed ${settings.speed}x`}
            className={cn(ROUND, "w-12 text-[13px] tabular-nums", FOCUS)}
            onClick={settings.nextSpeed}
            type="button"
          >
            {settings.speed}×
          </button>
        )}
        <button
          aria-label="Full screen"
          className={cn(ROUND, FOCUS)}
          onClick={onFullscreen}
          type="button"
        >
          <Maximize aria-hidden className="size-4" />
        </button>
      </div>
    </motion.div>
  );
}

/** The real frame under the pointer, and the needle that points at it. */
function FramePreview({
  src,
  title,
  at,
  open,
  load,
  x,
  needle,
}: {
  src: string;
  title: string;
  at: number;
  open: boolean;
  load: boolean;
  x: MotionValue<number>;
  needle: MotionValue<number>;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const wanted = useRef<number | null>(null);

  useEffect(() => {
    const el = video.current;
    if (el?.seeking) {
      wanted.current = at;
    } else if (el) {
      el.currentTime = at;
    }
  }, [at]);

  return (
    <>
      <motion.div
        animate={
          open
            ? { opacity: 1, scale: 1, y: 0 }
            : { opacity: 0, scale: 0.94, y: 6 }
        }
        className="pointer-events-none absolute bottom-[72px] left-0 z-10 origin-bottom"
        initial={false}
        style={{ x }}
        transition={{ duration: open ? 0.18 : 0.12, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="w-[132px] -translate-x-1/2 overflow-hidden rounded-2xl bg-zinc-950/80 p-1 text-white shadow-[0_0_0_0.5px_rgb(255_255_255/0.16),0_12px_32px_-8px_rgb(0_0_0/0.6)] backdrop-blur-xl sm:w-[168px]">
          <video
            aria-hidden
            className="aspect-video w-full rounded-xl object-cover"
            muted
            onSeeked={(e) => {
              if (wanted.current !== null) {
                e.currentTarget.currentTime = wanted.current;
                wanted.current = null;
              }
            }}
            playsInline
            preload={load ? "auto" : "none"}
            ref={video}
            src={src}
            tabIndex={-1}
          />
          <span className="flex items-baseline gap-2 px-2 pt-1.5 pb-1 text-[12px]">
            {title && <span className="truncate font-medium">{title}</span>}
            <span
              className={cn(
                "tabular-nums",
                title ? "ml-auto text-white/65" : "mx-auto"
              )}
            >
              {clock(at)}
            </span>
          </span>
        </div>
      </motion.div>
      <motion.span
        animate={{ opacity: open ? 1 : 0 }}
        aria-hidden
        className="pointer-events-none absolute bottom-[23px] left-0 z-10 h-[26px] w-0.5 -translate-x-px rounded-full bg-white"
        initial={false}
        style={{ x: needle }}
        transition={{ duration: 0.12 }}
      />
    </>
  );
}

/** The one track both the dock and the line use. */
function Rail({
  phase,
  left,
  right,
  parts,
  under,
  duration,
  time,
  onPoint,
  onLeave,
  onSeek,
}: {
  phase: Phase;
  left: number;
  right: number;
  parts: VideoChapter[];
  /** The chapter under the pointer, or -1. */
  under: number;
  duration: number;
  time: MotionValue<number>;
  /** Told where the pointer is, in seconds and in page pixels. */
  onPoint: (seconds: number, clientX: number) => void;
  onLeave: () => void;
  onSeek: (seconds: number) => void;
}) {
  const open = phase === "open";
  const [scrubbing, setScrubbing] = useState(false);
  const [second, setSecond] = useState(0);
  useMotionValueEvent(time, "change", (t) => setSecond(Math.floor(t)));

  const point = (e: PointerEvent<HTMLElement>) => {
    const rail = e.currentTarget.getBoundingClientRect();
    const x = clamp(e.clientX - rail.left, 0, rail.width);
    const seconds = (x / rail.width) * duration;
    onPoint(seconds, rail.left + x);
    return seconds;
  };

  return (
    <motion.div
      animate={{
        left: open ? left : 0,
        right: open ? right : 0,
        opacity: phase === "start" ? 0 : 1,
      }}
      aria-label="Seek"
      aria-valuemax={Math.round(duration)}
      aria-valuemin={0}
      aria-valuenow={second}
      aria-valuetext={[clock(second), parts[chapterAt(parts, second)].title]
        .filter(Boolean)
        .join(", ")}
      className={cn(
        "absolute inset-y-0 flex cursor-pointer touch-none items-center gap-[3px] rounded-lg",
        FOCUS,
        !open && "pointer-events-none"
      )}
      initial={false}
      onPointerCancel={() => {
        setScrubbing(false);
        onLeave();
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setScrubbing(true);
        onSeek(point(e));
      }}
      onPointerLeave={() => !scrubbing && onLeave()}
      onPointerMove={(e) => {
        const seconds = point(e);
        if (scrubbing) {
          onSeek(seconds);
        }
      }}
      onPointerUp={(e) => {
        setScrubbing(false);
        if (e.pointerType !== "mouse") {
          onLeave();
        }
      }}
      role="slider"
      tabIndex={open ? 0 : -1}
      transition={MORPH}
    >
      {parts.map((part, i) => (
        <Segment
          hovered={under === i}
          key={part.start}
          length={(parts[i + 1]?.start ?? duration) - part.start}
          start={part.start}
          time={time}
        />
      ))}
    </motion.div>
  );
}

function Title({ show, children }: { show: boolean; children: string }) {
  return (
    <motion.p
      animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: -6 }}
      className="pointer-events-none absolute inset-x-0 top-0 truncate bg-[linear-gradient(to_bottom,rgb(0_0_0/0.38),rgb(0_0_0/0.18)_50%,transparent)] px-5 pt-4 pb-14 font-medium text-[15px] text-white sm:px-6 sm:pt-5 sm:text-[17px]"
      initial={false}
      transition={{ duration: 0.25 }}
    >
      {children}
    </motion.p>
  );
}

function openFullscreen(root: HTMLElement | null) {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else if (root?.requestFullscreen) {
    root.requestFullscreen();
  } else {
    // iPhones only open the video itself.
    const video = root?.querySelector("video") as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null
      | undefined;
    video?.webkitEnterFullscreen?.();
  }
}

function useWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const read = () => setWidth(el.offsetWidth);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const DEMO = {
  src: "https://kokonutui.com/media/five-days.mp4",
  poster: "https://kokonutui.com/media/five-days.jpg",
  title: "Five days off the map",
  duration: 48,
  chapters: [
    { title: "First light", start: 0 },
    { title: "The bay", start: 8 },
    { title: "Up the coast", start: 15 },
    { title: "Turning inland", start: 24 },
    { title: "Above the clouds", start: 36 },
  ],
} satisfies Partial<VideoPlayerProps>;

/** Without a `src` of your own, the player shows the demo film. */
export default function VideoPlayer(props: VideoPlayerProps) {
  const { src } = props;
  return src ? (
    <Player {...props} src={src} />
  ) : (
    <Player {...DEMO} {...props} src={DEMO.src} />
  );
}

/**
 * One object in three sizes. A play pill opens into the controls, and the
 * controls thin to a line while the video plays.
 */
function Player({
  src,
  poster,
  title,
  chapters = WHOLE,
  duration: known = 0,
  captions,
  onPlayingChange,
  onTimeChange,
  className,
  ref,
  onKeyDown,
  onPointerLeave,
  onPointerMove,
  ...props
}: VideoPlayerProps & { src: string }) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);

  const { time, duration, playing, ended, seek, play, toggle } = useVideo(
    video,
    known
  );
  const settings = useSettings(video);
  const line = useCaption(video, captions);
  const width = useWidth(root);
  const [started, setStarted] = useState(false);
  const [awake, setAwake] = useState(true);
  const [over, setOver] = useState(false);
  const [pointing, setPointing] = useState(false);
  // The bubble keeps its last words while it fades out.
  const [pointed, setPointed] = useState(0);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const bubbleX = useMotionValue(0);
  const needleX = useMotionValue(0);

  const parts = chapters.length > 0 ? chapters : WHOLE;
  const under = chapterAt(parts, pointed);
  const compact = width < 460;
  let phase: Phase = "open";
  if (!started || ended) {
    phase = "start";
  } else if (playing && !(awake || over || pointing)) {
    phase = "idle";
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const notify = useRef({ onPlayingChange, onTimeChange });
  notify.current = { onPlayingChange, onTimeChange };
  useEffect(() => {
    if (started) {
      notify.current.onPlayingChange?.(playing);
    }
  }, [playing, started]);
  useMotionValueEvent(time, "change", (t) => notify.current.onTimeChange?.(t));

  const wake = () => {
    setAwake(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAwake(false), LINGER);
  };

  const press = () => {
    wake();
    if (started && !ended) {
      toggle();
      return;
    }
    if (ended) {
      seek(0);
    }
    setStarted(true);
    play();
  };

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    const tag = (e.target as HTMLElement).tagName;
    const taken = e.metaKey || e.ctrlKey || e.altKey || tag === "INPUT";
    if (taken || e.defaultPrevented) {
      return;
    }
    const now = time.get();
    const jump: Record<string, number> = {
      ArrowRight: now + 5,
      ArrowLeft: now - 5,
      Home: 0,
      End: duration,
    };
    // On a button, space already presses it.
    const key = e.key === " " && tag !== "BUTTON" ? "k" : e.key;
    const act = {
      m: settings.toggleMute,
      c: settings.toggleCaptions,
      k: press,
    }[key];
    if (e.key in jump) {
      seek(jump[e.key]);
    } else if (act) {
      act();
    } else if (key === "f") {
      openFullscreen(root.current);
    } else {
      return;
    }
    e.preventDefault();
    wake();
  };

  const wide = Math.max(0, width - INSET * 2);
  const dock = {
    start: { width: duration ? 132 : 92, height: 48, y: -20 },
    open: { width: wide, height: 48, y: -INSET },
    idle: { width: wide, height: 3, y: -14 },
  }[phase];
  // Room for the buttons on the right: each is 36px, speed is 48.
  const right =
    (compact ? 84 : 132) + (volumeOpen ? SLIDER : 0) + (captions ? 36 : 0);

  return (
    <MotionConfig reducedMotion="user">
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: a player takes its own shortcuts */}
      <section
        aria-label={title ? `Video: ${title}` : "Video"}
        {...props}
        className={cn(
          "relative aspect-video w-full max-w-3xl select-none overflow-hidden rounded-3xl outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:ring-offset-zinc-950 [&:fullscreen]:max-w-none [&:fullscreen]:rounded-none [&:fullscreen]:bg-black",
          phase === "idle" && "cursor-none",
          className
        )}
        onKeyDown={onKey}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          setAwake(false);
        }}
        onPointerMove={(e) => {
          onPointerMove?.(e);
          wake();
        }}
        ref={root}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the player takes its own shortcuts
        tabIndex={0}
      >
        <video
          className="absolute inset-0 size-full object-cover [:fullscreen>&]:object-contain"
          onClick={press}
          onDoubleClick={() => openFullscreen(root.current)}
          playsInline
          poster={poster}
          preload="metadata"
          ref={video}
          src={src}
        >
          <track default={Boolean(captions)} kind="captions" src={captions} />
        </video>

        {title && <Title show={phase === "start"}>{title}</Title>}

        {settings.captionsOn && line && (
          <motion.p
            animate={{ y: phase === "idle" ? -30 : -76 }}
            className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto w-fit max-w-[84%] whitespace-pre-line text-balance rounded-xl bg-zinc-950/75 px-3 py-1.5 text-center text-[15px] text-white leading-snug sm:text-[17px]"
            initial={false}
            transition={MORPH}
          >
            {line}
          </motion.p>
        )}

        <FramePreview
          at={pointed}
          load={started}
          needle={needleX}
          open={pointing}
          src={src}
          title={parts[under].title}
          x={bubbleX}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
          {width > 0 && (
            <motion.div
              animate={dock}
              className="pointer-events-auto relative"
              initial={false}
              // Keyboard focus keeps it open too, or the focused button would vanish.
              onBlur={() => setOver(false)}
              onFocus={(e) =>
                e.target.matches(":focus-visible") && setOver(true)
              }
              onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)}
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
                  <StartPill
                    duration={duration}
                    ended={ended}
                    key="start"
                    onPress={() => {
                      press();
                      // The pill is about to go; the player keeps the keyboard.
                      root.current?.focus({ preventScroll: true });
                    }}
                  />
                )}
              </AnimatePresence>
              <Controls
                captions={Boolean(captions)}
                compact={compact}
                onFullscreen={() => openFullscreen(root.current)}
                onToggle={toggle}
                open={phase === "open"}
                playing={playing}
                settings={settings}
                setVolumeOpen={setVolumeOpen}
                time={time}
                volumeOpen={volumeOpen}
              />
              <Rail
                duration={duration}
                left={duration >= 3600 ? 118 : 96}
                onLeave={() => setPointing(false)}
                onPoint={(seconds, clientX) => {
                  const box = root.current?.getBoundingClientRect();
                  const x = clientX - (box?.left ?? 0);
                  const edge = (compact ? 66 : 84) + INSET;
                  bubbleX.set(clamp(x, edge, width - edge));
                  needleX.set(x);
                  setPointing(true);
                  setPointed(seconds);
                }}
                onSeek={seek}
                parts={parts}
                phase={phase}
                right={right}
                time={time}
                under={pointing ? under : -1}
              />
            </motion.div>
          )}
        </div>
      </section>
    </MotionConfig>
  );
}
