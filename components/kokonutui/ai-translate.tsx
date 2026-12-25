"use client";

/**
 * @author: @kokonutui
 * @description: AI Translate
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Copy } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface TranslatedPart {
  text: string;
  /** Index of the part of `source` it came from. */
  from?: number;
  /** How it is said, in Latin letters. */
  say?: string;
}

export interface Translation {
  /** Language code, such as "ko". Also set as the text's `lang`. */
  id: string;
  /** The language's own name. */
  label: string;
  /** The parts in reading order. Leave it out while the model is working. */
  parts?: TranslatedPart[];
  /** Text between parts. Defaults to a space; pass "" for Japanese. */
  joiner?: string;
  /** A line about how the sentence moved. */
  note?: string;
}

export interface AITranslateProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** The sentence, cut into the parts that translate together. */
  source?: string[];
  translations?: Translation[];
  /** Controlled language. */
  value?: string;
  defaultValue?: string;
  /** Called when a language is picked: fetch its parts and pass them back. */
  onValueChange?: (id: string) => void;
  className?: string;
}

const DEMO_SOURCE = ["Could we", "move", "dinner", "to eight", "tomorrow?"];
const DEMO_TRANSLATIONS: Translation[] = [
  {
    id: "ko",
    label: "한국어",
    note: "Korean opens with the day and saves the question for last.",
    parts: [
      { text: "내일", from: 4, say: "naeil" },
      { text: "저녁 식사를", from: 2, say: "jeonyeok siksareul" },
      { text: "여덟 시로", from: 3, say: "yeodeol siro" },
      { text: "옮길 수", from: 1, say: "omgil su" },
      { text: "있을까요?", from: 0, say: "isseulkkayo" },
    ],
  },
  {
    id: "ja",
    label: "日本語",
    joiner: "",
    note: "Japanese turns the sentence around too, verb at the end.",
    parts: [
      { text: "明日の", from: 4, say: "ashita no" },
      { text: "夕食を", from: 2, say: "yūshoku o" },
      { text: "八時に", from: 3, say: "hachiji ni" },
      { text: "変更", from: 1, say: "henkō" },
      { text: "できますか？", from: 0, say: "dekimasu ka" },
    ],
  },
  {
    id: "de",
    label: "Deutsch",
    note: "German opens with the asking and lands on the verb.",
    parts: [
      { text: "Könnten wir", from: 0 },
      { text: "das Abendessen", from: 2 },
      { text: "morgen", from: 4 },
      { text: "auf acht", from: 3 },
      { text: "verschieben?", from: 1 },
    ],
  },
  {
    id: "fr",
    label: "Français",
    note: "French keeps almost the same order as English.",
    parts: [
      { text: "Pourrait-on", from: 0 },
      { text: "décaler", from: 1 },
      { text: "le dîner", from: 2 },
      { text: "à huit heures", from: 3 },
      { text: "demain ?", from: 4 },
    ],
  },
];

/** One colour per part, the same at both ends of its thread. */
const INKS = [
  "text-violet-500 dark:text-violet-400",
  "text-orange-500 dark:text-orange-400",
  "text-sky-500 dark:text-sky-400",
  "text-emerald-500 dark:text-emerald-400",
  "text-rose-500 dark:text-rose-400",
  "text-indigo-500 dark:text-indigo-400",
  "text-teal-500 dark:text-teal-400",
];
const inkOf = (i: number) => INKS[i % INKS.length];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FLIGHT_MS = 720;
const STAGGER_MS = 75;
const LEAVE_MS = 170;
const STEPS = 28;
const TARGET =
  "relative col-start-1 row-start-1 min-h-[1.7em] font-medium text-[21px] leading-[1.7] tracking-[-0.01em] sm:text-[23px]";
const COPIED_MS = 1600;
/** Gap between a word and the end of its thread. */
const REACH = 5;

/** Ease in-out, for a word that travels from rest to rest. */
const glide = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

interface Thread {
  /** Index in the translation. */
  to: number;
  from: number;
  d: string;
}

const joinParts = ({ parts, joiner = " " }: Translation) =>
  parts?.map((p) => p.text).join(joiner) ?? "";

export default function AITranslate({
  source = DEMO_SOURCE,
  translations = DEMO_TRANSLATIONS,
  ...props
}: AITranslateProps) {
  // Nothing to draw until the first language is in.
  return translations.length === 0 ? null : (
    <Card {...props} source={source} translations={translations} />
  );
}

