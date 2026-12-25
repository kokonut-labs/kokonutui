"use client";

import { X } from "lucide-react";
import { type RefObject, useEffect, useId, useRef, useState } from "react";
import { PageSketch } from "./page-sketch";

/**
 * Fly-by: a small plane tows the message across the bar, slows down over the
 * middle and holds it there. The cloth keeps moving in its wind. Dismissing
 * it opens the throttle, and the plane takes the banner away.
 */

const HEIGHT = 76;
const PAD = 16;
const NOTCH = 9;
const ROPE = 30;
const PLANE = 62;
const CLOTH = 28;
const STEP = 6;
const ENTER_MS = 2600;
const LEAVE_MS = 1100;

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t ** 2.6;

export function BannerFlyByDemo() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  return (
    <PageSketch
      bar={
        <div
          className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
          style={{ gridTemplateRows: visible ? "1fr" : "0fr" }}
        >
          <div className="min-h-0 overflow-hidden">
            {visible && (
              <FlyBy
                leaving={leaving}
                onDismiss={() => setLeaving(true)}
                onGone={() => {
                  setVisible(false);
                  setLeaving(false);
                }}
                text="Winter sale, 30% off until Sunday"
              />
            )}
          </div>
        </div>
      }
      nav={
        <>
          {!visible && (
            <button
              className="relative font-medium outline-hidden after:absolute after:-inset-2.5 hover:underline focus-visible:underline"
              onClick={() => setVisible(true)}
              type="button"
            >
              Fly it again
            </button>
          )}
          <span className="font-medium">Sign in</span>
        </>
      }
    />
  );
}

function FlyBy({
  text,
  leaving,
  onDismiss,
  onGone,
}: {
  text: string;
  leaving: boolean;
  onDismiss: () => void;
  onGone: () => void;
}) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const rig = useRef<SVGGElement>(null);
  const plane = useRef<SVGGElement>(null);
  const prop = useRef<SVGEllipseElement>(null);
  const cloth = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const ropes = useRef<SVGPathElement>(null);
  const label = useRef<SVGTextElement>(null);
  const clouds = useRef<SVGGElement>(null);
  const leave = useRef(0);
  const gone = useRef(onGone);
  gone.current = onGone;

  useEffect(() => {
    if (leaving) {
      leave.current = performance.now();
    }
  }, [leaving]);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const started = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const width = svg.current?.clientWidth ?? 0;
      const words = label.current?.getComputedTextLength() ?? 0;
      if (!(width && words)) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const len = words + PAD * 2 + NOTCH;
      const total = len + ROPE + PLANE;
      const scale = Math.min(1, (width - 72) / total);
      const rest = (width - total * scale) / 2 - (width < 480 ? 14 : 0);
      const start = -total * scale - 20;
      const enter = still ? 1 : Math.min((now - started) / ENTER_MS, 1);
      let x = start + (rest - start) * easeOut(enter);
      let speed = 1 - easeOut(enter);
      if (leave.current) {
        const out = still ? 1 : Math.min((now - leave.current) / LEAVE_MS, 1);
        x += (width + 30 - rest) * easeIn(out);
        speed = out;
        if (out >= 1) {
          gone.current();
          return;
        }
      }
      const t = still ? 0 : now / 1000;
      const bob = Math.sin(t * 1.7) * 2.2;
      rig.current?.setAttribute(
        "transform",
        `translate(${x} ${HEIGHT / 2}) scale(${scale})`
      );

      // The wave starts at the spar and grows toward the free end.
      const wave = (px: number) => {
        const free = 1 - px / len;
        const size = 0.6 + free * (4.2 + speed * 3);
        return (
          Math.sin(px * 0.045 + t * (5 + speed * 6)) * size +
          bob * (1 - free) * 0.8
        );
      };
      const top: string[] = [];
      const bottom: string[] = [];
      const mid: string[] = [];
      for (let px = 0; px <= len; px += STEP) {
        const at = Math.min(px, len);
        const y = wave(at);
        top.push(`${at} ${y - CLOTH / 2}`);
        mid.push(`${at} ${y}`);
        bottom.unshift(`${at} ${y + CLOTH / 2}`);
      }
      const end = wave(len);
      top.push(`${len} ${end - CLOTH / 2}`);
      bottom.unshift(`${len} ${end + CLOTH / 2}`);
      mid.push(`${len} ${end}`);
      cloth.current?.setAttribute(
        "d",
        `M${top.join("L")}L${bottom.join("L")}L${NOTCH} ${wave(NOTCH)}Z`
      );
      line.current?.setAttribute("d", `M${mid.join("L")}`);
      const hook = len + ROPE;
      ropes.current?.setAttribute(
        "d",
        `M${len} ${end - CLOTH / 2 + 1}L${hook} ${bob}M${len} ${end + CLOTH / 2 - 1}L${hook} ${bob}M${len} ${end - CLOTH / 2}L${len} ${end + CLOTH / 2}`
      );
      const pitch = Math.cos(t * 1.7) * 1.2 - (leave.current ? speed * 7 : 0);
      plane.current?.setAttribute(
        "transform",
        `translate(${hook - 3} ${bob}) rotate(${pitch})`
      );
      prop.current?.setAttribute(
        "ry",
        still ? "12" : `${7 + 6 * Math.abs(Math.sin(t * 40))}`
      );
      const drift = (t * 9) % 420;
      clouds.current?.setAttribute("transform", `translate(${-drift} 0)`);
      if (!still || leave.current) {
        frame = requestAnimationFrame(draw);
      }
    };
    frame = requestAnimationFrame(draw);
    const observer = new ResizeObserver(() => {
      if (still) {
        frame = requestAnimationFrame(draw);
      }
    });
    if (svg.current) {
      observer.observe(svg.current);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [leaving]);

  return (
    <section
      aria-label="Announcement"
      className="relative bg-[#A8D8F2] dark:bg-[#172A46]"
      style={{ height: HEIGHT }}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full select-none"
        ref={svg}
      >
        <g className="fill-white/70 dark:fill-white/[0.07]" ref={clouds}>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${i * 420} 0)`}>
              <path d="M60 24a9 9 0 0 1 9-9 13 13 0 0 1 25-3 10 10 0 0 1 14 9 6 6 0 0 1 0 12H67a8 8 0 0 1-7-9Z" />
              <path
                d="M270 62a7 7 0 0 1 8-7 11 11 0 0 1 21-2 8 8 0 0 1 11 8 5 5 0 0 1 0 9h-34a6 6 0 0 1-6-8Z"
                opacity={0.7}
              />
            </g>
          ))}
        </g>
        <g ref={rig}>
          <path
            className="stroke-[#17324A]/60 dark:stroke-white/50"
            fill="none"
            ref={ropes}
            strokeWidth={1.2}
          />
          <path className="fill-white dark:fill-[#F6F3EC]" ref={cloth} />
          <path d="M0 0L400 0" fill="none" id={id} ref={line} />
          <text
            className="fill-[#17324A] font-semibold text-[14.5px]"
            dy="0.35em"
            ref={label}
          >
            <textPath href={`#${id}`} startOffset={PAD + NOTCH}>
              {text}
            </textPath>
          </text>
          <g ref={plane}>
            <Plane prop={prop} />
          </g>
        </g>
      </svg>
      <a
        aria-label={text}
        className="absolute inset-0 outline-hidden focus-visible:ring-2 focus-visible:ring-[#17324A] focus-visible:ring-inset dark:focus-visible:ring-white"
        href="#sale"
        onClick={(e) => e.preventDefault()}
      />
      <button
        aria-label="Dismiss"
        className="absolute top-1/2 right-3 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-[#17324A]/80 outline-hidden transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-[#17324A]/10 hover:text-[#17324A] focus-visible:ring-2 focus-visible:ring-[#17324A] dark:text-white/70 dark:focus-visible:ring-white dark:hover:bg-white/10 dark:hover:text-white"
        disabled={leaving}
        onClick={onDismiss}
        type="button"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </section>
  );
}

