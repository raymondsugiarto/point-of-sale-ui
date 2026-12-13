import type { Metadata } from "next";
import { HomeView } from "./home-view";

export const metadata: Metadata = { title: "Beranda" };

export default function AdminHomePage() {
  return <HomeView />;
}