function Card({
  source,
  translations,
  value,
  defaultValue,
  onValueChange,
  className,
  ref,
  ...props
}: AITranslateProps & {
  source: string[];
  translations: Translation[];
}) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const [picked, setPicked] = useState(defaultValue ?? translations[0]?.id);
  const current =
    translations.find((t) => t.id === (value ?? picked)) ?? translations[0];
  // The row that is drawn. It trails `current` while the old words leave.
  const [drawn, setDrawn] = useState(current);
  const [leaving, setLeaving] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const inView = useInView(root, { once: true, amount: 0.5 });

  // Same language with fresh parts (the model answered): draw it right away.
  if (drawn.id === current.id && drawn !== current) {
    setDrawn(current);
  }

  useEffect(() => {
    if (drawn.id === current.id) {
      setLeaving(false);
      return;
    }
    setLeaving(true);
    setActive(null);
    const timer = setTimeout(() => {
      setDrawn(current);
      setLeaving(false);
    }, LEAVE_MS);
    return () => clearTimeout(timer);
  }, [current, drawn.id]);

  const pick = (id: string) => {
    if (value === undefined) {
      setPicked(id);
    }
    onValueChange?.(id);
  };

  const activePart = drawn.parts?.find((p) => p.from === active);

  return (
    <div
      {...props}
      className={cn(
        "flex w-full max-w-lg flex-col rounded-[26px] bg-white text-zinc-900 ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/[0.08]",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_40px_-20px_rgb(0_0_0/0.2)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]",
        className
      )}
      ref={root}
    >
      <Languages onPick={pick} translations={translations} value={current.id} />
      <Loom
        active={active}
        all={translations}
        key={drawn.id}
        leaving={leaving}
        onActive={setActive}
        play={inView}
        source={source}
        translation={drawn}
      />
      <div className="flex min-h-14 items-center gap-3 border-black/[0.06] border-t py-2 pr-2.5 pl-5 dark:border-white/[0.07]">
        <p className="min-w-0 flex-1 text-pretty text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400">
          {activePart && active !== null ? (
            <>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {activePart.say ?? activePart.text}
              </span>
              <span className="mx-1.5 text-zinc-300 dark:text-zinc-600">/</span>
              {source[active]}
            </>
          ) : (
            current.note
          )}
        </p>
        <CopyButton text={joinParts(current)} />
      </div>
    </div>
  );
}

