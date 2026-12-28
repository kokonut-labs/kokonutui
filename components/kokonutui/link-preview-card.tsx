"use client";

/**
 * @author: @dorianbaffier
 * @description: Link Preview Card
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronsDownUp, ChevronsUpDown, Link2, X } from "lucide-react";
import {
  AnimatePresence,
  animate,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface LinkPreview {
  url: string;
  title: string;
  description?: string;
  /** A wide picture, usually the page's Open Graph image. */
  image?: string;
  /** The site's icon. Without one, its first letter shows on `color`. */
  icon?: string;
  color?: string;
}

export interface LinkPreviewCardProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** What the card opens on. Pass null to start with an empty field. */
  defaultPreview?: LinkPreview | null;
  /** Reads a page's title, text and picture, usually from your own API route. */
  onFetch?: (url: string) => Promise<LinkPreview>;
  /** Offered while the field is empty. */
  recent?: string[];
  onPreviewChange?: (preview: LinkPreview | null) => void;
  placeholder?: string;
}

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=1000&h=524&fit=crop&auto=format&q=75`;

const DEMO: LinkPreview[] = [
  {
    url: "https://en.wikipedia.org/wiki/Mount_Fuji?wprov=sfla1",
    title: "Mount Fuji",
    description:
      "An active stratovolcano on Honshu and the highest mountain in Japan, 3,776 metres above the sea.",
    image: unsplash("1490806843957-31f4c9a91c65"),
    color: "#27272a",
  },
  {
    url: "https://unsplash.com/s/photos/ceramics?utm_source=share",
    title: "Ceramics pictures",
    description: "Bowls, cups and vases, free to use in your own work.",
    image: unsplash("1610701596007-11502861dcfa"),
    color: "#c2410c",
  },
  {
    url: "https://www.gotokyo.org/en/index.html?ref=newsletter",
    title: "The official Tokyo travel guide",
    description: "Where to eat, stay and walk, neighbourhood by neighbourhood.",
    image: unsplash("1503899036084-c55cdd92da26"),
    color: "#1d4ed8",
  },
];

const WIDTH_OVER_HEIGHT = 1.91;
const FOLDED = 90;
const EASE = [0.32, 0.72, 0, 1] as const;
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100";
const ICON_BUTTON = cn(
  "flex size-9 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100",
  FOCUS
);

const PROTOCOL = /^[a-z][a-z0-9+.-]*:\/\//i;
const WWW = /^www\./;
const SPACE = /\s/;

/** A web address from what was typed, or null. */
function toUrl(text: string) {
  const trimmed = text.trim();
  if (!trimmed || SPACE.test(trimmed)) {
    return null;
  }
  try {
    const url = new URL(
      PROTOCOL.test(trimmed) ? trimmed : `https://${trimmed}`
    );
    const web = url.protocol === "https:" || url.protocol === "http:";
    return web && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

/** The address in three parts: only the middle one is worth keeping. */
function partsOf(url: string) {
  const { protocol, hostname, pathname, search, hash } = new URL(url);
  const host = hostname.replace(WWW, "");
  return {
    before: `${protocol}//${host === hostname ? "" : "www."}`,
    host,
    after: `${pathname === "/" ? "" : pathname}${search}${hash}`,
  };
}

/** "W" for en.wikipedia.org: the longest part is the site's own name. */
const letterOf = (url: string) =>
  partsOf(url)
    .host.split(".")
    .reduce((a, b) => (b.length > a.length ? b : a))
    .charAt(0);

/** Waits for the picture, though never long: a slow one unfolds blank and fills in. */
const loaded = (src: string) =>
  new Promise<void>((resolve) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => resolve();
    image.src = src;
    setTimeout(resolve, 2500);
  });

/** The page, once its picture is ready to be shown. */
async function readPage(
  url: string,
  onFetch: (url: string) => Promise<LinkPreview>
) {
  const found = await onFetch(url);
  if (found.image) {
    await loaded(found.image);
  }
  return { ...found, url };
}

const demoFetch = (url: string) =>
  new Promise<LinkPreview>((resolve) => {
    setTimeout(
      () =>
        resolve(
          DEMO.find((page) => page.url === url) ?? {
            url,
            title: partsOf(url).host,
            description: "Pass onFetch to read this page for real.",
          }
        ),
      1100
    );
  });

function SiteIcon({ page, size }: { page: LinkPreview; size: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center bg-center bg-cover font-semibold text-white uppercase"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.55,
        borderRadius: size * 0.3,
        backgroundColor: page.icon ? undefined : (page.color ?? "#52525b"),
        backgroundImage: page.icon && `url(${JSON.stringify(page.icon)})`,
      }}
    >
      {page.icon ? null : letterOf(page.url)}
    </span>
  );
}

/** Slides its content open to its own width. */
function Trim({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <motion.span
      animate={{ width: show ? "auto" : 0, opacity: show ? 1 : 0 }}
      className="inline-block overflow-hidden whitespace-pre align-bottom text-zinc-400 dark:text-zinc-500"
      initial={false}
      transition={{ duration: 0.5, ease: EASE }}
    >
      {children}
    </motion.span>
  );
}

