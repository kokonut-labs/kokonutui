"use client";

import { useTheme } from "next-themes";
import { type ReactNode, useState } from "react";
import { ContextFilesDemo } from "./context-files";
import { ContextLayersDemo } from "./context-layers";
import { ContextMessageDemo } from "./context-message";
import { DialogExportDemo } from "./dialog-export";
import { DialogShareDemo } from "./dialog-share";
import { DialogUnsavedDemo } from "./dialog-unsaved";
import { HoverDateDemo } from "./hover-date";
import { HoverPersonDemo } from "./hover-person";
import { HoverPlacesDemo } from "./hover-places";
import { MenuAnswersDemo } from "./menu-answers";
import { MenuStatusDemo } from "./menu-status";
import { ViewMenu } from "./menu-view";
import { TooltipDemoDemo } from "./tooltip-demo";
import { TooltipToolbarDemo } from "./tooltip-toolbar";
import { TooltipUnfoldDemo } from "./tooltip-unfold";

interface Option {
  name: string;
  idea: string;
  try: string;
  cost: string;
  demo: ReactNode;
  room: number;
}

const GROUPS: { id: string; title: string; options: Option[] }[] = [
  {
    id: "dialog",
    title: "Dialog",
    options: [
      {
        name: "Unsaved changes",
        idea: "Shows exactly what you would lose, old value to new, and lets you drop one change at a time.",
        try: "Close the settings card, undo one line, then Discard all.",
        cost: "Only for leaving a form.",
        demo: <DialogUnsavedDemo />,
        room: 420,
      },
      {
        name: "Share",
        idea: "Draws who can open the file. The wall around the faces widens, then opens up.",
        try: "Switch Invited, Team, Anyone. Invite an email.",
        cost: "The tallest of the three.",
        demo: <DialogShareDemo />,
        room: 220,
      },
      {
        name: "Export",
        idea: "The page itself becomes the file you picked, then fills in while it exports.",
        try: "Switch format, then export.",
        cost: "Narrower use than Share.",
        demo: <DialogExportDemo />,
        room: 220,
      },
    ],
  },
  {
    id: "dropdown-menu",
    title: "Dropdown Menu",
    options: [
      {
        name: "Answers in place",
        idea: "The row you press answers you: Copy link says it copied, Delete asks before it goes.",
        try: "Open a file’s menu. Copy link, then Delete twice.",
        cost: "Quiet until you press something.",
        demo: <MenuAnswersDemo />,
        room: 420,
      },
      {
        name: "Live view",
        idea: "A small drawing of your list follows every option as you change it.",
        try: "Switch to Board, sort, turn labels on.",
        cost: "Made for view settings, not actions.",
        demo: <ViewMenu />,
        room: 560,
      },
      {
        name: "Status",
        idea: "The button tries on each status as you move through the menu. Keys 1 to 5 pick one.",
        try: "Open it and move down the list.",
        cost: "One job: picking a status.",
        demo: <MenuStatusDemo />,
        room: 340,
      },
    ],
  },
  {
    id: "context-menu",
    title: "Context Menu",
    options: [
      {
        name: "Files",
        idea: "A small desktop: rename in place, tag with colours, put back what you binned.",
        try: "Right-click a file, then the empty space.",
        cost: "Closest to what people know.",
        demo: <ContextFilesDemo />,
        room: 420,
      },
      {
        name: "Message",
        idea: "Reactions on top, actions below. The rest of the chat steps back.",
        try: "Right-click a message, or hold it on a phone.",
        cost: "Chat apps only.",
        demo: <ContextMessageDemo />,
        room: 520,
      },
      {
        name: "Layers",
        idea: "Every option shows its result on the canvas before you click it.",
        try: "Right-click a card and move down the menu.",
        cost: "For editors and canvases.",
        demo: <ContextLayersDemo />,
        room: 420,
      },
    ],
  },
  {
    id: "tooltip",
    title: "Tooltip",
    options: [
      {
        name: "Sliding",
        idea: "One tooltip slides between buttons. Its keycaps go down when you press the real keys.",
        try: "Sweep the toolbar, then press ⌘B or Ctrl B.",
        cost: "Needs a group of buttons to shine.",
        demo: <TooltipToolbarDemo />,
        room: 280,
      },
      {
        name: "Shows the tool",
        idea: "A label first. Stay, and it opens into a small drawing of what the tool does.",
        try: "Rest on a tool for a second, then move along.",
        cost: "Each tool needs its own drawing.",
        demo: <TooltipDemoDemo />,
        room: 380,
      },
      {
        name: "Unfold",
        idea: "Cut-off text opens right where it is, instead of repeating above. Text that fits does nothing.",
        try: "Rest on a long file name.",
        cost: "Only for truncated text.",
        demo: <TooltipUnfoldDemo />,
        room: 300,
      },
    ],
  },
  {
    id: "hover-card",
    title: "Hover Card",
    options: [
      {
        name: "Person",
        idea: "Their day in their own time zone. Move along it to compare any hour with yours.",
        try: "Hover a name, then slide along the bar.",
        cost: "Needs time zone and working hours.",
        demo: <HoverPersonDemo />,
        room: 400,
      },
      {
        name: "Places",
        idea: "One card travels from link to link, and the photo leans with your pointer.",
        try: "Go from one place to the next without leaving the text.",
        cost: "Lives on good photos.",
        demo: <HoverPlacesDemo />,
        room: 520,
      },
      {
        name: "Date",
        idea: "Hover a date in a message and see whether it fits in your day.",
        try: "Hover Thursday, then Friday, which clashes.",
        cost: "Needs calendar data.",
        demo: <HoverDateDemo />,
        room: 560,
      },
    ],
  },
];

