import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { requireUserContext } from "@/lib/auth/context";

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const context = await requireUserContext();
  return <AppShell context={context}>{children}</AppShell>;
}
