import type { Metadata } from "next";
import { RolesView } from "./roles-view";

export const metadata: Metadata = { title: "Peran" };

export default function RolesPage() {
  return <RolesView />;
}
