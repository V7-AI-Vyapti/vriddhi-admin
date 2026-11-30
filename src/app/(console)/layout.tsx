import type { ReactNode } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AuthGate } from "@/components/AuthGate";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <AdminShell>{children}</AdminShell>
    </AuthGate>
  );
}