function Languages({
  translations,
  value,
  onPick,
}: {
  translations: Translation[];
  value: string;
  onPick: (id: string) => void;
}) {
  const pill = useId();
  const reduceMotion = useReducedMotion();

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const at = translations.findIndex((t) => t.id === value);
    const count = translations.length;
    const next = translations[(at + step + count) % count];
    onPick(next.id);
    event.currentTarget
      .querySelector<HTMLElement>(`[data-id="${CSS.escape(next.id)}"]`)
      ?.focus();
  };

  return (
    <div
      aria-label="Translate to"
      className="flex gap-0.5 overflow-x-auto p-2.5 [scrollbar-width:none]"
      onKeyDown={onKeyDown}
      role="radiogroup"
    >
      {translations.map((t) => {
        const on = t.id === value;
        return (
          // biome-ignore lint/a11y/useSemanticElements: a pill that slides between options
          <button
            aria-checked={on}
            className={cn(
              "relative h-8 shrink-0 cursor-pointer rounded-full px-3 font-medium text-[13px] outline-hidden transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400/60",
              on
                ? "text-zinc-900 dark:text-zinc-100"
                : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            )}
            data-id={t.id}
            key={t.id}
            lang={t.id}
            onClick={() => onPick(t.id)}
            role="radio"
            tabIndex={on ? 0 : -1}
            type="button"
          >
            {on ? (
              <motion.span
                className="absolute inset-0 rounded-full bg-zinc-100 dark:bg-zinc-800"
                layoutId={pill}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", duration: 0.4, bounce: 0.12 }
                }
              />
            ) : null}
            <span className="relative">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The two sentences, and a thread from each part to where it went. */
function Loom({
  source,
  translation,
  all,
  play,
  leaving,
  active,
  onActive,
}: {
  source: string[];
  translation: Translation;
  /** Every language, to hold the height of the tallest. */
  all: Translation[];
  play: boolean;
  leaving: boolean;
  active: number | null;
  onActive: (part: number | null) => void;
}) {
  const reduceMotion = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const tops = useRef<(HTMLElement | null)[]>([]);
  const bottoms = useRef<(HTMLElement | null)[]>([]);
  const words = useRef<(HTMLElement | null)[]>([]);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [landed, setLanded] = useState(false);
  const { parts, joiner = " " } = translation;

  /** Finds where every part sits, and draws the thread between the two. */
  const measure = useCallback(() => {
    const base = frame.current?.getBoundingClientRect();
    if (!(base && parts)) {
      return;
    }
    const next = parts.flatMap((part, to): Thread[] => {
      const a = tops.current[part.from ?? -1]?.getBoundingClientRect();
      const b = bottoms.current[to]?.getBoundingClientRect();
      if (part.from === undefined || !a || !b) {
        return [];
      }
      const x1 = a.left + a.width / 2 - base.left;
      const y1 = a.bottom - base.top + REACH;
      const x2 = b.left + b.width / 2 - base.left;
      const y2 = b.top - base.top - REACH;
      const bend = (y2 - y1) * 0.55;
      const f = (n: number) => n.toFixed(1);
      return [
        {
          to,
          from: part.from,
          d: `M${f(x1)} ${f(y1)}C${f(x1)} ${f(y1 + bend)} ${f(x2)} ${f(y2 - bend)} ${f(x2)} ${f(y2)}`,
        },
      ];
    });
    setThreads((all) =>
      all.length === next.length && all.every((t, i) => t.d === next[i].d)
        ? all
        : next
    );
  }, [parts]);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (frame.current) {
      observer.observe(frame.current);
    }
    // Web fonts change the width of every word.
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => observer.disconnect();
  }, [measure]);

  // Each word leaves the sentence above and rides its thread down.
  const ready = play && threads.length > 0;
  useLayoutEffect(() => {
    if (!ready || landed) {
      return;
    }
    if (reduceMotion) {
      setLanded(true);
      return;
    }
    const runs = paths.current.flatMap((path, i) => {
      const word = words.current[i];
      return path && word ? fly(word, path, i * STAGGER_MS) : [];
    });
    let current = true;
    Promise.all(runs.map((run) => run.finished))
      .then(() => current && setLanded(true))
      .catch(() => undefined);
    return () => {
      current = false;
      for (const run of runs) {
        run.cancel();
      }
    };
  }, [ready, landed, reduceMotion]);

  const dimmed = (part?: number) => active !== null && active !== part;
  const hover = (part?: number) => ({
    onPointerEnter: () => landed && onActive(part ?? null),
    onPointerLeave: () => onActive(null),
  });

  return (
    <div className="relative flex flex-col gap-24 px-5 pt-3 pb-5" ref={frame}>
      <svg
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 size-full transition-opacity",
          leaving ? "opacity-0 duration-150" : "opacity-100"
        )}
      >
        {threads.map((thread, i) => (
          <path
            className={cn(
              "fill-none stroke-current transition-opacity duration-200",
              inkOf(thread.from),
              dimmed(thread.from) ? "opacity-15" : "opacity-100"
            )}
            d={thread.d}
            key={thread.to}
            pathLength={1}
            ref={(el) => {
              paths.current[i] = el;
            }}
            strokeDasharray="1 1"
            strokeDashoffset={landed ? 0 : 1}
            strokeLinecap="round"
            strokeWidth={active === thread.from ? 2.5 : 1.75}
          />
        ))}
      </svg>

      <p className="relative text-[21px] leading-[1.7] tracking-[-0.01em] sm:text-[23px]">
        {source.map((text, i) => (
          <span key={`${i}-${text}`}>
            <Part
              dimmed={dimmed(i)}
              ink={inkOf(i)}
              ref={(el) => {
                tops.current[i] = el;
              }}
              side="top"
              {...hover(i)}
            >
              {text}
            </Part>{" "}
          </span>
        ))}
      </p>

      <div className="grid">
        {all.map((t) => (
          <p aria-hidden="true" className={cn(TARGET, "invisible")} key={t.id}>
            {t.parts?.map((part, i) => (
              <span key={`${i}-${part.text}`}>
                <span className="inline-block whitespace-nowrap">
                  {part.text}
                </span>
                {t.joiner ?? " "}
              </span>
            ))}
          </p>
        ))}
        <p
          className={cn(
            TARGET,
            "transition-[opacity,filter] ease-out",
            leaving ? "opacity-0 blur-[3px] duration-150" : "opacity-100 blur-0"
          )}
          lang={translation.id}
        >
          {parts ? null : <Waiting />}
          {parts?.map((part, i) => {
            const thread = threads.findIndex((t) => t.to === i);
            const flies = thread >= 0 && !landed;
            return (
              <span key={`${i}-${part.text}`}>
                <Part
                  dimmed={dimmed(part.from)}
                  ink={part.from === undefined ? undefined : inkOf(part.from)}
                  ref={(el) => {
                    bottoms.current[i] = el;
                  }}
                  side="bottom"
                  {...hover(part.from)}
                >
                  <span
                    className="relative inline-block"
                    ref={(el) => {
                      if (thread >= 0) {
                        words.current[thread] = el;
                      }
                    }}
                    style={{ visibility: flies ? "hidden" : undefined }}
                  >
                    <span className="inline-block" data-word="after">
                      {part.text}
                    </span>
                    {flies && part.from !== undefined ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center whitespace-nowrap font-normal"
                        data-word="before"
                        lang="en"
                      >
                        {source[part.from]}
                      </span>
                    ) : null}
                  </span>
                </Part>
                {joiner}
              </span>
            );
          })}
        </p>
      </div>
    </div>
  );
}

