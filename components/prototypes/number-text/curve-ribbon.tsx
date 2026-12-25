"use client";

import { useEffect, useId, useRef, useState } from "react";
import { prefersReduced, useFrame } from "./shared";

const W = 1000;
const H = 420;
// In from the left, once around, out to the right.
const PATH =
  "M-80 236C120 330 330 350 500 262C640 190 640 62 520 58C400 54 372 180 500 262C670 366 900 300 1080 150";
const BAND = 64;

/** A band of moving text that loops over itself. Pull it to move it along. */
export default function CurveRibbonDemo({
  text = "New season out now",
}: {
  text?: string;
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const probe = useRef<SVGTextElement>(null);
  const rows = useRef<(SVGTextPathElement | null)[]>([]);
  const unit = `${text}  ✳  `;
  const [size, setSize] = useState({ length: 1900, one: 380 });
  const [over, setOver] = useState({ band: "", shade: "", text: "", from: 0 });
  const tape = useRef({ at: 0, v: 70, held: false, x: 0, t: 0 });

  useEffect(() => {
    const measure = () => {
      const length = path.current?.getTotalLength() ?? 0;
      const one = probe.current?.getComputedTextLength() ?? 0;
      if (length && one) {
        setSize({ length, one });
      }
      const el = path.current;
      if (el) {
        // The way out passes over the way in. Find that second pass, so the
        // stretch can be drawn again on top.
        let best = 0;
        let near = Number.POSITIVE_INFINITY;
        for (let s = length * 0.5; s < length; s += 4) {
          const p = el.getPointAtLength(s);
          const gap = Math.hypot(p.x - 500, p.y - 262);
          if (gap < near) {
            near = gap;
            best = s;
          }
        }
        const cut = (reach: number) => {
          let d = "";
          for (let s = best - reach; s <= best + reach; s += 4) {
            const p = el.getPointAtLength(s);
            d += `${d ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
          }
          return d;
        };
        setOver({
          band: cut(76),
          shade: cut(30),
          text: cut(160),
          from: best - 160,
        });
      }
    };
    document.fonts?.ready.then(measure);
  }, []);

  useFrame(box, (dt) => {
    const s = tape.current;
    if (!s.held) {
      const rest = prefersReduced() ? 0 : 70;
      s.v += (rest - s.v) * (1 - Math.exp(-dt * 2.2));
      s.at += s.v * dt;
    }
    const offset = (((s.at % size.one) + size.one) % size.one) - size.one;
    rows.current[0]?.setAttribute("startOffset", offset.toFixed(2));
    // The top layer reads the same tape from where its own path begins.
    rows.current[1]?.setAttribute(
      "startOffset",
      (offset - over.from).toFixed(2)
    );
  });

  const count = Math.ceil(size.length / size.one) + 2;
  const words = (index: number) => (
    <text
      dy="0.35em"
      fill="#fff"
      fontSize="31"
      fontWeight={600}
      letterSpacing="-0.6"
    >
      <textPath
        href={index === 0 ? `#${id}` : `#${id}-text`}
        ref={(el) => {
          rows.current[index] = el;
        }}
        startOffset={-size.one}
        xmlSpace="preserve"
      >
        {unit.repeat(count)}
      </textPath>
    </text>
  );

  return (
    <div
      className="w-full cursor-grab touch-pan-y overflow-hidden active:cursor-grabbing"
      onPointerCancel={() => {
        tape.current.held = false;
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        Object.assign(tape.current, {
          held: true,
          v: 0,
          x: e.clientX,
          t: e.timeStamp,
        });
      }}
      onPointerMove={(e) => {
        const s = tape.current;
        if (!s.held) {
          return;
        }
        const scale = W / e.currentTarget.clientWidth;
        const d = (e.clientX - s.x) * scale;
        const dt = Math.max(1, e.timeStamp - s.t) / 1000;
        s.at += d;
        s.v = Math.max(-2400, Math.min(2400, s.v * 0.6 + (d / dt) * 0.4));
        s.x = e.clientX;
        s.t = e.timeStamp;
      }}
      onPointerUp={() => {
        tape.current.held = false;
      }}
      ref={box}
    >
      <span className="sr-only">{text}</span>
      <svg
        aria-hidden="true"
        className="-mx-[30%] w-[160%] max-w-none select-none sm:mx-0 sm:w-full"
        viewBox={`0 0 ${W} ${H}`}
      >
        <defs>
          <path d={PATH} id={id} ref={path} />
          <path d={over.text} id={`${id}-text`} />
          <mask
            height={H}
            id={`${id}-over`}
            maskUnits="userSpaceOnUse"
            width={W}
          >
            <path d={over.band} fill="none" stroke="#fff" strokeWidth={BAND} />
          </mask>
          <mask
            height={H}
            id={`${id}-band`}
            maskUnits="userSpaceOnUse"
            width={W}
          >
            <use fill="none" href={`#${id}`} stroke="#fff" strokeWidth={BAND} />
          </mask>
        </defs>
        <text
          className="invisible"
          fontSize="31"
          fontWeight={600}
          letterSpacing="-0.6"
          ref={probe}
          xmlSpace="preserve"
        >
          {unit}
        </text>
        <use fill="none" href={`#${id}`} stroke="#1f4fff" strokeWidth={BAND} />
        {words(0)}
        <g mask={`url(#${id}-band)`}>
          <path
            d={over.shade}
            fill="none"
            stroke="#0a1f7a"
            strokeOpacity="0.45"
            strokeWidth={BAND + 26}
            style={{ filter: "blur(7px)" }}
          />
        </g>
        <g mask={`url(#${id}-over)`}>
          <path d={over.band} fill="none" stroke="#1f4fff" strokeWidth={BAND} />
          {words(1)}
        </g>
      </svg>
    </div>
  );
}
