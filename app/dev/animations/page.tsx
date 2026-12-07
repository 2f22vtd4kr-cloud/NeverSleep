import type { Metadata } from "next";
import { EventAnimationLab } from "@/components/EventAnimationLab";

export const metadata: Metadata = {
  title: "Event motion lab — NeverSleep",
  robots: { index: false, follow: false },
};

export default function EventAnimationLabPage() {
  return <EventAnimationLab />;
}
