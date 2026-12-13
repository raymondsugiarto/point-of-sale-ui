import type { Metadata } from "next";
import { PayrollView } from "./payroll-view";

export const metadata: Metadata = { title: "Gaji driver" };

export default function PayrollPage() {
  return <PayrollView />;
}
