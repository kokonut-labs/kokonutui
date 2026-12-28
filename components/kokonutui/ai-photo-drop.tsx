"use client";

/**
 * @author: @kokonutui
 * @description: AI Photo Drop
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowUp, Plus, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion, useInView } from "motion/react";
import {
  type ComponentProps,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface DroppedPhoto {
  id: string;
  src: string;
  alt: string;
  /** Missing for the demo's own photos. */
  file?: File;
  /** What `onUpload` resolved with. */
  url?: string;
}

export interface AIPhotoDropProps
  extends Omit<ComponentProps<"section">, "children"> {
  /**
   * Uploads one photo and resolves with its address. Call `onProgress` with 0
   * to 1 and it develops as it goes. Throw and the photo is taken out.
   * Simulated when omitted.
   */
  onUpload?: (
    file: File,
    onProgress: (progress: number) => void
  ) => Promise<string>;
  /** The photos, in the order they were put in, and the message. */
  onSend?: (photos: DroppedPhoto[], text: string) => void;
  /** The answer under the last message. Only the demo has one by default. */
  reply?: string;
  /** Most photos in one message. */
  max?: number;
  placeholder?: string;
}

interface Print extends DroppedPhoto {
  progress: number;
  /** Where it was let go, measured from its place in the tray. */
  from?: { x: number; y: number };
}

/** Where a print was in the tray when the message left. */
interface Takeoff {
  x: number;
  y: number;
  width: number;
}

