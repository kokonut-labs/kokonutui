"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { Bold, Code, Italic, Strikethrough, Underline } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  type ReactElement,
  type ReactNode,
  use,
  useEffect,
  useState,
} from "react";
import { cn } from "@/lib/utils";

interface Payload {
  label: string;
  keys?: string[];
}

interface GroupContext {
  handle: ReturnType<typeof Tooltip.createHandle<Payload>>;
}

const Group = createContext<GroupContext | null>(null);
const KEY_NAMES: Record<string, string> = {
  "⌘": "Meta",
  "⇧": "Shift",
  "⌥": "Alt",
  "⌃": "Control",
};

/** Which keys are held right now, so the drawn ones can go down with them. */
function useHeldKeys(active: boolean) {
  const [held, setHeld] = useState<string[]>([]);
  useEffect(() => {
    if (!active) {
      return;
    }
    const down = (event: KeyboardEvent) =>
      setHeld((list) =>
        list.includes(event.key.toLowerCase())
          ? list
          : [...list, event.key.toLowerCase()]
      );
    // macOS never reports letters let go while ⌘ is held, so clear them all.
    const up = () => setHeld([]);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", up);
      setHeld([]);
    };
  }, [active]);
  return held;
}

function Keys({ keys }: { keys: string[] }) {
  const held = useHeldKeys(true);
  return (
    <span className="flex gap-0.5">
      {keys.map((key) => {
        const down = held.includes((KEY_NAMES[key] ?? key).toLowerCase());
        return (
          <kbd
            className={cn(
              "grid h-[18px] min-w-[18px] place-items-center rounded-[5px] bg-zinc-700 px-1 font-medium font-sans text-[11px] text-zinc-100 shadow-[0_1.5px_0_#09090b] transition-[translate,box-shadow,background-color] duration-75 dark:bg-white dark:text-zinc-700 dark:shadow-[0_1.5px_0_#a1a1aa]",
              down &&
                "translate-y-[1.5px] bg-zinc-600 shadow-none dark:bg-zinc-200 dark:shadow-none"
            )}
            key={key}
          >
            {key}
          </kbd>
        );
      })}
    </span>
  );
}

const CONTENT =
  "[&_[data-current]]:transition-[translate,opacity] [&_[data-current]]:duration-200 [&_[data-current]]:ease-[cubic-bezier(0.23,1,0.32,1)] [&_[data-previous]]:transition-[translate,opacity] [&_[data-previous]]:duration-200 [&_[data-previous]]:ease-[cubic-bezier(0.23,1,0.32,1)] [&_[data-previous][data-ending-style]]:opacity-0 [&_[data-current][data-starting-style]]:opacity-0 data-[activation-direction~=left]:[&_[data-current][data-starting-style]]:-translate-x-4 data-[activation-direction~=right]:[&_[data-current][data-starting-style]]:translate-x-4 data-[activation-direction~=left]:[&_[data-previous][data-ending-style]]:translate-x-4 data-[activation-direction~=right]:[&_[data-previous][data-ending-style]]:-translate-x-4";

export interface TooltipGroupProps {
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  /** How long the first tooltip waits, in ms. The next ones don't. */
  delay?: number;
}

