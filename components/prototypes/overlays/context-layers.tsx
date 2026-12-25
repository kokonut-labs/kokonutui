"use client";

import { ContextMenu } from "@base-ui/react/context-menu";
import { MotionConfig, motion } from "motion/react";
import { type MouseEvent, useState } from "react";
import { cn } from "@/lib/utils";

interface Layer {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  rotate: number;
}

type Preview = { order: string[]; fade?: string } | null;

const LAYERS: Layer[] = [
  { id: "sun", name: "Sun", color: "#f97316", x: 8, y: 14, rotate: -6 },
  { id: "sea", name: "Sea", color: "#0369a1", x: 27, y: 24, rotate: 4 },
  { id: "leaf", name: "Leaf", color: "#15803d", x: 46, y: 9, rotate: -3 },
  { id: "rose", name: "Rose", color: "#fda4af", x: 60, y: 27, rotate: 7 },
];
const START = LAYERS.map((layer) => layer.id);
const SPRING = { type: "spring", duration: 0.45, bounce: 0.15 } as const;
const ITEM =
  "flex h-9 cursor-default select-none items-center gap-2.5 rounded-[10px] px-2.5 text-sm outline-none data-highlighted:bg-zinc-100 data-disabled:text-zinc-400 dark:data-disabled:text-zinc-600 dark:data-highlighted:bg-zinc-800";

function Shape({ id }: { id: string }) {
  if (id === "sun") {
    return <circle cx="50" cy="64" fill="#fed7aa" r="26" />;
  }
  if (id === "sea") {
    return (
      <path
        d="M0 62q12.5-12 25 0t25 0 25 0 25 0v66H0zM0 88q12.5-12 25 0t25 0 25 0 25 0"
        fill="#7dd3fc"
        stroke="#0369a1"
        strokeWidth="4"
      />
    );
  }
  if (id === "leaf") {
    return (
      <path
        d="M50 24c26 22 26 58 0 82-26-24-26-60 0-82zm0 0v82"
        fill="#bbf7d0"
        stroke="#15803d"
        strokeWidth="4"
      />
    );
  }
  return (
    <g fill="#e11d48">
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse
          cx="50"
          cy="46"
          key={angle}
          rx="11"
          ry="17"
          transform={`rotate(${angle} 50 64)`}
        />
      ))}
      <circle cx="50" cy="64" fill="#fff1f2" r="8" />
    </g>
  );
}

/** Four sheets from the side, with the chosen one where it would end up. */
function Stack({
  at,
  size,
  color,
}: {
  at: number;
  size: number;
  color: string;
}) {
  return (
    <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 20 20">
      {Array.from({ length: size }, (_, index) => {
        const y = 16 - index * (12 / Math.max(1, size - 1));
        const mine = index === at;
        return (
          <path
            className={
              mine ? undefined : "stroke-zinc-300 dark:stroke-zinc-600"
            }
            d={mine ? `M2 ${y}h16` : `M4 ${y}h12`}
            // biome-ignore lint/suspicious/noArrayIndexKey: levels are positions
            key={index}
            stroke={mine ? color : undefined}
            strokeLinecap="round"
            strokeWidth={mine ? 2.5 : 1.5}
          />
        );
      })}
    </svg>
  );
}

function move(order: string[], id: string, to: number) {
  const rest = order.filter((item) => item !== id);
  return rest.toSpliced(to, 0, id);
}

