import { redirect } from "next/navigation";
import { ARCHES } from "@/components/landing/proposals/ids";

export default function LandingIndex() {
  redirect(`/landing/${ARCHES[0].id}`);
}
