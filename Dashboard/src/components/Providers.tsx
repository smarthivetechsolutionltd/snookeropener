"use client";

import { SessionProvider } from "next-auth/react";
import { DashboardDataProvider } from "@/components/DashboardDataContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <DashboardDataProvider>{children}</DashboardDataProvider>
    </SessionProvider>
  );
}