export function Compare() {
  const [group, setGroup] = useState(GROUPS[0].id);
  const { resolvedTheme, setTheme } = useTheme();
  const current = GROUPS.find((item) => item.id === group) ?? GROUPS[0];
  return (
    <main className="min-h-dvh bg-white text-zinc-900 dark:bg-black dark:text-zinc-100">
      <nav
        aria-label="Components"
        className="sticky top-0 z-30 flex items-center gap-1 overflow-x-auto border-black/10 border-b bg-white px-4 py-3 text-sm dark:border-white/15 dark:bg-black"
      >
        {GROUPS.map((item) => (
          <button
            aria-pressed={item.id === group}
            className="whitespace-nowrap rounded-lg px-3 py-1.5 text-zinc-600 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 aria-pressed:bg-zinc-100 aria-pressed:font-medium aria-pressed:text-zinc-900 dark:text-zinc-400 dark:aria-pressed:bg-zinc-800 dark:aria-pressed:text-zinc-50 dark:hover:text-zinc-50"
            key={item.id}
            onClick={() => {
              setGroup(item.id);
              window.scrollTo(0, 0);
            }}
            type="button"
          >
            {item.title}
          </button>
        ))}
        <button
          className="ml-auto whitespace-nowrap rounded-lg px-3 py-1.5 text-zinc-600 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-50"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          type="button"
        >
          Light / dark
        </button>
      </nav>
      <div className="mx-auto max-w-6xl px-4 pb-24">
        <h1 className="py-10 font-semibold text-4xl tracking-[-0.03em]">
          {current.title}
        </h1>
        {current.options.map((option, index) => (
          <section
            className="grid border-black/10 border-t md:grid-cols-[280px_1fr] dark:border-white/15"
            data-option={`${group}-${"abc"[index]}`}
            key={`${group}-${option.name}`}
          >
            <div className="py-6 md:pr-8">
              <h2 className="font-semibold text-lg tracking-[-0.01em]">
                {"ABC"[index]}. {option.name}
              </h2>
              <p className="mt-2 text-pretty text-sm text-zinc-700 leading-6 dark:text-zinc-300">
                {option.idea}
              </p>
              <p className="mt-3 text-pretty text-sm text-zinc-500 leading-6 dark:text-zinc-400">
                Try: {option.try}
              </p>
              <p className="mt-1 text-pretty text-sm text-zinc-500 leading-6 dark:text-zinc-400">
                Its limit: {option.cost}
              </p>
            </div>
            <div
              className="flex items-center justify-center py-10 md:border-black/10 md:border-l md:px-8 md:dark:border-white/15"
              style={{ minHeight: option.room }}
            >
              {option.demo}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
