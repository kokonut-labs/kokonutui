"use client";

import { useEffect, useId, useRef, useState } from "react";
import { prefersReduced, useFrame } from "./shared";

/**
 * Text set around a circle, spaced so it closes exactly. It turns slowly,
 * faster while the page scrolls, and you can grab it and give it a spin.
 */
export function CircularText({
  text,
  size = 148,
  fontSize = 15,
  speed = 18,
  children,
  className,
}: {
  text: string;
  size?: number;
  fontSize?: number;
  /** Degrees per second. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGSVGElement>(null);
  const probe = useRef<SVGTextElement>(null);
  const spin = useRef({ angle: 0, v: speed, held: false, last: 0, at: 0 });
  const r = size / 2 - fontSize * 1.25;
  const around = 2 * Math.PI * r;
  const [times, setTimes] = useState(
    Math.max(1, Math.round(around / ((text.length + 3) * fontSize * 0.62)))
  );

  // As many repeats as fit; textLength then takes up the slack evenly.
  useEffect(() => {
    const fit = () => {
      const one = probe.current?.getComputedTextLength() ?? 0;
      if (one > 0) {
        setTimes(Math.max(1, Math.round(around / (one * 1.08))));
      }
    };
    document.fonts?.ready.then(fit);
  }, [around]);

  useEffect(() => {
    let y = window.scrollY;
    const onScroll = () => {
      const s = spin.current;
      if (!(s.held || prefersReduced())) {
        s.v += (window.scrollY - y) * 0.9;
        s.v = Math.max(-720, Math.min(720, s.v));
      }
      y = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useFrame(box, (dt) => {
    const s = spin.current;
    if (!s.held) {
      const rest = prefersReduced() ? 0 : speed;
      s.v += (rest - s.v) * (1 - Math.exp(-dt * 1.6));
      s.angle += s.v * dt;
    }
    if (ring.current) {
      ring.current.style.transform = `rotate(${s.angle}deg)`;
    }
  });

  const angleAt = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    return (
      (Math.atan2(
        e.clientY - (b.top + b.height / 2),
        e.clientX - (b.left + b.width / 2)
      ) *
        180) /
      Math.PI
    );
  };

  return (
    <div
      className={className}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) {
          return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        Object.assign(spin.current, {
          held: true,
          v: 0,
          last: angleAt(e),
          at: e.timeStamp,
        });
      }}
      onPointerMove={(e) => {
        const s = spin.current;
        if (!s.held) {
          return;
        }
        const now = angleAt(e);
        let d = now - s.last;
        d -= Math.round(d / 360) * 360;
        const dt = Math.max(1, e.timeStamp - s.at) / 1000;
        s.v = s.v * 0.6 + (d / dt) * 0.4;
        s.v = Math.max(-1080, Math.min(1080, s.v));
        s.angle += d;
        s.last = now;
        s.at = e.timeStamp;
      }}
      onPointerUp={() => {
        spin.current.held = false;
      }}
      ref={box}
      style={{ width: size, height: size, touchAction: "none" }}
    >
      <span className="sr-only">{text}</span>
      <svg
        aria-hidden="true"
        className="absolute inset-0 select-none"
        height={size}
        ref={ring}
        viewBox={`0 0 ${size} ${size}`}
        width={size}
      >
        <path
          d={`M${size / 2} ${size / 2 - r}a${r} ${r} 0 1 1 -0.01 0`}
          fill="none"
          id={id}
        />
        <text
          className="invisible"
          fontSize={fontSize}
          fontWeight={600}
          ref={probe}
        >
          {`${text}  •  `}
        </text>
        <text fill="currentColor" fontSize={fontSize} fontWeight={600}>
          <textPath
            href={`#${id}`}
            lengthAdjust="spacing"
            textLength={around - 1}
            xmlSpace="preserve"
          >
            {`${text}  •  `.repeat(times)}
          </textPath>
        </text>
      </svg>
      {children}
    </div>
  );
}

export default function CurveBadgeDemo() {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="w-full max-w-[560px] px-3 pb-8">
      <div className="relative">
        {/* biome-ignore lint/performance/noImgElement: prototype */}
        <img
          alt="A lake between mountains at first light"
          className="aspect-[16/10] w-full rounded-[28px] object-cover"
          height={700}
          src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1120&h=700&fit=crop&q=80"
          width={1120}
        />
        <CircularText
          className="absolute right-4 -bottom-9 cursor-grab rounded-full bg-white text-zinc-900 shadow-[0_10px_30px_-8px_rgb(0_0_0/0.35)] active:cursor-grabbing sm:right-8"
          speed={playing ? 60 : 18}
          text="Watch the film"
        >
          <button
            aria-label={playing ? "Pause the film" : "Play the film"}
            className="absolute inset-0 m-auto grid size-[62px] place-items-center rounded-full bg-zinc-900 text-white transition-colors duration-150 hover:bg-[#f0431c] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
            onClick={() => setPlaying((p) => !p)}
            type="button"
          >
            <svg aria-hidden="true" height="22" viewBox="0 0 22 22" width="22">
              {playing ? (
                <path
                  d="M6.5 4.5v13M15.5 4.5v13"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="4"
                />
              ) : (
                <path
                  d="M6.5 4.4v13.2L17.6 11z"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              )}
            </svg>
          </button>
        </CircularText>
      </div>
    </div>
  );
}
