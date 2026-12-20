import type { Metadata } from "next";
import { CashierView } from "./cashier-view";

export const metadata: Metadata = { title: "Kasir" };

export default function CashierPage() {
  return <CashierView />;
}