export function ContextLayersDemo() {
  const [order, setOrder] = useState(START);
  const [target, setTarget] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Preview>(null);
  const shown = preview?.order ?? order;
  const layer = LAYERS.find((item) => item.id === target);
  const at = target ? order.indexOf(target) : -1;
  const top = order.length - 1;

  const aim = (event: MouseEvent<HTMLElement>) => {
    const sheet = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-layer]"
    );
    setTarget(sheet?.dataset.layer ?? null);
  };

  const moves = [
    { id: "front", label: "Bring to front", key: "]", to: top },
    { id: "up", label: "Bring forward", key: "⌘]", to: Math.min(top, at + 1) },
    { id: "down", label: "Send backward", key: "⌘[", to: Math.max(0, at - 1) },
    { id: "back", label: "Send to back", key: "[", to: 0 },
  ];

  const settle = (next: string[]) => {
    setOrder(next);
    setPreview(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <ContextMenu.Root
        onOpenChange={(next) => {
          setOpen(next);
          setPreview(null);
        }}
      >
        <ContextMenu.Trigger
          className="relative isolate block h-72 w-full max-w-md select-none overflow-hidden rounded-3xl bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.06)] [-webkit-touch-callout:none] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]"
          onContextMenuCapture={aim}
          onTouchStartCapture={(event) =>
            aim(event as unknown as MouseEvent<HTMLElement>)
          }
        >
          {LAYERS.filter((item) => order.includes(item.id)).map((item) => {
            const level = shown.indexOf(item.id);
            const moving =
              item.id === target && level !== order.indexOf(item.id);
            return (
              <motion.button
                animate={{
                  opacity: preview?.fade === item.id ? 0.25 : 1,
                  // A small lift as it passes the others.
                  y: moving ? -8 : 0,
                  rotate: item.rotate,
                }}
                aria-label={`${item.name}, layer ${level + 1} of ${order.length}`}
                className="absolute h-40 w-[31%] rounded-2xl shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_10px_24px_-10px_rgb(0_0_0/0.45)] focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 dark:focus-visible:ring-white"
                data-layer={item.id}
                exit={{ opacity: 0 }}
                initial={false}
                key={item.id}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  background: item.color,
                  zIndex: level,
                }}
                transition={SPRING}
                type="button"
              >
                <svg
                  aria-hidden="true"
                  className="h-full w-full overflow-hidden rounded-2xl"
                  preserveAspectRatio="xMidYMid slice"
                  viewBox="0 0 100 128"
                >
                  <Shape id={item.id} />
                </svg>
              </motion.button>
            );
          })}
          {/* Its outline stays on top, so it's never lost behind another sheet. */}
          {layer && order.includes(layer.id) && (
            <motion.span
              animate={{
                opacity: open ? 1 : 0,
                y: preview && shown.indexOf(layer.id) !== at ? -8 : 0,
                rotate: layer.rotate,
              }}
              aria-hidden="true"
              className="pointer-events-none absolute z-20 h-40 w-[31%] rounded-2xl outline-dashed outline-2 outline-white [filter:drop-shadow(0_0_1px_rgb(0_0_0/0.8))]"
              initial={false}
              key={layer.id}
              style={{ left: `${layer.x}%`, top: `${layer.y}%` }}
              transition={SPRING}
            />
          )}
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner className="z-50">
            <ContextMenu.Popup
              className="w-56 origin-(--transform-origin) rounded-2xl bg-white p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-12px_rgb(0_0_0/0.25)] outline-none transition-opacity duration-100 data-ending-style:opacity-0 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_16px_40px_-12px_rgb(0_0_0/0.7)]"
              onMouseLeave={() => setPreview(null)}
            >
              {layer && target ? (
                <>
                  {moves.map((item) => {
                    const next = move(order, target, item.to);
                    const look = () => setPreview({ order: next });
                    return (
                      <ContextMenu.Item
                        className={ITEM}
                        disabled={item.to === at}
                        key={item.id}
                        onClick={() => settle(next)}
                        onFocus={look}
                        onMouseEnter={look}
                      >
                        <Stack
                          at={item.to}
                          color={layer.color}
                          size={order.length}
                        />
                        <span className="flex-1">{item.label}</span>
                        <span className="text-xs text-zinc-400 dark:text-zinc-500">
                          {item.key}
                        </span>
                      </ContextMenu.Item>
                    );
                  })}
                  <ContextMenu.Separator className="mx-2.5 my-1.5 h-px bg-zinc-100 dark:bg-zinc-800" />
                  <ContextMenu.Item
                    className={cn(
                      ITEM,
                      "text-red-600 data-highlighted:bg-red-50 dark:text-red-400 dark:data-highlighted:bg-red-500/10"
                    )}
                    onClick={() =>
                      settle(order.filter((item) => item !== target))
                    }
                    onFocus={() => setPreview({ order, fade: target })}
                    onMouseEnter={() => setPreview({ order, fade: target })}
                  >
                    <span className="flex-1">Delete {layer.name}</span>
                    <span className="text-xs opacity-70">⌫</span>
                  </ContextMenu.Item>
                </>
              ) : (
                <ContextMenu.Item
                  className={ITEM}
                  onClick={() => settle(START)}
                >
                  Reset the canvas
                </ContextMenu.Item>
              )}
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
    </MotionConfig>
  );
}