/** One tooltip shared by everything inside, so it slides instead of blinking. */
export function TooltipGroup({
  children,
  side = "top",
  delay = 400,
}: TooltipGroupProps) {
  const [handle] = useState(() => Tooltip.createHandle<Payload>());
  return (
    <Tooltip.Provider delay={delay} timeout={300}>
      <Group value={{ handle }}>{children}</Group>
      <Tooltip.Root disableHoverablePopup handle={handle}>
        {({ payload }) => (
          <Tooltip.Portal>
            <Tooltip.Positioner
              className="z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom,transform] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] data-instant:transition-none motion-reduce:transition-none"
              side={side}
              sideOffset={8}
            >
              <Tooltip.Popup className="relative h-(--popup-height,auto) w-(--popup-width,auto) origin-(--transform-origin) rounded-[10px] bg-zinc-900 font-medium text-[13px] text-white shadow-[0_8px_20px_-8px_rgb(0_0_0/0.4)] transition-[width,height,opacity,scale] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] data-starting-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 motion-reduce:transition-opacity dark:bg-zinc-100 dark:text-zinc-900">
                <Tooltip.Viewport
                  className={cn(
                    "relative h-full w-full overflow-clip rounded-[10px]",
                    CONTENT
                  )}
                >
                  <span className="flex h-8 w-max items-center gap-2 px-2.5">
                    {payload?.label}
                    {payload?.keys && <Keys keys={payload.keys} />}
                  </span>
                </Tooltip.Viewport>
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        )}
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

export interface TooltipItemProps {
  label: string;
  /** Drawn as keycaps that go down while you hold the real ones. */
  keys?: string[];
  /** The control the tooltip describes. */
  children: ReactElement<ComponentProps<"button">>;
}

export function TooltipItem({ label, keys, children }: TooltipItemProps) {
  const group = use(Group);
  if (!group) {
    throw new Error("TooltipItem needs a TooltipGroup around it");
  }
  return (
    <Tooltip.Trigger
      closeOnClick={false}
      handle={group.handle}
      payload={{ label, keys }}
      render={children}
    />
  );
}

const TOOLS = [
  { id: "bold", label: "Bold", key: "b", keys: ["⌘", "B"], Icon: Bold },
  { id: "italic", label: "Italic", key: "i", keys: ["⌘", "I"], Icon: Italic },
  {
    id: "underline",
    label: "Underline",
    key: "u",
    keys: ["⌘", "U"],
    Icon: Underline,
  },
  {
    id: "strike",
    label: "Strikethrough",
    key: "x",
    shift: true,
    keys: ["⌘", "⇧", "X"],
    Icon: Strikethrough,
  },
  { id: "code", label: "Code", key: "e", keys: ["⌘", "E"], Icon: Code },
];

export function TooltipToolbarDemo() {
  const [on, setOn] = useState<string[]>(["bold"]);
  const [near, setNear] = useState(false);
  const toggle = (id: string) =>
    setOn((list) =>
      list.includes(id) ? list.filter((item) => item !== id) : [...list, id]
    );

  // The shortcuts work while the pointer or the focus is on the toolbar.
  useEffect(() => {
    if (!near) {
      return;
    }
    const down = (event: KeyboardEvent) => {
      const tool = TOOLS.find(
        (item) =>
          item.key === event.key.toLowerCase() &&
          Boolean(item.shift) === event.shiftKey
      );
      if (tool && (event.metaKey || event.ctrlKey) && !event.repeat) {
        event.preventDefault();
        setOn((list) =>
          list.includes(tool.id)
            ? list.filter((item) => item !== tool.id)
            : [...list, tool.id]
        );
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [near]);

  const lines = [
    on.includes("underline") && "underline",
    on.includes("strike") && "line-through",
  ].filter(Boolean);

  return (
    <div className="flex flex-col items-center gap-14">
      <p
        className={cn(
          "text-2xl text-zinc-900 tracking-[-0.02em] dark:text-zinc-100",
          on.includes("bold") && "font-semibold",
          on.includes("italic") && "italic",
          on.includes("code") &&
            "rounded-lg bg-zinc-100 px-2 font-mono tracking-normal dark:bg-zinc-800"
        )}
        style={{
          textDecorationLine: lines.join(" ") || "none",
          textDecorationThickness: 1.5,
          textUnderlineOffset: 5,
        }}
      >
        Dinner is on the house
      </p>
      <TooltipGroup>
        {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: only tracks whether the shortcuts apply */}
        <div
          aria-label="Formatting"
          className="flex rounded-2xl bg-white p-1 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.08)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]"
          onBlur={() => setNear(false)}
          onFocus={() => setNear(true)}
          onPointerEnter={() => setNear(true)}
          onPointerLeave={() => setNear(false)}
          role="toolbar"
        >
          {TOOLS.map(({ id, label, keys, Icon }) => (
            <TooltipItem key={id} keys={keys} label={label}>
              <button
                aria-label={label}
                aria-pressed={on.includes(id)}
                className="grid size-10 place-items-center rounded-xl text-zinc-500 transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset aria-pressed:bg-zinc-100 aria-pressed:text-zinc-900 dark:text-zinc-400 dark:aria-pressed:bg-zinc-800 dark:aria-pressed:text-zinc-50 dark:hover:text-zinc-100"
                onClick={() => toggle(id)}
                type="button"
              >
                <Icon aria-hidden="true" className="size-4" />
              </button>
            </TooltipItem>
          ))}
        </div>
      </TooltipGroup>
    </div>
  );
}
