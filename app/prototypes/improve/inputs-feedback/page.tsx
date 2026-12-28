import type { Metadata } from "next";
import type { ReactNode } from "react";
import OldFileUpload from "@/components/kokonutui/file-upload";
import OldInlineAlert from "@/components/kokonutui/inline-alert";
import OldLiquidSlider from "@/components/kokonutui/liquid-slider";
import OldPlatformPicker from "@/components/kokonutui/platform-picker";
import OldSignaturePad from "@/components/kokonutui/signature-pad";
import OldSlotPicker from "@/components/kokonutui/slot-picker";
import OldStayPicker from "@/components/kokonutui/stay-picker";
import {
  CELL,
  GRID,
  INK,
  LEAF,
  LINE,
  META,
  SOFT,
} from "@/components/landing/home/styles";
import { ProPeek } from "@/components/mdx/pro-peek";
import { cn } from "@/lib/utils";
import { InlineAlertDemo, LiquidSliderDemo } from "./demos";
import FileUpload from "./file-upload";
import { LivePeek } from "./live-peek";
import PlatformPicker from "./platform-picker";
import SignaturePad from "./signature-pad";
import SlotPicker from "./slot-picker";
import StayPicker from "./stay-picker";

export const metadata: Metadata = {
  title: "Inputs and Feedback: current and improved",
  robots: "noindex, nofollow",
};

interface Pair {
  letter: string;
  id: string;
  name: string;
  /** One line on what changed. */
  change: string;
  current: ReactNode;
  improved: ReactNode;
}

const PAIRS: Pair[] = [
  {
    letter: "A",
    id: "file-upload",
    name: "File Upload",
    change:
      "Each thumbnail is now its own progress bar, the drop zone folds away once there are files, and it opens with example files instead of an empty box.",
    current: <OldFileUpload />,
    improved: <FileUpload />,
  },
  {
    letter: "B",
    id: "stay-picker",
    name: "Stay Picker",
    change:
      "Already fixed: it opened on a past month. New here: a stay is picked when it opens, past nights are greyed out, and you can't go back before this month.",
    current: <OldStayPicker />,
    improved: <StayPicker />,
  },
  {
    letter: "C",
    id: "slot-picker",
    name: "Slot Picker",
    change:
      "Already fixed: it opened on a past week. New here: a meeting is placed when it opens, and changing the day keeps your time instead of clearing it.",
    current: <OldSlotPicker />,
    improved: <SlotPicker />,
  },
  {
    letter: "D",
    id: "price-range",
    name: "Price Range (Pro preview)",
    change:
      "You can drag it. It runs live from the Pro site instead of a faded picture, and the code stays in Pro.",
    current: (
      <div className="w-full min-w-0">
        <ProPeek name="price-range" />
      </div>
    ),
    improved: <LivePeek name="price-range" />,
  },
  {
    letter: "E",
    id: "swatch-fan",
    name: "Swatch Fan (Pro preview)",
    change:
      "Same change: the fan opens and you can pick colours, live from the Pro site, with the code kept in Pro.",
    current: (
      <div className="w-full min-w-0">
        <ProPeek name="swatch-fan" />
      </div>
    ),
    improved: <LivePeek name="swatch-fan" />,
  },
  {
    letter: "F",
    id: "signature-pad",
    name: "Signature Pad",
    change:
      "You can type your name and the pen writes it for you, then Sign locks it with the date. Drawing works as before.",
    current: <OldSignaturePad />,
    improved: <SignaturePad defaultMode="type" defaultName="Camille Laurent" />,
  },
  {
    letter: "G",
    id: "inline-alert",
    name: "Inline Alert",
    change:
      "Unsent invoices instead of a blocked deploy, on a calm white card. The ring has one piece per invoice and turns green as retries go through.",
    current: <OldInlineAlert />,
    improved: <InlineAlertDemo />,
  },
  {
    letter: "H",
    id: "liquid-slider",
    name: "Liquid Slider",
    change:
      "Same liquid, three uses: a glass of water, a battery that turns red when low, and a wide tank. The grey outline while dragging is gone.",
    current: <OldLiquidSlider />,
    improved: <LiquidSliderDemo />,
  },
  {
    letter: "I",
    id: "platform-picker",
    name: "Platform Picker",
    change:
      "Ten platforms with their real logos and a search. Connecting draws the line between the two apps, then your account lands in the list.",
    current: <OldPlatformPicker />,
    improved: <PlatformPicker />,
  },
];

function Stage({
  tag,
  fresh = false,
  children,
}: {
  tag: string;
  fresh?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col", CELL)}>
      <p className={cn("px-4 pt-4 md:px-5", META, fresh && LEAF)}>{tag}</p>
      <div className="flex min-h-[420px] flex-1 items-center justify-center px-3 py-10 md:px-6">
        {children}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <main className={cn("min-h-screen px-4 py-12 md:px-8 md:py-16", CELL)}>
      <div className="mx-auto max-w-[1240px]">
        <h1
          className={cn(
            "font-semibold text-[32px] leading-tight tracking-[-0.035em] md:text-[44px]",
            INK
          )}
        >
          Inputs and Feedback, current and improved
        </h1>
        <p className={cn("mt-3 max-w-[70ch] text-[16px] leading-6", SOFT)}>
          Nine components. Everything here works, so try both sides, then answer
          with the letters you want.
        </p>

        {PAIRS.map((pair) => (
          <section className="mt-16 scroll-mt-8" id={pair.id} key={pair.id}>
            <h2
              className={cn(
                "flex items-baseline gap-3 font-semibold text-[21px] tracking-[-0.02em]",
                INK
              )}
            >
              <span className={LEAF}>{pair.letter}</span>
              {pair.name}
            </h2>
            <p className={cn("mt-1 max-w-[74ch] text-[15px] leading-6", SOFT)}>
              {pair.change}
            </p>
            <div className={cn("mt-5 grid border lg:grid-cols-2", LINE, GRID)}>
              <Stage tag="Current">{pair.current}</Stage>
              <Stage fresh tag="Improved">
                {pair.improved}
              </Stage>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
