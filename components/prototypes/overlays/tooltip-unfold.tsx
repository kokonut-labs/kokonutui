"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { File, FileImage, FileSpreadsheet, FileText } from "lucide-react";
import { type CSSProperties, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const PAD_X = 8;
const PAD_Y = 5;

export interface TruncatedTextProps {
  children: string;
  className?: string;
  /** How long the pointer rests on it first, in ms. */
  delay?: number;
}

/** Text that is cut with an ellipsis, and unfolds right where it is on hover. */
export function TruncatedText({
  children,
  className,
  delay = 250,
}: TruncatedTextProps) {
  const text = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [look, setLook] = useState<CSSProperties>({});

  const change = (next: boolean) => {
    const node = text.current;
    // Text that already fits has nothing to unfold.
    if (!(next && node && node.scrollWidth > node.clientWidth)) {
      setOpen(false);
      return;
    }
    const style = getComputedStyle(node);
    setLook({
      font: style.font,
      letterSpacing: style.letterSpacing,
      color: style.color,
      padding: `${PAD_Y}px ${PAD_X}px`,
      "--seen": `${node.clientWidth + PAD_X}px`,
    } as CSSProperties);
    setOpen(true);
  };

  return (
    <Tooltip.Root disableHoverablePopup onOpenChange={change} open={open}>
      <Tooltip.Trigger
        closeOnClick={false}
        delay={delay}
        render={
          <span className={cn("block truncate", className)} ref={text}>
            {children}
          </span>
        }
      />
      <Tooltip.Portal>
        <Tooltip.Positioner
          align="start"
          alignOffset={-PAD_X}
          className="pointer-events-none z-50"
          collisionAvoidance={{ side: "none", align: "shift" }}
          side="bottom"
          sideOffset={({ anchor }) => -anchor.height - PAD_Y}
        >
          <Tooltip.Popup
            className="w-max max-w-[min(440px,var(--available-width))] rounded-[10px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_8px_20px_-8px_rgb(0_0_0/0.25)] transition-[clip-path,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] [clip-path:inset(-24px_-24px_-24px_-24px_round_10px)] data-ending-style:opacity-0 data-ending-style:duration-100 motion-reduce:transition-opacity dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12),0_8px_20px_-8px_rgb(0_0_0/0.7)] data-starting-style:[clip-path:inset(-2px_calc(100%_-_var(--seen))_-2px_-2px_round_10px)]"
            style={look}
          >
            {children}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

const FILES = [
  {
    name: "Spring lookbook, final selection with Aiko’s notes.pdf",
    size: "8.2 MB",
    date: "Today",
    Icon: FileText,
  },
  {
    name: "Budget 2027.csv",
    size: "12 KB",
    date: "Mon",
    Icon: FileSpreadsheet,
  },
  {
    name: "Storefront at night, before the new sign went up.jpg",
    size: "3.1 MB",
    date: "Mon",
    Icon: FileImage,
  },
  {
    name: "Lease renewal agreement, Mapo studio, signed copy for the landlord.pdf",
    size: "640 KB",
    date: "Dec 12",
    Icon: File,
  },
];

export function TooltipUnfoldDemo() {
  return (
    <Tooltip.Provider timeout={400}>
      <ul className="w-full max-w-sm rounded-3xl bg-white p-2 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.06)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]">
        {FILES.map(({ name, size, date, Icon }) => (
          <li
            className="grid h-11 grid-cols-[16px_1fr_56px_48px] items-center gap-3 px-3 text-sm"
            key={name}
          >
            <Icon aria-hidden="true" className="size-4 text-zinc-400" />
            <TruncatedText>{name}</TruncatedText>
            <span className="text-right text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
              {size}
            </span>
            <span className="text-right text-xs text-zinc-500 dark:text-zinc-400">
              {date}
            </span>
          </li>
        ))}
      </ul>
    </Tooltip.Provider>
  );
}
