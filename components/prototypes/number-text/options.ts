import BlurBloom from "./blur-bloom";
import BlurFocus from "./blur-focus";
import BlurSteps from "./blur-steps";
import CurveBadge from "./curve-badge";
import CurveBend from "./curve-bend";
import CurveRibbon from "./curve-ribbon";
import NumberBalance from "./number-balance";
import NumberDots from "./number-dots";
import NumberOdometer from "./number-odometer";
import ScrollDistill from "./scroll-distill";
import ScrollDrum from "./scroll-drum";
import ScrollReading from "./scroll-reading";
import TimerHold from "./timer-hold";
import TimerScale from "./timer-scale";
import TimerTicks from "./timer-ticks";

export const GROUPS = [
  {
    id: "number-ticker",
    name: "Number Ticker",
    options: [
      {
        name: "Odometer",
        note: "Real drums that carry. Press Reset trip and it winds back to zero.",
        Demo: NumberOdometer,
      },
      {
        name: "Balance",
        note: "Tap a row. Its amount flies up and only the digits that changed roll.",
        Demo: NumberBalance,
      },
      {
        name: "Dots",
        note: "The same dots walk from one number to the next.",
        Demo: NumberDots,
      },
    ],
  },
  {
    id: "scroll-text-reveal",
    name: "Scroll Text Reveal",
    options: [
      {
        name: "Reading light",
        note: "Scroll. Light runs along the line you are reading, pictures included.",
        Demo: ScrollReading,
      },
      {
        name: "Drum",
        note: "Scroll. One half of the sentence stays, the other turns on a drum.",
        Demo: ScrollDrum,
      },
      {
        name: "Distill",
        note: "Scroll. The paragraph edits itself down to its headline.",
        Demo: ScrollDistill,
      },
    ],
  },
  {
    id: "blur-text",
    name: "Blur Text",
    options: [
      {
        name: "Autofocus",
        note: "A lens hunts, then locks. Point at a word to focus on it.",
        Demo: BlurFocus,
      },
      {
        name: "Steps",
        note: "Text changes through a blur, in the direction you are going.",
        Demo: BlurSteps,
      },
      {
        name: "Bloom",
        note: "Letters arrive as soft color and dry into ink. Pass over them.",
        Demo: BlurBloom,
      },
    ],
  },
  {
    id: "curved-text",
    name: "Curved Text",
    options: [
      {
        name: "Badge",
        note: "Text around a circle that always closes. Grab it and spin it.",
        Demo: CurveBadge,
      },
      {
        name: "Bend",
        note: "Take hold of the line anywhere and bend it.",
        Demo: CurveBend,
      },
      {
        name: "Ribbon",
        note: "A moving band that loops over itself. Pull it along.",
        Demo: CurveRibbon,
      },
    ],
  },
  {
    id: "countdown-timer",
    name: "Countdown Timer",
    options: [
      {
        name: "Dial",
        note: "Drag round the ticks to set it, then press Start.",
        Demo: TimerTicks,
      },
      {
        name: "Closer",
        note: "Two units at a time. As one runs out, the next grows. Skip ahead below it.",
        Demo: TimerScale,
      },
      {
        name: "Hold",
        note: "Seats held at checkout: the bar drains behind its own label.",
        Demo: TimerHold,
      },
    ],
  },
];
