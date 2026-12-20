import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth-provider";

export const metadata: Metadata = {
  // The Platform Console is never white-labelled.
  title: { absolute: "Platform · KasirBijak", template: "%s · Platform" },
};

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider console="platform">{children}</AuthProvider>;
}
