import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "Snooka by Smarthivetech Solutions — Snooker Table Telemetry & Revenue Console",
  description:
    "Smart RFID card-tap ball release, live table telemetry, staff card control, and shift revenue tracking for snooker centres by Smarthivetech Solutions.",
  icons: {
    icon: "/snooka-logo.png",
    apple: "/snooka-logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: browser extensions inject attributes into <html>/<body>
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500 selection:text-white"
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
