import type { Metadata } from "next";
import { DriversView } from "./drivers-view";

export const metadata: Metadata = { title: "Driver" };

export default function DriversPage() {
  return <DriversView />;
}
