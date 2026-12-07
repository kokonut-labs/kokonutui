"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import {
  type ComponentType,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { announceCopy } from "@/components/copy-toast";
import { cn } from "@/lib/utils";

const COPIED_MS = 1600;

/**
 * Copy to clipboard and report it for a moment; the timer is cleaned up. The
 * site toast confirms it too, naming `detail` (the value itself by default).
 */
export function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    },
    []
  );

  const copy = useCallback((value: string, detail: string = value) => {
    navigator.clipboard?.writeText(value).then(
      () => {
        setCopied(true);
        announceCopy(detail);
        if (timer.current !== null) {
          window.clearTimeout(timer.current);
        }
        timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
      },
      () => {
        // Clipboard can be denied (insecure context, permissions). The
        // command stays visible and selectable, so there is nothing to undo.
      }
    );
  }, []);

  return { copied, copy };
}

const ICON_SWAP =
  "absolute inset-0 size-full transition-[opacity,filter] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity";

/**
 * Copy and check icons stacked in one box. They cross-fade with a 2px blur so
 * the swap reads as one icon morphing rather than two icons trading places.
 */
export function CopyIconSwap({
  copied,
  className,
  icon: Icon = CopyIcon,
}: {
  copied: boolean;
  className?: string;
  /** The resting icon; the check replaces it once copied. */
  icon?: ComponentType<{ className?: string }>;
}) {
  return (
    <span
      aria-hidden
      className={cn("relative inline-block size-3.5 shrink-0", className)}
    >
      <Icon
        className={cn(
          ICON_SWAP,
          copied
            ? "opacity-0 blur-[2px] motion-reduce:blur-none"
            : "opacity-100 blur-none"
        )}
      />
      <CheckIcon
        className={cn(
          ICON_SWAP,
          "text-[#2CD242] dark:text-[#3BB44B]",
          copied
            ? "opacity-100 blur-none"
            : "opacity-0 blur-[2px] motion-reduce:blur-none"
        )}
      />
    </span>
  );
}