function Plane({ prop }: { prop: RefObject<SVGEllipseElement | null> }) {
  return (
    <>
      {/* Tail */}
      <path d="M1 -2 L-3 -15 L6 -15 L15 -4Z" fill="#C93A1E" />
      {/* Body */}
      <path
        d="M0 -3 C10 -7 20 -10 34 -10 C46 -10 54 -6 55 0 C54 6 46 9 34 9 C20 9 8 4 0 1Z"
        fill="#F4532E"
      />
      <path
        d="M4 0.5 C18 3 40 3 55 1 C53 6.500 46 9 34 9 C20 9 8 4 0 1Z"
        fill="#C93A1E"
      />
      {/* Cockpit and pilot */}
      <circle
        className="fill-[#17324A] dark:fill-[#F6F3EC]"
        cx={27}
        cy={-13}
        r={4}
      />
      <path d="M22.500 -12.500 L14 -15 L15 -11 L22.500 -10Z" fill="#fff" />
      <path d="M32 -10 L36 -16.500 L37 -10Z" fill="#fff" opacity={0.9} />
      {/* Wing, wheel, propeller */}
      <rect fill="#17324A" height={4.5} rx={2.25} width={21} x={22} y={-1.5} />
      <path
        className="stroke-[#17324A] dark:stroke-[#F6F3EC]"
        d="M38 8 L40 13"
        strokeWidth={1.6}
      />
      <circle
        className="fill-[#17324A] dark:fill-[#F6F3EC]"
        cx={40.5}
        cy={14.5}
        r={3}
      />
      <ellipse
        className="fill-[#17324A]/45 dark:fill-white/50"
        cx={58}
        cy={0}
        ref={prop}
        rx={1.6}
        ry={12}
      />
      <circle cx={56.5} cy={0} fill="#17324A" r={2.4} />
    </>
  );
}
