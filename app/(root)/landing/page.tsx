import { redirect } from "next/navigation";
import { PROPOSALS } from "@/components/landing/proposals/ids";

export default function LandingIndex() {
  redirect(`/landing/${PROPOSALS[0].id}`);
}
