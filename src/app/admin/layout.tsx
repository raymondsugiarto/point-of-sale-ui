import { AuthProvider } from "@/components/auth-provider";
import { ConsoleLayout } from "@/components/console/console-layout";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider console="admin">
      <ConsoleLayout console="admin">{children}</ConsoleLayout>
    </AuthProvider>
  );
}
