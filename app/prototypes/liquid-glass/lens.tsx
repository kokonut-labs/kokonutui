"use client";

import { motion, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { Glass, Rim, useBend, useRimLight } from "./glass";

const SIZE = 148;
const ZOOM = 2.1;
const PHOTO = "https://images.unsplash.com/photo-1524592094714-0f0654e20314";
const REST = { x: 0.6, y: 0.29 };
const SPRING = { stiffness: 520, damping: 40, mass: 0.6 };

/** A product photo with a glass loupe. Point at a detail and it comes closer. */
export function GlassLens() {
  const frame = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const [box, setBox] = useState({ w: 380, h: 480 });
  const x = useSpring(box.w * REST.x, SPRING);
  const y = useSpring(box.h * REST.y, SPRING);
  const { filter, url } = useBend(glass, {
    radius: SIZE / 2,
    bezel: 30,
    depth: 24,
    dispersion: 0.08,
  });
  const light = useRimLight();

  useEffect(() => {
    const element = frame.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(() => {
      const next = { w: element.offsetWidth, h: element.offsetHeight };
      setBox(next);
      x.jump(next.w * REST.x);
      y.jump(next.h * REST.y);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [x, y]);

  const go = (nextX: number, nextY: number) => {
    x.set(Math.min(Math.max(nextX, 0), box.w));
    y.set(Math.min(Math.max(nextY, 0), box.h));
  };
  const follow = (event: PointerEvent) => {
    const rect = frame.current?.getBoundingClientRect();
    if (rect && (event.pointerType === "mouse" || held.current)) {
      go(event.clientX - rect.left, event.clientY - rect.top);
    }
  };
  const handleKeys = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 48 : 16;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = Object.hasOwn(moves, event.key) ? moves[event.key] : null;
    if (move) {
      event.preventDefault();
      go(x.get() + move[0], y.get() + move[1]);
    }
  };

  const left = useTransform(() => x.get() - SIZE / 2);
  const top = useTransform(() => y.get() - SIZE / 2);
  const photoX = useTransform(() => SIZE / 2 - x.get() * ZOOM);
  const photoY = useTransform(() => SIZE / 2 - y.get() * ZOOM);

  return (
    <div
      className="relative h-[480px] w-full max-w-[380px] cursor-none overflow-hidden rounded-[32px] bg-neutral-300 dark:bg-neutral-800"
      onPointerCancel={() => {
        held.current = false;
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          go(box.w * REST.x, box.h * REST.y);
        }
      }}
      onPointerMove={(event) => {
        follow(event);
        light.onPointerMove(event);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      ref={frame}
    >
      <Image
        alt="A hand holding a watch with a white dial and a tan strap"
        className="object-cover"
        fill
        priority
        sizes="380px"
        src={`${PHOTO}?w=900&h=1130&fit=crop&q=80`}
      />

      <Glass
        className="inset-x-2.5 bottom-2.5 flex h-[76px] items-center px-4"
        radius={22}
        style={{ position: "absolute" }}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-[17px] leading-tight tracking-tight">
            Field Watch 38
          </span>
          <span className="mt-1 block text-[13px] leading-tight">
            Sapphire glass, tan leather
          </span>
        </span>
        <span className="font-semibold text-[17px] tabular-nums tracking-tight">
          $185
        </span>
      </Glass>

      <motion.button
        aria-label="Magnifier. Use the arrow keys to move it."
        className="absolute top-0 left-0 cursor-none touch-none rounded-full shadow-[0_0_0_0.5px_rgb(0_0_0/0.18),0_10px_28px_rgb(0_0_0/0.28)] [--rim:0.95] focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
        onKeyDown={handleKeys}
        onPointerDown={(event) => {
          held.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        style={{ x: left, y: top, width: SIZE, height: SIZE }}
        type="button"
      >
        {filter}
        <span className="absolute inset-0 block overflow-hidden rounded-full">
          <span
            className="absolute inset-0 block overflow-hidden bg-neutral-300"
            ref={glass}
            style={{ filter: url ?? undefined }}
          >
            {/* biome-ignore lint/performance/noImgElement: the lens moves its own larger copy */}
            <motion.img
              alt=""
              className="absolute top-0 left-0 max-w-none object-cover"
              draggable={false}
              height={box.h * ZOOM}
              src={`${PHOTO}?w=2000&h=2526&fit=crop&q=80`}
              style={{
                x: photoX,
                y: photoY,
                width: box.w * ZOOM,
                height: box.h * ZOOM,
              }}
              width={box.w * ZOOM}
            />
          </span>
        </span>
        <span className="absolute inset-0 rounded-full shadow-[inset_0_0_14px_rgb(255_255_255/0.35),inset_0_-6px_16px_rgb(0_0_0/0.12)]" />
        <Rim background={light.background} />
      </motion.button>
    </div>
  );
}