/** Runs a word along its thread, turning into the new language on the way. */
function fly(word: HTMLElement, path: SVGPathElement, delay: number) {
  const timing = { duration: FLIGHT_MS, delay, fill: "both" as const };
  const length = path.getTotalLength();
  const end = path.getPointAtLength(length);
  const along = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = glide(i / STEPS);
    const p = path.getPointAtLength(length * t);
    // The path runs between the words' edges; the first step adds the rest.
    const lift = (1 - t) * -(word.offsetHeight + 2 * REACH);
    return {
      transform: `translate(${(p.x - end.x).toFixed(1)}px, ${(p.y - end.y + lift).toFixed(1)}px)`,
      visibility: "visible",
    };
  });
  const thread = Array.from({ length: STEPS + 1 }, (_, i) => ({
    strokeDashoffset: `${1 - glide(i / STEPS)}`,
  }));
  const before = word.querySelector('[data-word="before"]');
  const after = word.querySelector('[data-word="after"]');
  const runs = [word.animate(along, timing), path.animate(thread, timing)];
  // The bar opens under the thread as it arrives.
  const bar = word.closest("[data-part]")?.querySelector("[data-bar]");
  if (bar) {
    runs.push(
      bar.animate(
        [
          { transform: "scaleX(0)", offset: 0 },
          { transform: "scaleX(0)", offset: 0.72 },
          { transform: "scaleX(1)", offset: 1 },
        ],
        { ...timing, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
      )
    );
  }
  if (before && after) {
    runs.push(
      before.animate(
        [
          { opacity: 1, filter: "blur(0)", offset: 0 },
          { opacity: 1, filter: "blur(0)", offset: 0.36 },
          { opacity: 0, filter: "blur(4px)", offset: 0.58 },
          { opacity: 0, filter: "blur(4px)", offset: 1 },
        ],
        timing
      ),
      after.animate(
        [
          { opacity: 0, filter: "blur(4px)", offset: 0 },
          { opacity: 0, filter: "blur(4px)", offset: 0.4 },
          { opacity: 1, filter: "blur(0)", offset: 0.64 },
          { opacity: 1, filter: "blur(0)", offset: 1 },
        ],
        timing
      )
    );
  }
  return runs;
}

function Part({
  children,
  ink,
  side,
  dimmed,
  ref,
  ...events
}: {
  children: React.ReactNode;
  ink?: string;
  side: "top" | "bottom";
  dimmed: boolean;
  ref: React.Ref<HTMLSpanElement>;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}) {
  return (
    <span
      className={cn(
        "relative inline-block cursor-default whitespace-nowrap leading-[1.35]",
        // Threads from the line above pass behind the words.
        "bg-white dark:bg-zinc-900"
      )}
      data-part={side}
      ref={ref}
      {...events}
    >
      <span
        className={cn(
          "transition-opacity duration-200",
          dimmed ? "opacity-30" : "opacity-100"
        )}
      >
        {children}
      </span>
      {ink ? (
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-x-0 h-0.5 rounded-full bg-current transition-opacity duration-200",
            ink,
            dimmed ? "opacity-20" : "opacity-100",
            side === "top" ? "-bottom-1.5" : "-top-1.5"
          )}
          data-bar=""
        />
      ) : null}
    </span>
  );
}

/** Holds the line while the model works. */
function Waiting() {
  return (
    <span className="flex h-[1.7em] items-center gap-1.5">
      <span className="sr-only">Translating</span>
      {[0, 1, 2].map((i) => (
        <motion.span
          animate={{ opacity: [0.25, 0.9, 0.25] }}
          aria-hidden="true"
          className="size-1.5 rounded-full bg-current"
          key={i}
          transition={{
            duration: 1.1,
            delay: i * 0.16,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        />
      ))}
    </span>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const Icon = copied ? Check : Copy;
  return (
    <button
      aria-label={copied ? "Copied" : "Copy the translation"}
      className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-500 outline-hidden transition-[background-color,color,opacity] duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      disabled={!text}
      onClick={copy}
      type="button"
    >
      <motion.span
        animate={{ opacity: 1, scale: 1 }}
        initial={{ opacity: 0, scale: 0.85 }}
        key={copied ? "copied" : "copy"}
        transition={{ duration: 0.16, ease: EASE_OUT }}
      >
        <Icon className="size-4" strokeWidth={1.75} />
      </motion.span>
    </button>
  );
}
