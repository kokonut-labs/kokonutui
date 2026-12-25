import type { Metadata } from "next";
import { Board } from "./board";

export const metadata: Metadata = {
  title: "Shop and pricing components",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Board />;
}
