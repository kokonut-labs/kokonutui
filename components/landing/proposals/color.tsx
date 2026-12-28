"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PushActions } from "../home/actions";
import { ProSection } from "../home/pro-section";
import { KeptFreeBy } from "../products/kept-free-by";
import { Live, More, Name, PAGE, type Shown } from "./kit";

// Flat colors from the January email's Notes Wall picture. The same in dark
// mode: only the parts on them change.
const ORANGE = "#FF9233";
const PINK = "#FBB1E3";
const LILAC = "#C3B1FF";
const SKY = "#8AD4FF";
const LIME = "#C4F26B";
const TOMATO = "#FF6B4A";
const MINT = "#86E3B8";

interface Tile {
  color: string;
  span: string;
  parts: Shown[];
}

const TILES: Tile[] = [
  {
    color: PINK,
    span: "lg:col-span-4",
    parts: [
      { name: "ai-image-generator", room: 443, props: { suggestions: [] } },
    ],
  },
  {
    color: SKY,
    span: "lg:col-span-4",
    parts: [{ name: "weather-card", room: 443 }],
  },
  {
    color: LILAC,
    span: "lg:col-span-4",
    parts: [{ name: "ai-voice-agent", room: 443 }],
  },
  {
    color: MINT,
    span: "lg:col-span-8",
    parts: [{ name: "kanban-board", room: 536 }],
  },
  {
    color: TOMATO,
    span: "lg:col-span-4",
    parts: [{ name: "ai-music", room: 410, props: { prompt: "" } }],
  },
  {
    color: LIME,
    span: "lg:col-span-4",
    parts: [{ name: "event-calendar", room: 569 }],
  },
  {
    color: ORANGE,
    span: "lg:col-span-4",
    parts: [
      { name: "download-progress", room: 222 },
      { name: "event-card", room: 215 },
    ],
  },
  {
    color: PINK,
    span: "lg:col-span-4",
    parts: [{ name: "bar-chart", room: 498 }],
  },
  {
    color: LILAC,
    span: "lg:col-span-5",
    parts: [{ name: "notification-center", room: 561 }],
  },
  {
    color: SKY,
    span: "lg:col-span-7",
    parts: [{ name: "data-table", room: 540 }],
  },
  {
    color: TOMATO,
    span: "lg:col-span-4",
    parts: [{ name: "boarding-pass", room: 432 }],
  },
  {
    color: MINT,
    span: "lg:col-span-4",
    parts: [{ name: "color-picker", room: 432 }],
  },
  {
    color: LIME,
    span: "lg:col-span-4",
    parts: [{ name: "scratch-card", room: 432 }],
  },
];

/**
 * 7. Color. Flat tiles edge to edge, one part each, in the colors of the
 * January email. The headline is a tile too, beside the first part.
 */
export function Color() {
  return (
    <div className="pb-24">
      <div className="grid gap-3 px-3 pt-1 lg:grid-cols-12">
        <Block
          className="justify-between gap-16 p-7 sm:p-10 lg:col-span-7 lg:p-12"
          color={LIME}
        >
          <h1 className="font-semibold text-[clamp(44px,7.6vw,116px)] leading-[0.92] tracking-[-0.06em]">
            UI and AI components for building apps.
          </h1>
          <div className="flex flex-col items-start gap-6">
            <p className="max-w-[420px] text-pretty text-[19px] leading-[1.45] tracking-[-0.01em]">
              Open-source React components, from buttons to AI chat. Add one
              with the CLI, MCP or ask your agent.
            </p>
            <PushActions align="start" />
          </div>
        </Block>
        <PartTile
          color={ORANGE}
          parts={[{ name: "product-card", room: 532 }]}
          span="lg:col-span-5"
        />
        {TILES.map((tile) => (
          <PartTile key={tile.parts[0].name} {...tile} />
        ))}
      </div>
      <div className={PAGE}>
        <More className="pt-28 md:pt-40" />
        <KeptFreeBy className="mt-14" placement="kept-free-by" />
        <ProSection />
      </div>
    </div>
  );
}

function Block({
  color,
  className,
  children,
}: {
  color: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-[32px] text-neutral-950",
        className
      )}
      style={{ backgroundColor: color }}
    >
      {children}
    </div>
  );
}

function PartTile({ color, span, parts }: Tile) {
  return (
    <Block className={cn("px-4 pt-12 pb-6 sm:px-8", span)} color={color}>
      <div className="flex flex-1 flex-col items-center justify-center gap-8">
        {parts.map((part) => (
          <Live key={part.name} {...part} />
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-x-6">
        {parts.map((part) => (
          <Name className="text-[15px]" key={part.name} name={part.name} />
        ))}
      </div>
    </Block>
  );
}
