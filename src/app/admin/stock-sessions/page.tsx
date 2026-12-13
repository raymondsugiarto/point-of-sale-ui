import type { Metadata } from "next";
import { StockSessionsView } from "./stock-sessions-view";

export const metadata: Metadata = { title: "Sesi stok" };

export default function StockSessionsPage() {
  return <StockSessionsView />;
}