const cos = (deg: number) => Math.cos((deg * Math.PI) / 180);

/**
 * The picture, creased across the middle. `open` runs from 0, folded flat
 * under the address, to 1. Both halves turn by the same angle, so the space
 * it takes is always the height you see.
 */
function FoldedPicture({
  src,
  open,
}: {
  src: string;
  open: MotionValue<number>;
}) {
  const angle = useTransform(open, (o) => (1 - o) * FOLDED);
  const height = useTransform(
    angle,
    (a) => `${((100 / WIDTH_OVER_HEIGHT) * cos(a)).toFixed(3)}cqw`
  );
  const top = useTransform(angle, (a) => `rotateX(${-a}deg)`);
  const bottom = useTransform(angle, (a) => `rotateX(${2 * a}deg)`);
  const shade = useTransform(angle, [0, FOLDED], [0, 0.55]);
  const light = useTransform(angle, [0, FOLDED], [0, 0.2]);
  const seen = useTransform(open, [0.01, 0.06], [0, 1]);
  const image = `url(${JSON.stringify(src)})`;
  const half =
    "absolute inset-x-0 h-full bg-[length:100%_200%] bg-zinc-200 [backface-visibility:hidden] dark:bg-zinc-800";
  return (
    <div className="@container">
      <motion.div className="relative" style={{ height, opacity: seen }}>
        <div
          className="absolute inset-x-0 top-0 [perspective:1400px]"
          style={{ height: `${50 / WIDTH_OVER_HEIGHT}cqw` }}
        >
          <motion.div
            className="absolute inset-0 origin-top [transform-style:preserve-3d]"
            style={{ transform: top }}
          >
            <div
              className={cn(half, "top-0 rounded-t-2xl bg-top")}
              style={{ backgroundImage: image }}
            >
              <motion.span
                className="absolute inset-0 rounded-t-2xl bg-black"
                style={{ opacity: shade }}
              />
            </div>
            <motion.div
              className={cn(
                half,
                "top-full origin-top rounded-b-2xl bg-bottom"
              )}
              style={{ backgroundImage: image, transform: bottom }}
            >
              <motion.span
                className="absolute inset-0 rounded-b-2xl bg-white"
                style={{ opacity: light }}
              />
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

function Recent({
  links,
  onPick,
}: {
  links: string[];
  onPick: (url: string) => void;
}) {
  return (
    <ul className="px-1 pt-1 pb-1">
      {links.map((url) => {
        const { host, after } = partsOf(url);
        return (
          <li key={url}>
            <button
              className={cn(
                "flex h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-[14px] transition-colors duration-150 hover:bg-zinc-100 dark:hover:bg-white/[0.06]",
                FOCUS
              )}
              onClick={() => onPick(url)}
              type="button"
            >
              <SiteIcon
                page={
                  DEMO.find((page) => page.url === url) ?? { url, title: host }
                }
                size={20}
              />
              <span className="truncate text-zinc-500 dark:text-zinc-400">
                <span className="text-zinc-900 dark:text-zinc-100">{host}</span>
                {after}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Spinner() {
  return (
    <motion.svg
      animate={{ rotate: 360 }}
      aria-hidden="true"
      className="size-5 text-zinc-400"
      transition={{
        duration: 0.8,
        ease: "linear",
        repeat: Number.POSITIVE_INFINITY,
      }}
      viewBox="0 0 20 20"
    >
      <circle
        cx="10"
        cy="10"
        fill="none"
        r="7"
        stroke="currentColor"
        strokeDasharray="30 14"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </motion.svg>
  );
}

/** A link, then a spinner, then the site's own icon. */
function Mark({
  page,
  reading,
}: {
  page: LinkPreview | null;
  reading: boolean;
}) {
  if (page) {
    return <SiteIcon page={page} size={20} />;
  }
  return reading ? (
    <Spinner />
  ) : (
    <Link2 aria-hidden className="size-5 text-zinc-400" />
  );
}

/**
 * Paste a link: the address sheds everything but the site's name, and the
 * page's picture unfolds from under it.
 */
export default function LinkPreviewCard({
  defaultPreview = DEMO[0],
  onFetch = demoFetch,
  recent = DEMO.map((page) => page.url),
  onPreviewChange,
  placeholder = "Paste a link",
  className,
  ...props
}: LinkPreviewCardProps) {
  const reduce = useReducedMotion();
  const [page, setPage] = useState<LinkPreview | null>(defaultPreview);
  const [url, setUrl] = useState<string | null>(defaultPreview?.url ?? null);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [pictured, setPictured] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const refocus = useRef(false);
  const open = useMotionValue(defaultPreview?.image ? 1 : 0);

  const fold = (to: 0 | 1) => {
    animate(
      open,
      to,
      reduce ? { duration: 0 } : { duration: to ? 0.75 : 0.45, ease: EASE }
    );
  };

  useEffect(() => {
    // Back to the field after Remove, once it is on the page again.
    if (url === null && refocus.current) {
      refocus.current = false;
      input.current?.focus();
    }
  }, [url]);

  const read = async (raw: string) => {
    const next = toUrl(raw);
    if (!next) {
      setProblem(raw.trim() ? "That doesn’t look like a web address." : null);
      return;
    }
    request.current += 1;
    const mine = request.current;
    setProblem(null);
    setUrl(next);
    setPage(null);
    setPictured(true);
    open.jump(0);
    // The field is about to leave; keep the keyboard on the card.
    card.current?.focus({ preventScroll: true });
    try {
      const found = await readPage(next, onFetch);
      if (mine === request.current) {
        setPage(found);
        onPreviewChange?.(found);
        if (found.image) {
          fold(1);
        }
      }
    } catch {
      if (mine === request.current) {
        setUrl(null);
        setText(raw);
        setProblem("Couldn’t read that page. Try again?");
        refocus.current = true;
      }
    }
  };

  const remove = () => {
    request.current += 1;
    refocus.current = true;
    setUrl(null);
    setPage(null);
    setText("");
    open.jump(0);
    onPreviewChange?.(null);
  };

  const address = url ? partsOf(url) : null;
  const reading = url !== null && page === null;

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.5, ease: EASE }}
    >
      <div
        {...props}
        className={cn(
          "w-full max-w-[420px] rounded-3xl bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
        ref={card}
        tabIndex={-1}
      >
        <div className="flex h-11 items-center gap-2.5 pl-3">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="flex size-5 shrink-0"
              exit={{ opacity: 0, scale: 0.6 }}
              initial={{ opacity: 0, scale: 0.6 }}
              key={page ? page.url : String(reading)}
              transition={{ duration: 0.2 }}
            >
              <Mark page={page} reading={reading} />
            </motion.span>
          </AnimatePresence>
          {address ? (
            <p
              className={cn(
                "min-w-0 flex-1 overflow-hidden whitespace-nowrap text-[14px]",
                reading &&
                  "[mask-image:linear-gradient(to_right,#000_82%,transparent)]"
              )}
              title={url ?? undefined}
            >
              <Trim show={reading}>{address.before}</Trim>
              <span className="font-medium">{address.host}</span>
              <Trim show={reading}>{address.after}</Trim>
            </p>
          ) : (
            <input
              aria-invalid={problem !== null}
              aria-label={placeholder}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-zinc-400 sm:text-[14px] dark:placeholder:text-zinc-500"
              inputMode="url"
              onChange={(event) => {
                setText(event.target.value);
                setProblem(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  read(text);
                }
              }}
              onPaste={(event) => {
                const pasted = event.clipboardData.getData("text");
                if (!text && toUrl(pasted)) {
                  event.preventDefault();
                  read(pasted);
                }
              }}
              placeholder={placeholder}
              ref={input}
              spellCheck={false}
              value={text}
            />
          )}
          {url && (
            <span className="flex shrink-0 items-center">
              {page?.image && (
                <button
                  aria-label="Show the picture"
                  aria-pressed={pictured}
                  className={ICON_BUTTON}
                  onClick={() => {
                    setPictured(!pictured);
                    fold(pictured ? 0 : 1);
                  }}
                  type="button"
                >
                  {pictured ? (
                    <ChevronsDownUp aria-hidden className="size-[18px]" />
                  ) : (
                    <ChevronsUpDown aria-hidden className="size-[18px]" />
                  )}
                </button>
              )}
              <button
                aria-label="Remove the link"
                className={ICON_BUTTON}
                onClick={remove}
                type="button"
              >
                <X aria-hidden className="size-[18px]" />
              </button>
            </span>
          )}
        </div>

        {page?.image && (
          <div aria-hidden className="pt-1">
            <FoldedPicture open={open} src={page.image} />
          </div>
        )}

        <AnimatePresence initial={false} mode="popLayout">
          {page && (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              initial={{ height: 0, opacity: 0 }}
              key={page.url}
            >
              <div className="px-3 pt-3 pb-3">
                <a
                  className={cn(
                    "-mx-1 block rounded-md px-1 font-semibold text-[17px] leading-snug tracking-tight decoration-1 decoration-zinc-400 underline-offset-4 hover:underline",
                    FOCUS
                  )}
                  href={page.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <span className="line-clamp-2">{page.title}</span>
                </a>
                {page.description && (
                  <p className="mt-1 line-clamp-2 text-pretty text-[14px] text-zinc-500 leading-normal dark:text-zinc-400">
                    {page.description}
                  </p>
                )}
              </div>
            </motion.div>
          )}
          {url === null && (problem || recent.length > 0) && (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              initial={{ height: 0, opacity: 0 }}
              key="empty"
            >
              {problem ? (
                <p
                  className="px-3 pt-0.5 pb-2 text-[13px] text-red-600 dark:text-red-400"
                  role="alert"
                >
                  {problem}
                </p>
              ) : null}
              {recent.length > 0 && <Recent links={recent} onPick={read} />}
            </motion.div>
          )}
        </AnimatePresence>
        <span aria-live="polite" className="sr-only">
          {reading ? "Reading the page" : page?.title}
        </span>
      </div>
    </MotionConfig>
  );
}
