import type { ReactNode } from "react";

/** The plain text layout the privacy policy and terms share. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto w-full max-w-2xl px-4 pt-28 pb-20 text-[15px] text-black/70 leading-relaxed sm:px-6 dark:text-white/70 [&_a]:text-black [&_a]:underline [&_a]:underline-offset-2 dark:[&_a]:text-white [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:font-semibold [&_h2]:text-[17px] [&_h2]:text-black dark:[&_h2]:text-white [&_li]:mb-1.5 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="font-semibold text-[28px] text-black tracking-[-0.02em] dark:text-white">
        {title}
      </h1>
      <p className="mt-2 mb-8 text-[13.5px] text-black/50 dark:text-white/50">
        Last updated {updated}
      </p>
      {children}
    </article>
  );
}

export const CONTACT_EMAIL = "hi@kokonutui.pro";