interface Sent {
  id: number;
  photos: DroppedPhoto[];
  text: string;
  takeoffs: Map<string, Takeoff>;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_MOVE = "cubic-bezier(0.32, 0.72, 0, 1)";
const SETTLE = { type: "spring", stiffness: 420, damping: 32 } as const;
/** How each print lies in the pile. Uneven, like something put down by hand. */
const TILT = [-7, 5, -3, 8, -5, 3];
const PRINT = { width: 74, height: 90 };
const GAP = 8;
const PILE_STEP = 15;
const LARGE = { width: 124, height: 150, step: 46 };

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=400&h=480&fit=crop&fm=webp&q=78`;

const DEMO: DroppedPhoto[] = [
  {
    id: "river",
    src: photo("1555881400-74d7acaacd8b"),
    alt: "Boats on the river in Porto",
  },
  {
    id: "coffee",
    src: photo("1509042239860-f550ce710b93"),
    alt: "Three coffees between plants",
  },
  {
    id: "sea",
    src: photo("1518837695005-2083093ee35b"),
    alt: "A dark wave at dusk",
  },
  {
    id: "bridge",
    src: photo("1513735492246-483525079686"),
    alt: "The bridge in Porto at sunset",
  },
];
const DEMO_TEXT = "Which one goes first?";
const DEMO_REPLY =
  "The bridge. It’s the only one with a sky like that, and it says where you were.";

/** The demo's upload: quick at first, then it waits on the last part. */
const demoUpload = (_: unknown, onProgress: (progress: number) => void) =>
  new Promise<undefined>((resolve) => {
    let progress = 0;
    const id = setInterval(() => {
      progress += 0.06 + Math.random() * 0.1;
      onProgress(Math.min(1, progress));
      if (progress >= 1) {
        clearInterval(id);
        resolve(undefined);
      }
    }, 130);
  });

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

export default function AIPhotoDrop({
  onUpload,
  onSend,
  reply,
  max = 6,
  placeholder = "Add a message",
  className,
  ...props
}: AIPhotoDropProps) {
  const root = useRef<HTMLElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  const seen = useInView(root, { amount: 0.6 });
  const isDemo = !(onUpload || onSend);

  const [prints, setPrints] = useState<Print[]>([]);
  const [over, setOver] = useState(false);
  const [text, setText] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);
  const count = useRef(0);

  useEffect(
    () => () => {
      for (const url of urls.current) {
        URL.revokeObjectURL(url);
      }
    },
    []
  );

  const remove = (id: string) =>
    setPrints((all) => all.filter((print) => print.id !== id));

  const add = (photos: DroppedPhoto[], from?: Print["from"]) => {
    const room = photos.slice(0, max - prints.length);
    setPrints((all) => [
      ...all,
      ...room.map((one) => ({ ...one, progress: 0, from })),
    ]);
    for (const one of room) {
      const change = (next: Partial<Print>) =>
        setPrints((all) =>
          all.map((print) =>
            print.id === one.id ? { ...print, ...next } : print
          )
        );
      const report = (progress: number) => change({ progress });
      const upload: Promise<string | undefined> =
        one.file && onUpload
          ? onUpload(one.file, report)
          : demoUpload(null, report);
      upload.then(
        (url) => change({ progress: 1, url }),
        () => remove(one.id)
      );
    }
  };

  const addFiles = (files: FileList | null, from?: Print["from"]) => {
    const images = Array.from(files ?? []).filter((file) =>
      file.type.startsWith("image/")
    );
    add(
      images.map((file) => {
        const src = URL.createObjectURL(file);
        urls.current.push(src);
        count.current += 1;
        return { id: `file-${count.current}`, src, alt: file.name, file };
      }),
      from
    );
  };

  // The demo drops its photos once, the first time it's on screen.
  const played = useRef(false);
  const begin = useRef(add);
  useEffect(() => {
    begin.current = add;
  });
  useEffect(() => {
    if (!(isDemo && seen) || played.current) {
      return;
    }
    const id = setTimeout(() => {
      played.current = true;
      setText(DEMO_TEXT);
      begin.current(DEMO);
    }, 700);
    return () => clearTimeout(id);
  }, [isDemo, seen]);

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const box = tray.current?.getBoundingClientRect();
    addFiles(
      event.dataTransfer.files,
      box && {
        x: event.clientX - box.left - PRINT.width / 2,
        y: event.clientY - box.top - PRINT.height / 2,
      }
    );
  };

  const uploading = prints.some((print) => print.progress < 1);
  const ready = !uploading && (prints.length > 0 || text.trim() !== "");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) {
      return;
    }
    const takeoffs = new Map<string, Takeoff>();
    for (const el of tray.current?.querySelectorAll<HTMLElement>(
      "[data-print]"
    ) ?? []) {
      const box = el.getBoundingClientRect();
      takeoffs.set(el.dataset.print ?? "", {
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
        width: PRINT.width,
      });
    }
    const photos = prints.map(({ id, src, alt, file, url }) => ({
      id,
      src,
      alt,
      file,
      url,
    }));
    count.current += 1;
    setSent({ id: count.current, photos, text: text.trim(), takeoffs });
    setPrints([]);
    setText("");
    onSend?.(photos, text.trim());
    field.current?.focus();
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: files can also be picked with the button */}
      <section
        aria-label="Chat"
        {...props}
        className={cn(
          "relative flex h-[470px] w-full max-w-[440px] flex-col rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
          className
        )}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            setOver(false);
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDrop={onDrop}
        onPaste={(event) => addFiles(event.clipboardData.files)}
        ref={root}
      >
        <div className="relative min-h-0 flex-1">
          {sent ? (
            <Message
              key={sent.id}
              reply={reply ?? (isDemo ? DEMO_REPLY : "")}
              // The demo thinks for a moment. A real reply has already waited.
              sent={sent}
              wait={isDemo ? 1.2 : 0}
            />
          ) : (
            <p className="absolute inset-0 flex items-center justify-center text-[14px] text-zinc-500 dark:text-zinc-400">
              {over ? "Let go to add them" : "Drop photos anywhere here"}
            </p>
          )}
        </div>

        <form
          className={cn(
            "relative rounded-[22px] bg-zinc-100 p-1.5 transition-shadow duration-150 dark:bg-white/[0.06]",
            over && "shadow-[0_0_0_2px_rgb(13_148_136)]"
          )}
          onSubmit={submit}
        >
          <Tray
            onMove={(from, to) => setPrints((all) => move(all, from, to))}
            onRemove={remove}
            prints={prints}
            trayRef={tray}
          />
          <div className="flex items-center gap-1">
            <button
              aria-label="Add photos"
              className={cn(
                "relative flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-600 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-200/80 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100",
                FOCUS
              )}
              onClick={() => picker.current?.click()}
              type="button"
            >
              <Plus aria-hidden="true" className="size-[18px]" />
            </button>
            <input
              accept="image/*"
              className="hidden"
              multiple
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
              ref={picker}
              type="file"
            />
            <input
              aria-label="Message"
              autoComplete="off"
              className="h-9 min-w-0 flex-1 bg-transparent px-1.5 text-[15px] text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-100 dark:placeholder:text-zinc-400 [@media(pointer:coarse)]:text-base"
              onChange={(event) => setText(event.target.value)}
              placeholder={placeholder}
              ref={field}
              value={text}
            />
            <button
              aria-label="Send"
              className={cn(
                "relative flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-700 disabled:bg-zinc-200 disabled:text-zinc-400 dark:bg-white dark:text-zinc-900 dark:disabled:bg-white/[0.08] dark:disabled:text-zinc-500 dark:hover:bg-zinc-200",
                FOCUS
              )}
              disabled={!ready}
              type="submit"
            >
              <ArrowUp aria-hidden="true" className="size-[18px]" />
            </button>
          </div>
        </form>
      </section>
    </MotionConfig>
  );
}

interface Held {
  id: string;
  startX: number;
  /** From the pointer to the print's left edge. */
  grip: number;
  x: number;
  moved: boolean;
  /** The order when it was picked up. Moving a held element would drop it. */
  order: string[];
}

/** A pile until you press it. Then a row you can put in order. */
function Tray({
  prints,
  trayRef,
  onMove,
  onRemove,
}: {
  prints: Print[];
  trayRef: { current: HTMLDivElement | null };
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
}) {
  const [openState, setOpen] = useState(false);
  const [width, setWidth] = useState(0);
  const [held, setHeld] = useState<Held | null>(null);
  const pile = useRef<HTMLButtonElement>(null);
  const shown = prints.length > 0;
  const open = openState && shown;

  useEffect(() => {
    const el = trayRef.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, [trayRef]);

  // Pressing anywhere else gathers them again.
  useEffect(() => {
    if (!open) {
      return;
    }
    const gather = (event: globalThis.PointerEvent) => {
      if (!trayRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", gather);
    return () => document.removeEventListener("pointerdown", gather);
  }, [open, trayRef]);

  // On a narrow screen the row overlaps rather than running out.
  const step = Math.min(
    PRINT.width + GAP,
    (width - PRINT.width) / Math.max(1, prints.length - 1)
  );
  const laid = prints.map((print, i) => ({ print, i }));
  if (held) {
    laid.sort(
      (a, b) => held.order.indexOf(a.print.id) - held.order.indexOf(b.print.id)
    );
  }
  const slot = (i: number) => i * (open ? step : PILE_STEP);

  const focusPrint = (id: string) =>
    requestAnimationFrame(() =>
      trayRef.current
        ?.querySelector<HTMLElement>(`[data-print="${id}"] button`)
        ?.focus()
    );

  const removeAt = (i: number) => {
    const next = prints[i + 1] ?? prints[i - 1];
    onRemove(prints[i].id);
    if (next) {
      focusPrint(next.id);
    }
  };

  const onKeyDown = (event: KeyboardEvent, i: number) => {
    const to = i + ({ ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0);
    if (to !== i && prints[to]) {
      event.preventDefault();
      onMove(i, to);
      focusPrint(prints[i].id);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeAt(i);
    }
  };

  const hold = (event: PointerEvent<HTMLElement>, i: number) => {
    if (event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld({
      id: prints[i].id,
      startX: event.clientX,
      grip: event.clientX - slot(i),
      x: slot(i),
      moved: false,
      order: prints.map((print) => print.id),
    });
  };

  const drag = (event: PointerEvent<HTMLElement>, i: number) => {
    if (!held || held.id !== prints[i].id) {
      return;
    }
    const slack = event.pointerType === "mouse" ? 2 : 8;
    const moved = held.moved || Math.abs(event.clientX - held.startX) > slack;
    if (!moved) {
      return;
    }
    const x = Math.min(
      Math.max(event.clientX - held.grip, -10),
      step * (prints.length - 1) + 10
    );
    setHeld({ ...held, x, moved });
    const to = Math.min(
      prints.length - 1,
      Math.max(0, Math.round(x / Math.max(1, step)))
    );
    if (to !== i) {
      onMove(i, to);
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape gathers the row from any print in it
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: same
    <div
      className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          requestAnimationFrame(() => pile.current?.focus());
        }
      }}
      style={{ gridTemplateRows: shown ? "1fr" : "0fr" }}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="mt-2.5 mb-3" style={{ height: PRINT.height }} />
      </div>
      <div
        className="pointer-events-none absolute inset-x-3.5 top-4"
        ref={trayRef}
        style={{ height: PRINT.height }}
      >
        <AnimatePresence>
          {laid.map(({ print, i }) => (
            <TrayPrint
              dragX={held?.id === print.id && held.moved ? held.x : null}
              handlers={{
                onKeyDown: (event) => onKeyDown(event, i),
                onLostPointerCapture: () => {
                  setHeld(null);
                  focusPrint(print.id);
                },
                onPointerDown: (event) => hold(event, i),
                onPointerMove: (event) => drag(event, i),
              }}
              i={i}
              key={print.id}
              onRemove={() => removeAt(i)}
              open={open}
              print={print}
              total={prints.length}
              x={slot(i)}
            />
          ))}
        </AnimatePresence>
        {shown && !open && (
          <button
            aria-expanded={false}
            aria-label={`Arrange ${prints.length} photos`}
            className={cn(
              "group pointer-events-auto absolute -inset-x-1.5 -inset-y-2 z-20 flex items-center rounded-2xl text-left",
              FOCUS
            )}
            onClick={() => {
              setOpen(true);
              focusPrint(prints[0].id);
            }}
            ref={pile}
            type="button"
          >
            <span
              className="text-[13px] leading-5"
              style={{
                paddingLeft: PRINT.width + PILE_STEP * (prints.length - 1) + 26,
              }}
            >
              <span className="block font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                {prints.length} {prints.length === 1 ? "photo" : "photos"}
              </span>
              <span className="block text-zinc-500 transition-colors duration-150 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-100">
                {prints.length === 1 ? "Look closer" : "Put them in order"}
              </span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

/** One print in the tray: tilted in the pile, straight and movable in the row. */
function TrayPrint({
  print,
  i,
  total,
  x,
  open,
  dragX,
  handlers,
  onRemove,
}: {
  print: Print;
  i: number;
  total: number;
  x: number;
  open: boolean;
  /** Where the pointer holds it, or null. */
  dragX: number | null;
  handlers: Pick<
    ComponentProps<"button">,
    "onKeyDown" | "onLostPointerCapture" | "onPointerDown" | "onPointerMove"
  >;
  onRemove: () => void;
}) {
  const dragged = dragX !== null;
  const tilt = TILT[i % TILT.length];
  const delay = open ? 0 : i * 0.045;
  return (
    <motion.div
      animate={{
        opacity: 1,
        x: dragX ?? x,
        y: dragged ? -6 : 0,
        rotate: open ? 0 : tilt,
        scale: 1,
      }}
      className={cn("absolute top-0 left-0", open && "pointer-events-auto")}
      data-print={print.id}
      exit={{ opacity: 0, transition: { duration: 0 } }}
      initial={{
        opacity: 0,
        x: print.from?.x ?? x + 24,
        y: print.from?.y ?? -150,
        rotate: tilt * 3,
        scale: 1.25,
      }}
      style={{ ...PRINT, zIndex: dragged ? 10 : i }}
      transition={{
        default: { ...SETTLE, delay },
        x: dragged ? { duration: 0 } : { ...SETTLE, delay },
        opacity: { duration: 0.15, delay },
      }}
    >
      <button
        aria-label={`${print.alt}, ${i + 1} of ${total}. Use the arrow keys to move it.`}
        className={cn(
          "block size-full touch-pan-y select-none rounded-[14px]",
          dragged ? "cursor-grabbing" : "cursor-grab",
          FOCUS
        )}
        tabIndex={open ? 0 : -1}
        type="button"
        {...handlers}
      >
        <Paper photo={print} progress={print.progress} radius={14} />
      </button>
      <button
        aria-label={`Remove ${print.alt}`}
        className={cn(
          "absolute -top-2 -left-2 flex size-6 items-center justify-center rounded-full bg-zinc-900 text-white transition-[opacity,background-color] duration-150 after:absolute after:-inset-2 hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
          (!open || dragged) && "pointer-events-none opacity-0",
          FOCUS
        )}
        onClick={onRemove}
        tabIndex={open ? 0 : -1}
        type="button"
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </motion.div>
  );
}

/** A print. It starts blank and develops as the upload goes. */
function Paper({
  photo: { src, alt },
  progress = 1,
  radius,
}: {
  photo: DroppedPhoto;
  progress?: number;
  radius: number;
}) {
  const left = 1 - progress;
  return (
    <span
      className="block size-full bg-white p-[3px] shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.1),0_8px_18px_-8px_rgb(0_0_0/0.35)] dark:bg-zinc-100"
      style={{ borderRadius: radius }}
    >
      <span
        className="block size-full overflow-hidden bg-zinc-200"
        style={{ borderRadius: radius - 3 }}
      >
        {/* biome-ignore lint/performance/noImgElement: works without an image host in next.config */}
        <img
          alt={alt}
          className="size-full object-cover transition-[filter,opacity] duration-300 ease-out"
          draggable={false}
          height={480}
          src={src}
          style={{
            opacity: 0.12 + 0.88 * progress,
            filter: left
              ? `blur(${(left * 7).toFixed(1)}px) saturate(${progress.toFixed(2)}) brightness(${(1 + left * 0.5).toFixed(2)})`
              : "none",
          }}
          width={400}
        />
      </span>
    </span>
  );
}

function Message({
  sent,
  reply,
  wait,
}: {
  sent: Sent;
  reply: string;
  /** Seconds before the first word. */
  wait: number;
}) {
  const { photos, text, takeoffs } = sent;
  const pile = useRef<HTMLDivElement>(null);

  // Each print leaves the tray from where it lay.
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const flights = Array.from(pile.current?.children ?? []).flatMap(
      (child, i) => {
        const from = takeoffs.get(photos[i]?.id);
        if (!from) {
          return [];
        }
        const to = child.getBoundingClientRect();
        const x = from.x - (to.left + to.width / 2);
        const y = from.y - (to.top + to.height / 2);
        return child.animate(
          [
            {
              transform: `translate(${x}px, ${y}px) scale(${from.width / LARGE.width})`,
            },
            { transform: "none" },
          ],
          {
            duration: 560,
            delay: i * 45,
            easing: EASE_MOVE,
            fill: "backwards",
          }
        );
      }
    );
    return () => {
      for (const flight of flights) {
        flight.cancel();
      }
    };
  }, [photos, takeoffs]);

  return (
    <div className="flex h-full flex-col px-1 pt-3">
      {photos.length > 0 && (
        <div
          className="relative mr-2 shrink-0 self-end"
          ref={pile}
          style={{
            width: LARGE.width + LARGE.step * (photos.length - 1),
            maxWidth: "calc(100% - 12px)",
            height: LARGE.height,
          }}
        >
          {photos.map((one, i) => (
            <div
              className="absolute top-0"
              key={one.id}
              style={{
                width: LARGE.width,
                height: LARGE.height,
                left:
                  photos.length > 1
                    ? `calc((100% - ${LARGE.width}px) * ${i / (photos.length - 1)})`
                    : 0,
                zIndex: i,
              }}
            >
              <div
                className="size-full"
                style={{ rotate: `${TILT[i % TILT.length] * 0.8}deg` }}
              >
                <Paper photo={one} radius={20} />
              </div>
            </div>
          ))}
        </div>
      )}
      {text && (
        <motion.p
          animate={{ opacity: 1, y: 0 }}
          className="mt-7 max-w-[85%] self-end rounded-[20px] rounded-br-md bg-zinc-100 px-4 py-2.5 text-[15px] text-zinc-900 leading-6 dark:bg-white/[0.08] dark:text-zinc-100"
          initial={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.35, delay: 0.12, ease: EASE_OUT }}
        >
          {text}
        </motion.p>
      )}
      {reply && (
        <p className="mt-5 text-pretty pr-6 text-[15px] text-zinc-800 leading-6 dark:text-zinc-200">
          {reply.split(" ").map((word, i) => (
            <motion.span
              animate={{ opacity: 1, filter: "blur(0px)" }}
              initial={{ opacity: 0, filter: "blur(4px)" }}
              // biome-ignore lint/suspicious/noArrayIndexKey: a reply only grows at its end
              key={i}
              transition={{ duration: 0.3, delay: wait && wait + i * 0.045 }}
            >
              {word}{" "}
            </motion.span>
          ))}
        </p>
      )}
    </div>
  );
}
