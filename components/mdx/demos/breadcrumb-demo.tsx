"use client";

import { useRef, useState } from "react";
import Breadcrumb from "@/components/kokonutui/breadcrumb";

/** A handle on the right edge, to try the breadcrumb at any width. */
export default function BreadcrumbDemo() {
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [width, setWidth] = useState(470);
  return (
    <div className="w-full max-w-[680px]">
      <div
        className="relative max-w-full rounded-2xl bg-white py-3 pr-7 pl-3 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]"
        ref={boxRef}
        style={{ width }}
      >
        <Breadcrumb />
        <div
          aria-hidden
          className="group absolute inset-y-0 -right-2 flex w-8 cursor-ew-resize touch-none items-center justify-center"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              x: e.clientX,
              w: boxRef.current?.offsetWidth ?? width,
            };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) {
              setWidth(Math.min(680, Math.max(280, d.w + e.clientX - d.x)));
            }
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        >
          <span className="h-6 w-1 rounded-full bg-zinc-300 transition-colors duration-150 group-hover:bg-zinc-500 dark:bg-zinc-600 dark:group-hover:bg-zinc-400" />
        </div>
      </div>
    </div>
  );
}
