"use client";

/**
 * @author: @dorianbaffier
 * @description: Logo Marquee
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface LogoMarqueeItem {
  name: string;
  /** Any image or SVG that fills its box. */
  logo: ReactNode;
  /** One short line, shown while the logo is under the lens. */
  line?: string;
}

export interface LogoMarqueeProps
  extends Omit<ComponentProps<"div">, "children"> {
  items?: LogoMarqueeItem[];
  /** Pixels per second. Negative runs the other way. */
  speed?: number;
  /** Starts the accessible name, before the list of logos. */
  label?: string;
}

const SLOT = 118;
const ZOOM = 1.5;
const LENS = 156;
const MAX_THROW = 1800;

/**
 * Grey logos drift past a glass lens. Whichever is under it comes up larger,
 * in its own colours, with a line on what it does.
 */
export default function LogoMarquee({
  items = ITEMS,
  speed = 30,
  label = "Works with",
  className,
  ...props
}: LogoMarqueeProps) {
  const root = useRef<HTMLDivElement>(null);
  const belt = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const motion = useRef({
    x: 0,
    v: speed,
    width: 0,
    /** Where the belt is heading, when someone picked a logo. */
    to: null as number | null,
    drag: false,
    hover: false,
    keys: false,
    moved: 0,
    px: 0,
    t: 0,
  });
  const paint = useRef<() => void>(undefined);
  const [copies, setCopies] = useState(3);
  const [active, setActive] = useState(0);
  const count = items.length;
  const loop = count * SLOT;

  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const m = motion.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    paint.current = () => {
      const x = ((m.x % loop) + loop) % loop;
      const mid = m.width / 2;
      if (belt.current) {
        belt.current.style.transform = `translate3d(${-x}px,0,0)`;
      }
      if (glass.current) {
        glass.current.style.transform = `translate3d(${LENS / 2 - (mid + x) * ZOOM}px,0,0) scale(${ZOOM})`;
      }
      setActive(Math.floor((x + mid) / SLOT) % count);
    };
    const resize = new ResizeObserver(() => {
      const first = m.width === 0;
      m.width = node.clientWidth;
      if (first && still) {
        // Nothing drifts, so rest with a logo square under the glass.
        m.x = (Math.ceil(m.width / 2 / SLOT) + 0.5) * SLOT - m.width / 2;
      }
      setCopies(Math.ceil((m.width + SLOT) / loop) + 1);
      paint.current?.();
    });
    resize.observe(node);

    let raf = 0;
    let last = 0;
    const step = (dt: number) => {
      if (m.to !== null) {
        const gap = m.to - m.x;
        m.x += gap * (still ? 1 : 1 - Math.exp(-dt * 7));
        m.v = 0;
        if (Math.abs(gap) < 0.3 && !(m.hover || m.keys)) {
          m.to = null;
        }
        return;
      }
      const cruise = m.hover ? speed * 0.25 : speed;
      const goal = still || m.keys ? 0 : cruise;
      m.v += (goal - m.v) * (1 - Math.exp(-dt * 2.6));
      m.x += m.v * dt;
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!m.drag) {
        step(dt);
        paint.current?.();
      }
      raf = requestAnimationFrame(tick);
    };
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (entry.isIntersecting) {
        raf = requestAnimationFrame(tick);
      }
    });
    visible.observe(node);
    return () => {
      cancelAnimationFrame(raf);
      visible.disconnect();
      resize.disconnect();
    };
  }, [count, loop, speed]);

  /** Bring the logo in a slot to the middle. */
  const bring = (slot: number) => {
    const m = motion.current;
    m.to = (slot + 0.5) * SLOT - m.width / 2;
  };

  const row = (large: boolean) =>
    Array.from({ length: copies }, (_, copy) =>
      items.map((item) => (
        <span
          className="grid h-full shrink-0 place-items-center"
          key={`${copy}-${item.name}`}
          style={{ width: SLOT }}
        >
          <span
            className={cn(
              "grid size-9 place-items-center text-neutral-900 dark:text-white",
              !large && "opacity-45 grayscale dark:opacity-55"
            )}
          >
            {item.logo}
          </span>
        </span>
      ))
    );

  return (
    <div {...props} className={cn("w-full select-none", className)}>
      {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveElementInteractions: one strip you drag, or move with the arrow keys */}
      <div
        aria-label={`${label} ${items.map((item) => item.name).join(", ")}`}
        className="group relative h-[236px] w-full cursor-grab touch-pan-y overflow-hidden outline-none active:cursor-grabbing"
        onBlur={() => {
          motion.current.keys = false;
          motion.current.to = null;
        }}
        onFocus={(event) => {
          motion.current.keys = event.currentTarget.matches(":focus-visible");
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
            return;
          }
          event.preventDefault();
          const m = motion.current;
          m.keys = true;
          const at = Math.floor(((m.to ?? m.x) + m.width / 2) / SLOT);
          bring(at + (event.key === "ArrowRight" ? 1 : -1));
        }}
        onPointerCancel={() => {
          motion.current.drag = false;
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          Object.assign(motion.current, {
            drag: true,
            to: null,
            moved: 0,
            v: 0,
            px: event.clientX,
            t: event.timeStamp,
          });
        }}
        onPointerEnter={(event) => {
          motion.current.hover = event.pointerType === "mouse";
        }}
        onPointerLeave={() => {
          motion.current.hover = false;
        }}
        onPointerMove={(event) => {
          const m = motion.current;
          if (!m.drag) {
            return;
          }
          const dx = m.px - event.clientX;
          const dt = Math.max(1, event.timeStamp - m.t) / 1000;
          m.x += dx;
          m.moved += Math.abs(dx);
          m.v = m.v * 0.6 + (dx / dt) * 0.4;
          m.px = event.clientX;
          m.t = event.timeStamp;
          paint.current?.();
        }}
        onPointerUp={(event) => {
          const m = motion.current;
          m.drag = false;
          if (m.moved < 5) {
            const { left } = event.currentTarget.getBoundingClientRect();
            bring(Math.floor((m.x + event.clientX - left) / SLOT));
            return;
          }
          const held = event.timeStamp - m.t > 80;
          m.v = held ? 0 : Math.max(-MAX_THROW, Math.min(MAX_THROW, m.v));
        }}
        ref={root}
        role="group"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys move the belt
        tabIndex={0}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)]"
        >
          <div className="flex h-full w-max will-change-transform" ref={belt}>
            {row(false)}
          </div>
        </div>

        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-white dark:bg-neutral-800",
            "shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_4px_rgb(0_0_0/0.06),0_24px_48px_-12px_rgb(0_0_0/0.25)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.16),0_24px_48px_-12px_rgb(0_0_0/0.8)]",
            "group-focus-visible:ring-2 group-focus-visible:ring-neutral-900 group-focus-visible:ring-offset-4 group-focus-visible:ring-offset-white dark:group-focus-visible:ring-white dark:group-focus-visible:ring-offset-neutral-950"
          )}
          style={{ width: LENS, height: LENS }}
        >
          <div
            className="flex h-full w-max origin-[0_50%] will-change-transform"
            ref={glass}
          >
            {row(true)}
          </div>
          {/* The rim: a thick edge that darkens, and light caught top left. */}
          <div className="absolute inset-0 rounded-full shadow-[inset_0_0_18px_4px_rgb(0_0_0/0.09),inset_0_0_0_5px_rgb(255_255_255/0.75),inset_0_0_0_6px_rgb(0_0_0/0.05)] dark:shadow-[inset_0_0_22px_6px_rgb(0_0_0/0.55),inset_0_0_0_5px_rgb(255_255_255/0.07),inset_0_0_0_6px_rgb(0_0_0/0.35)]" />
          <svg
            aria-hidden="true"
            className="absolute inset-0 size-full"
            viewBox="0 0 156 156"
          >
            <path
              className="stroke-white dark:stroke-white/45"
              d="M27 52a57 57 0 0 1 36-29"
              fill="none"
              strokeLinecap="round"
              strokeWidth="3.5"
            />
          </svg>
        </div>
      </div>

      <div className="relative mx-auto h-14 max-w-sm text-center">
        {items.map((item, i) => (
          <p
            aria-hidden={i !== active}
            className={cn(
              "absolute inset-x-0 top-1 transition-[opacity,translate,filter] ease-out motion-reduce:transition-none",
              i === active
                ? "opacity-100 blur-none delay-75 duration-300"
                : "pointer-events-none translate-y-1.5 opacity-0 blur-[2px] duration-150"
            )}
            key={item.name}
          >
            <span className="block truncate font-semibold text-[17px] text-neutral-900 leading-6 tracking-[-0.01em] dark:text-white">
              {item.name}
            </span>
            {item.line ? (
              <span className="block truncate text-[15px] text-neutral-500 leading-6 dark:text-neutral-400">
                {item.line}
              </span>
            ) : null}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Marks from svgl.app, in each brand's own colours. */
const LOGOS = {
  Slack: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 2447.6 2452.5"
    >
      <g clipRule="evenodd" fillRule="evenodd">
        <path
          d="m897.4 0c-135.3.1-244.8 109.9-244.7 245.2-.1 135.3 109.5 245.1 244.8 245.2h244.8v-245.1c.1-135.3-109.5-245.1-244.9-245.3.1 0 .1 0 0 0m0 654h-652.6c-135.3.1-244.9 109.9-244.8 245.2-.2 135.3 109.4 245.1 244.7 245.3h652.7c135.3-.1 244.9-109.9 244.8-245.2.1-135.4-109.5-245.2-244.8-245.3z"
          fill="#36c5f0"
        />
        <path
          d="m2447.6 899.2c.1-135.3-109.5-245.1-244.8-245.2-135.3.1-244.9 109.9-244.8 245.2v245.3h244.8c135.3-.1 244.9-109.9 244.8-245.3zm-652.7 0v-654c.1-135.2-109.4-245-244.7-245.2-135.3.1-244.9 109.9-244.8 245.2v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.3z"
          fill="#2eb67d"
        />
        <path
          d="m1550.1 2452.5c135.3-.1 244.9-109.9 244.8-245.2.1-135.3-109.5-245.1-244.8-245.2h-244.8v245.2c-.1 135.2 109.5 245 244.8 245.2zm0-654.1h652.7c135.3-.1 244.9-109.9 244.8-245.2.2-135.3-109.4-245.1-244.7-245.3h-652.7c-135.3.1-244.9 109.9-244.8 245.2-.1 135.4 109.4 245.2 244.7 245.3z"
          fill="#ecb22e"
        />
        <path
          d="m0 1553.2c-.1 135.3 109.5 245.1 244.8 245.2 135.3-.1 244.9-109.9 244.8-245.2v-245.2h-244.8c-135.3.1-244.9 109.9-244.8 245.2zm652.7 0v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.2v-653.9c.2-135.3-109.4-245.1-244.7-245.3-135.4 0-244.9 109.8-244.8 245.1 0 0 0 .1 0 0"
          fill="#e01e5a"
        />
      </g>
    </svg>
  ),
  Stripe: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="100 100 312 312"
    >
      <path
        clipRule="evenodd"
        d="m120 392 272-57.683V120l-272 58.357z"
        fill="#533afd"
        fillRule="evenodd"
      />
    </svg>
  ),
  Notion: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 256 268"
    >
      <path
        d="M16.092 11.538 164.09.608c18.179-1.56 22.85-.508 34.28 7.801l47.243 33.282C253.406 47.414 256 48.975 256 55.207v182.527c0 11.439-4.155 18.205-18.696 19.24L65.44 267.378c-10.913.517-16.11-1.043-21.825-8.327L8.826 213.814C2.586 205.487 0 199.254 0 191.97V29.726c0-9.352 4.155-17.153 16.092-18.188Z"
        fill="#FFF"
      />
      <path
        d="M164.09.608 16.092 11.538C4.155 12.573 0 20.374 0 29.726v162.245c0 7.284 2.585 13.516 8.826 21.843l34.789 45.237c5.715 7.284 10.912 8.844 21.825 8.327l171.864-10.404c14.532-1.035 18.696-7.801 18.696-19.24V55.207c0-5.911-2.336-7.614-9.21-12.66l-1.185-.856L198.37 8.409C186.94.1 182.27-.952 164.09.608ZM69.327 52.22c-14.033.945-17.216 1.159-25.186-5.323L23.876 30.778c-2.06-2.086-1.026-4.69 4.163-5.207l142.274-10.395c11.947-1.043 18.17 3.12 22.842 6.758l24.401 17.68c1.043.525 3.638 3.637.517 3.637L71.146 52.095l-1.819.125Zm-16.36 183.954V81.222c0-6.767 2.077-9.887 8.3-10.413L230.02 60.93c5.724-.517 8.31 3.12 8.31 9.879v153.917c0 6.767-1.044 12.49-10.387 13.008l-161.487 9.361c-9.343.517-13.489-2.594-13.489-10.921ZM212.377 89.53c1.034 4.681 0 9.362-4.681 9.897l-7.783 1.542v114.404c-6.758 3.637-12.981 5.715-18.18 5.715-8.308 0-10.386-2.604-16.609-10.396l-50.898-80.079v77.476l16.1 3.646s0 9.362-12.989 9.362l-35.814 2.077c-1.043-2.086 0-7.284 3.63-8.318l9.351-2.595V109.823l-12.98-1.052c-1.044-4.68 1.55-11.439 8.826-11.965l38.426-2.585 52.958 81.113v-71.76l-13.498-1.552c-1.043-5.733 3.111-9.896 8.3-10.404l35.84-2.087Z"
        fill="#000"
      />
    </svg>
  ),
  GitHub: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 1024 1024"
    >
      <path
        clipRule="evenodd"
        d="M8 0C3.58 0 0 3.58 0 8C0 11.54 2.29 14.53 5.47 15.59C5.87 15.66 6.02 15.42 6.02 15.21C6.02 15.02 6.01 14.39 6.01 13.72C4 14.09 3.48 13.23 3.32 12.78C3.23 12.55 2.84 11.84 2.5 11.65C2.22 11.5 1.82 11.13 2.49 11.12C3.12 11.11 3.57 11.7 3.72 11.94C4.44 13.15 5.59 12.81 6.05 12.6C6.12 12.08 6.33 11.73 6.56 11.53C4.78 11.33 2.92 10.64 2.92 7.58C2.92 6.71 3.23 5.99 3.74 5.43C3.66 5.23 3.38 4.41 3.82 3.31C3.82 3.31 4.49 3.1 6.02 4.13C6.66 3.95 7.34 3.86 8.02 3.86C8.7 3.86 9.38 3.95 10.02 4.13C11.55 3.09 12.22 3.31 12.22 3.31C12.66 4.41 12.38 5.23 12.3 5.43C12.81 5.99 13.12 6.7 13.12 7.58C13.12 10.65 11.25 11.33 9.47 11.53C9.76 11.78 10.01 12.26 10.01 13.01C10.01 14.08 10 14.94 10 15.21C10 15.42 10.15 15.67 10.55 15.59C13.71 14.53 16 11.53 16 8C16 3.58 12.42 0 8 0Z"
        fill="currentColor"
        fillRule="evenodd"
        transform="scale(64)"
      />
    </svg>
  ),
  Linear: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 100 100"
    >
      <path
        d="M1.225 61.523c-.222-.949.908-1.546 1.597-.857l36.512 36.512c.69.69.092 1.82-.857 1.597-18.425-4.323-32.93-18.827-37.252-37.252ZM.002 46.889a.99.99 0 0 0 .29.76L52.35 99.71c.201.2.478.307.76.29 2.37-.149 4.695-.46 6.963-.927.765-.157 1.03-1.096.478-1.648L2.576 39.448c-.552-.551-1.491-.286-1.648.479a50.067 50.067 0 0 0-.926 6.962ZM4.21 29.705a.988.988 0 0 0 .208 1.1l64.776 64.776c.289.29.726.375 1.1.208a49.908 49.908 0 0 0 5.185-2.684.981.981 0 0 0 .183-1.54L8.436 24.336a.981.981 0 0 0-1.541.183 49.896 49.896 0 0 0-2.684 5.185Zm8.448-11.631a.986.986 0 0 1-.045-1.354C21.78 6.46 35.111 0 49.952 0 77.592 0 100 22.407 100 50.048c0 14.84-6.46 28.172-16.72 37.338a.986.986 0 0 1-1.354-.045L12.659 18.074Z"
        fill="#5E6AD2"
      />
    </svg>
  ),
  Shopify: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 256 292"
    >
      <path
        d="M223.774 57.34c-.201-1.46-1.48-2.268-2.537-2.357-1.055-.088-23.383-1.743-23.383-1.743s-15.507-15.395-17.209-17.099c-1.703-1.703-5.029-1.185-6.32-.805-.19.056-3.388 1.043-8.678 2.68-5.18-14.906-14.322-28.604-30.405-28.604-.444 0-.901.018-1.358.044C129.31 3.407 123.644.779 118.75.779c-37.465 0-55.364 46.835-60.976 70.635-14.558 4.511-24.9 7.718-26.221 8.133-8.126 2.549-8.383 2.805-9.45 10.462C21.3 95.806.038 260.235.038 260.235l165.678 31.042 89.77-19.42S223.973 58.8 223.775 57.34zM156.49 40.848l-14.019 4.339c.005-.988.01-1.96.01-3.023 0-9.264-1.286-16.723-3.349-22.636 8.287 1.04 13.806 10.469 17.358 21.32zm-27.638-19.483c2.304 5.773 3.802 14.058 3.802 25.238 0 .572-.005 1.095-.01 1.624-9.117 2.824-19.024 5.89-28.953 8.966 5.575-21.516 16.025-31.908 25.161-35.828zm-11.131-10.537c1.617 0 3.246.549 4.805 1.622-12.007 5.65-24.877 19.88-30.312 48.297l-22.886 7.088C75.694 46.16 90.81 10.828 117.72 10.828z"
        fill="#95BF46"
      />
      <path
        d="M221.237 54.983c-1.055-.088-23.383-1.743-23.383-1.743s-15.507-15.395-17.209-17.099c-.637-.634-1.496-.959-2.394-1.099l-12.527 256.233 89.762-19.418S223.972 58.8 223.774 57.34c-.201-1.46-1.48-2.268-2.537-2.357"
        fill="#5E8E3E"
      />
      <path
        d="M135.242 104.585l-11.069 32.926s-9.698-5.176-21.586-5.176c-17.428 0-18.305 10.937-18.305 13.693 0 15.038 39.2 20.8 39.2 56.024 0 27.713-17.577 45.558-41.277 45.558-28.44 0-42.984-17.7-42.984-17.7l7.615-25.16s14.95 12.835 27.565 12.835c8.243 0 11.596-6.49 11.596-11.232 0-19.616-32.16-20.491-32.16-52.724 0-27.129 19.472-53.382 58.778-53.382 15.145 0 22.627 4.338 22.627 4.338"
        fill="#FFF"
      />
    </svg>
  ),
  Discord: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 256 199"
    >
      <path
        d="M216.856 16.597A208.502 208.502 0 0 0 164.042 0c-2.275 4.113-4.933 9.645-6.766 14.046-19.692-2.961-39.203-2.961-58.533 0-1.832-4.4-4.55-9.933-6.846-14.046a207.809 207.809 0 0 0-52.855 16.638C5.618 67.147-3.443 116.4 1.087 164.956c22.169 16.555 43.653 26.612 64.775 33.193A161.094 161.094 0 0 0 79.735 175.3a136.413 136.413 0 0 1-21.846-10.632 108.636 108.636 0 0 0 5.356-4.237c42.122 19.702 87.89 19.702 129.51 0a131.66 131.66 0 0 0 5.355 4.237 136.07 136.07 0 0 1-21.886 10.653c4.006 8.02 8.638 15.67 13.873 22.848 21.142-6.58 42.646-16.637 64.815-33.213 5.316-56.288-9.08-105.09-38.056-148.36ZM85.474 135.095c-12.645 0-23.015-11.805-23.015-26.18s10.149-26.2 23.015-26.2c12.867 0 23.236 11.804 23.015 26.2.02 14.375-10.148 26.18-23.015 26.18Zm85.051 0c-12.645 0-23.014-11.805-23.014-26.18s10.148-26.2 23.014-26.2c12.867 0 23.236 11.804 23.015 26.2 0 14.375-10.148 26.18-23.015 26.18Z"
        fill="#5865F2"
      />
    </svg>
  ),
  GitLab: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 32 32"
    >
      <path
        d="m31.46 12.78-.04-.12-4.35-11.35A1.14 1.14 0 0 0 25.94.6c-.24 0-.47.1-.66.24-.19.15-.33.36-.39.6l-2.94 9h-11.9l-2.94-9A1.14 1.14 0 0 0 6.07.58a1.15 1.15 0 0 0-1.14.72L.58 12.68l-.05.11a8.1 8.1 0 0 0 2.68 9.34l.02.01.04.03 6.63 4.97 3.28 2.48 2 1.52a1.35 1.35 0 0 0 1.62 0l2-1.52 3.28-2.48 6.67-5h.02a8.09 8.09 0 0 0 2.7-9.36Z"
        fill="#E24329"
      />
      <path
        d="m31.46 12.78-.04-.12a14.75 14.75 0 0 0-5.86 2.64l-9.55 7.24 6.09 4.6 6.67-5h.02a8.09 8.09 0 0 0 2.67-9.36Z"
        fill="#FC6D26"
      />
      <path
        d="m9.9 27.14 3.28 2.48 2 1.52a1.35 1.35 0 0 0 1.62 0l2-1.52 3.28-2.48-6.1-4.6-6.07 4.6Z"
        fill="#FCA326"
      />
      <path
        d="M6.44 15.3a14.71 14.71 0 0 0-5.86-2.63l-.05.12a8.1 8.1 0 0 0 2.68 9.34l.02.01.04.03 6.63 4.97 6.1-4.6-9.56-7.24Z"
        fill="#FC6D26"
      />
    </svg>
  ),
  Resend: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 1800 1800"
    >
      <path
        d="M1000.46 450C1174.77 450 1278.43 553.669 1278.43 691.282C1278.43 828.896 1174.77 932.563 1000.46 932.563H912.382L1350 1350H1040.82L707.794 1033.48C683.944 1011.47 672.936 985.781 672.935 963.765C672.935 932.572 694.959 905.049 737.161 893.122L908.712 847.244C973.85 829.812 1018.81 779.353 1018.81 713.298C1018.8 632.567 952.745 585.78 871.095 585.78H450V450H1000.46Z"
        fill="currentColor"
      />
    </svg>
  ),
  Twilio: (
    <svg
      aria-hidden="true"
      className="size-full"
      fill="none"
      viewBox="0 0 64 64"
    >
      <g fill="#e31e26" transform="translate(0 .047) scale(.93704)">
        <path d="M34.1 0C15.3 0 0 15.3 0 34.1s15.3 34.1 34.1 34.1C53 68.3 68.3 53 68.3 34.1S53 0 34.1 0zm0 59.3C20.3 59.3 9 48 9 34.1 9 20.3 20.3 9 34.1 9 48 9 59.3 20.3 59.3 34.1 59.3 48 48 59.3 34.1 59.3z" />
        <circle cx="42.6" cy="25.6" r="7.1" />
        <circle cx="42.6" cy="42.6" r="7.1" />
        <circle cx="25.6" cy="42.6" r="7.1" />
        <circle cx="25.6" cy="25.6" r="7.1" />
      </g>
    </svg>
  ),
};

const ITEMS: LogoMarqueeItem[] = [
  { name: "Slack", line: "New orders land in #sales", logo: LOGOS.Slack },
  { name: "Stripe", line: "Payments sync as they clear", logo: LOGOS.Stripe },
  { name: "Notion", line: "Notes stay next to the deal", logo: LOGOS.Notion },
  { name: "GitHub", line: "Releases close their tickets", logo: LOGOS.GitHub },
  { name: "Linear", line: "Bugs arrive with the steps", logo: LOGOS.Linear },
  { name: "Shopify", line: "Stock updates on every sale", logo: LOGOS.Shopify },
  {
    name: "Discord",
    line: "Answer your community inline",
    logo: LOGOS.Discord,
  },
  { name: "GitLab", line: "Merge requests link both ways", logo: LOGOS.GitLab },
  {
    name: "Resend",
    line: "Receipts sent from your domain",
    logo: LOGOS.Resend,
  },
  { name: "Twilio", line: "Text back without leaving", logo: LOGOS.Twilio },
];
