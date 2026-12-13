import type { Metadata } from "next";
import { ItemsView } from "./items-view";

export const metadata: Metadata = { title: "Item" };

export default function ItemsPage() {
  return <ItemsView />;
}
