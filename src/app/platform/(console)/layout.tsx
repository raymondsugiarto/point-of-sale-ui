import { ConsoleLayout } from "@/components/console/console-layout";

export default function PlatformConsoleLayout({ children }: { children: React.ReactNode }) {
  return <ConsoleLayout console="platform">{children}</ConsoleLayout>;
}
