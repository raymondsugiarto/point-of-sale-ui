import type { Metadata } from "next";
import { PointsView } from "./points-view";

export const metadata: Metadata = { title: "Poin item" };

export default function PointsPage() {
  return <PointsView />;
}
