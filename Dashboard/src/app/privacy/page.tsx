import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SnookaLogo } from "@/components/SnookaLogo";

export const metadata: Metadata = {
  title: "Privacy Policy — Snooka by Smarthivetech Solutions",
  description: "Privacy and data handling policy for the Snooka IoT Snooker Table Management Console by Smarthivetech Solutions.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#070b13] text-slate-200 px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <SnookaLogo className="w-9 h-9" />
            <div>
              <h1 className="text-lg font-bold text-white">Snooka by Smarthivetech Solutions</h1>
              <p className="text-xs text-slate-400">Smart RFID Systems for Snooker Centres</p>
            </div>
          </div>
          <Link
            href="/auth/signin"
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 hover:border-emerald-500/50 hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>

        <article className="mt-8 space-y-6 text-sm leading-relaxed text-slate-300">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Privacy Policy</h2>
            <p className="mt-1 text-xs text-slate-500">Last updated: December 2026</p>
          </div>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">1. About Snooka</h3>
            <p>
              Snooka is an IoT snooker table management and revenue tracking platform operated by{" "}
              <strong className="text-white">Smarthivetech Solutions</strong> (Lagos, Nigeria). This
              console allows registered snooker lounge owners to monitor RFID card-tap ball releases,
              manage staff RFID cards, and review daily gameplay logs across their tables.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">2. Information We Collect</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>
                <strong className="text-white">Account details:</strong> Name, email address, venue
                name, and encrypted password (or Google OAuth profile identifier if you sign in with
                Google).
              </li>
              <li>
                <strong className="text-white">Hardware telemetry:</strong> Table identifiers, RFID
                card tap timestamps, authorised card UIDs, and device online status sent by your
                installed Snooka controllers.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">3. How We Use Information</h3>
            <p>
              We use your account and device data solely to authenticate your venue dashboard,
              display real-time gameplay and revenue logs, manage authorised staff cards, and deliver
              firmware or support updates. We never sell or rent your data to third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">4. Security &amp; Contact</h3>
            <p>
              All dashboard sessions and device telemetry transmissions are encrypted over HTTPS. For
              support, installation inquiries, or account deletion requests, contact Smarthivetech
              Solutions on WhatsApp at{" "}
              <strong className="text-emerald-400">+234 902 423 2473</strong>.
            </p>
          </section>

          <div className="pt-6 border-t border-slate-800 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Smarthivetech Solutions — Official Snooka IoT Management Console</span>
          </div>
        </article>
      </div>
    </main>
  );
}
