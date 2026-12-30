"use client";

import React, { useState } from "react";
import Link from "next/link";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock,
  Mail,
  User,
  Building,
  Phone,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Radio,
  KeyRound,
  Receipt,
  Loader2,
} from "lucide-react";
import { SnookaLogo } from "@/components/SnookaLogo";
import { SnookaBrandCanvas } from "@/components/SnookaBrandCanvas";
import {
  SPRING_SMOOTH,
  SPRING_SNAPPY,
  normalizePhoneNumber,
  triggerHaptic,
} from "@/components/ui/MotionPrimitives";

export default function RegisterPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneNormalizedHint, setPhoneNormalizedHint] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (status === "authenticated" && session) {
      router.push("/");
    }
  }, [status, session, router]);

  const getPasswordStrength = () => {
    if (!password) return { score: 0, label: "", color: "bg-slate-700" };
    if (password.length < 6)
      return { score: 1, label: "Too short (minimum 6 characters)", color: "bg-rose-500" };
    if (password.length < 9)
      return { score: 2, label: "Medium strength", color: "bg-amber-500" };
    return { score: 3, label: "Strong password", color: "bg-emerald-500" };
  };

  const strength = getPasswordStrength();
  const canSubmit =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length >= 6 &&
    !isSubmitting;

  const disabledReason = !name.trim()
    ? "Enter your full name to continue."
    : !email.trim()
    ? "Enter your email address to continue."
    : password.length < 6
    ? `Password needs at least ${6 - password.length} more character${6 - password.length === 1 ? "" : "s"}.`
    : "";

  const handlePhoneChange = (raw: string) => {
    const res = normalizePhoneNumber(raw);
    setPhoneNumber(res.value);
    if (res.normalized) setPhoneNormalizedHint(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    triggerHaptic(10);
    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          companyName: companyName.trim() || "Snooka Arena",
          phoneNumber: phoneNumber.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (data.ok) {
        setSuccessMsg("Account created! Opening your Snooka console...");
        const loginRes = await signIn("credentials", {
          redirect: false,
          email: email.trim().toLowerCase(),
          password,
        });

        if (!loginRes?.error) {
          router.push("/");
          router.refresh();
        } else {
          router.push("/auth/signin");
        }
      } else {
        setErrorMsg(data.error || "Could not create account. Please review your details and try again.");
        setIsSubmitting(false);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Network error. Check your connection and retry.";
      setErrorMsg(message);
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    triggerHaptic(10);
    setIsGoogleSubmitting(true);
    try {
      await signIn("google", { callbackUrl: "/" });
    } catch {
      setIsGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b13] flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      <SnookaBrandCanvas />

      <div className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-emerald-500/8 rounded-full blur-[130px] pointer-events-none" />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left Brand Panel (Desktop) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SMOOTH}
          className="hidden lg:flex lg:col-span-5 flex-col justify-between space-y-8 p-8 rounded-3xl bg-slate-900/75 border border-slate-800/90 backdrop-blur-xl shadow-2xl"
        >
          <div className="space-y-5">
            <div className="flex items-center gap-3.5">
              <SnookaLogo size={44} className="flex-shrink-0 shadow-lg shadow-emerald-950/50 rounded-xl" />
              <div>
                <span className="font-extrabold text-lg tracking-tight text-white">Snooka</span>
                <p className="text-xs text-emerald-400 font-medium tracking-wide">snookahub.com</p>
              </div>
            </div>

            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight leading-snug">
                Bring Full Visibility to Every Table on Your Floor
              </h1>
              <p className="text-xs text-slate-400 mt-2.5 leading-relaxed max-w-[46ch]">
                Pair your automated ball openers in seconds, eliminate shift cash discrepancies, and track game revenue live from any device.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-800/80 text-xs">
            <div className="flex items-start gap-3 text-slate-300">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-white">10-Second Hardware Pairing</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Claim tables with the serial number and 6-digit PIN</div>
              </div>
            </div>

            <div className="flex items-start gap-3 text-slate-300">
              <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-white">Anti-Pilferage Audits</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Reconcile coin-box cash against staff RFID cards</div>
              </div>
            </div>

            <div className="flex items-start gap-3 text-slate-300">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-white">Over-the-Air Card Programming</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Arm any table reader remotely to enroll staff cards</div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-slate-300">Zero Setup Fees</span>
            </div>
            <span className="text-emerald-400 font-semibold">14-DAY PRO TRIAL</span>
          </div>
        </motion.div>

        {/* Right Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_SMOOTH, delay: 0.05 }}
          className="lg:col-span-7 w-full max-w-md mx-auto"
        >
          <div className="lg:hidden flex flex-col items-center text-center mb-6">
            <SnookaLogo size={48} className="mb-2.5 shadow-xl shadow-emerald-950/50 rounded-xl" />
            <h1 className="text-xl font-extrabold tracking-tight text-white">Snooka</h1>
            <p className="text-xs text-emerald-400 font-medium">snookahub.com</p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800/90 backdrop-blur-xl p-6 sm:p-8 shadow-2xl rounded-3xl">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-white tracking-tight">Create your venue account</h2>
              <p className="text-xs text-slate-400 mt-1">
                Start managing your Snooka tables and shift reconciliations.
              </p>
            </div>

            <AnimatePresence>
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs"
                >
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400 mt-0.5" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}

              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs"
                >
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400 mt-0.5" />
                  <span>{successMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_SNAPPY}
              onClick={handleGoogleSignIn}
              disabled={isGoogleSubmitting}
              className="w-full min-h-[44px] flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-700/80 bg-slate-800/80 hover:bg-slate-800 text-xs font-semibold text-white shadow-sm transition-colors hover:border-slate-600 mb-5 disabled:opacity-50"
            >
              {isGoogleSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.14z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                </svg>
              )}
              <span>{isGoogleSubmitting ? "Connecting to Google..." : "Register with Google"}</span>
            </motion.button>

            <div className="relative mb-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-slate-900 px-3 text-slate-500 font-mono text-[10px]">
                  Or register with email
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="e.g. Adebayo Adeleke"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="owner@snookahub.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-company" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Arena / Club Name
                  </label>
                  <div className="relative">
                    <input
                      id="reg-company"
                      type="text"
                      autoComplete="organization"
                      placeholder="Grand Snooker Lounge"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                    <Building className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Phone (Alerts)
                  </label>
                  <div className="relative">
                    <input
                      id="reg-phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="+234 801 234 5678"
                      value={phoneNumber}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                  {phoneNormalizedHint && (
                    <p className="text-[10px] text-emerald-400 mt-1">
                      Normalized leading zero after country code.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="reg-password" className="block text-xs font-medium text-slate-300">
                    Password <span className="text-rose-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>

                {password ? (
                  <div className="mt-2 space-y-1">
                    <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${strength.color}`}
                        style={{ width: `${(strength.score / 3) * 100}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                      <span>Password strength</span>
                      <span>{strength.label}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1">Use at least 6 characters (9+ recommended).</p>
                )}
              </div>

              <div className="pt-2">
                <motion.button
                  type="submit"
                  disabled={!canSubmit}
                  whileHover={canSubmit ? { scale: 1.01 } : undefined}
                  whileTap={canSubmit ? { scale: 0.985 } : undefined}
                  transition={SPRING_SNAPPY}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-950/60 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Provisioning Venue...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account &amp; Start 14-Day Trial</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
                {!canSubmit && !isSubmitting && disabledReason && (
                  <p className="text-[11px] text-slate-500 text-center mt-2">{disabledReason}</p>
                )}
              </div>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-800 text-center text-xs text-slate-400">
              <span>Already registered? </span>
              <Link
                href="/auth/signin"
                className="text-emerald-400 font-semibold hover:text-emerald-300 hover:underline"
              >
                Sign In
              </Link>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Encrypted session on snookahub.com</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
