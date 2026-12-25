import type { Metadata } from "next";
import CheckboxInk from "./checkbox-ink";
import CheckboxSweep from "./checkbox-sweep";
import CheckboxTree from "./checkbox-tree";
import ComboboxCountry from "./combobox-country";
import ComboboxFilter from "./combobox-filter";
import ComboboxPeople from "./combobox-people";
import RadioPayment from "./radio-payment";
import RadioStorage from "./radio-storage";
import RadioVisibility from "./radio-visibility";
import SelectDelivery from "./select-delivery";
import SelectPeriod from "./select-period";
import SelectRole from "./select-role";
import SwitchHours from "./switch-hours";
import SwitchMaster from "./switch-master";
import SwitchSaving from "./switch-saving";
import { ThemeKey } from "./theme-key";

export const metadata: Metadata = {
  title: "Form controls prototypes",
  robots: { index: false },
};

const SECTIONS = [
  {
    id: "select",
    name: "Select",
    options: [
      {
        name: "A. Unfold",
        how: "Open it. Your row stays put and the rest open around it.",
        Demo: SelectDelivery,
      },
      {
        name: "B. Role",
        how: "Open one, then move through the roles.",
        Demo: SelectRole,
      },
      {
        name: "C. Period",
        how: "Open it, then move through the rows.",
        Demo: SelectPeriod,
      },
    ],
  },
  {
    id: "combobox",
    name: "Combobox",
    options: [
      {
        name: "A. People",
        how: "Pick someone, or type an email. Then press Backspace twice.",
        Demo: ComboboxPeople,
      },
      {
        name: "B. Finish my word",
        how: "Type “sw”, then Tab. Also try “holland”.",
        Demo: ComboboxCountry,
      },
      {
        name: "C. Filter",
        how: "Tick a few colors. Hover a row for Only.",
        Demo: ComboboxFilter,
      },
    ],
  },
  {
    id: "checkbox",
    name: "Checkbox",
    options: [
      { name: "A. Pen", how: "Tick the long one.", Demo: CheckboxInk },
      {
        name: "B. Nested",
        how: "Tick items one by one, then tick the parent.",
        Demo: CheckboxTree,
      },
      {
        name: "C. Sweep",
        how: "Press a box and drag down, then back up.",
        Demo: CheckboxSweep,
      },
    ],
  },
  {
    id: "radio-group",
    name: "Radio Group",
    options: [
      {
        name: "A. Payment",
        how: "Change the method and watch the button.",
        Demo: RadioPayment,
      },
      {
        name: "B. Audience",
        how: "Go from Only you to Anyone.",
        Demo: RadioVisibility,
      },
      { name: "C. Storage", how: "Try each size.", Demo: RadioStorage },
    ],
  },
  {
    id: "toggle-switch",
    name: "Toggle Switch",
    options: [
      {
        name: "A. Saving",
        how: "Turn on Two-step sign-in: it is refused on purpose.",
        Demo: SwitchSaving,
      },
      {
        name: "B. Master",
        how: "Turn the big one off, then on again.",
        Demo: SwitchMaster,
      },
      {
        name: "C. Hours",
        how: "Turn Saturday on, then drag either end.",
        Demo: SwitchHours,
      },
    ],
  },
];

export default function Page() {
  return (
    <main className="mx-auto max-w-[1400px] px-5 pb-40">
      <nav className="sticky top-0 z-10 -mx-5 flex h-14 items-center gap-5 overflow-x-auto bg-white px-5 text-[14px] text-zinc-600 dark:bg-black dark:text-zinc-400">
        {SECTIONS.map((section) => (
          <a
            className="whitespace-nowrap hover:text-zinc-900 dark:hover:text-zinc-50"
            href={`#${section.id}`}
            key={section.id}
          >
            {section.name}
          </a>
        ))}
        <ThemeKey />
      </nav>
      {SECTIONS.map((section) => (
        <section
          className="scroll-mt-14 border-black/[0.13] border-t pt-8 pb-24 dark:border-white/[0.14]"
          id={section.id}
          key={section.id}
        >
          <h1 className="font-semibold text-[28px] text-zinc-900 tracking-tight dark:text-zinc-50">
            {section.name}
          </h1>
          <div className="mt-8 grid gap-x-10 gap-y-16 lg:grid-cols-3">
            {section.options.map(({ name, how, Demo }) => (
              <article className="min-w-0" data-demo={name} key={name}>
                <h2 className="font-medium text-[15px] text-zinc-900 dark:text-zinc-50">
                  {name}
                </h2>
                <p className="mt-0.5 text-[14px] text-zinc-600 dark:text-zinc-400">
                  {how}
                </p>
                <div className="mt-6 flex min-h-[420px] items-start justify-center rounded-2xl bg-zinc-50 px-3 py-10 lg:min-h-[480px] dark:bg-zinc-950">
                  <Demo />
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
