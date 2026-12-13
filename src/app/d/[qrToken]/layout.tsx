import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pesan kopi" };

/** The customer area is mobile only: a single phone-width column, centred on larger screens. */
export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto min-h-screen w-full max-w-md bg-background">{children}</div>;
}
