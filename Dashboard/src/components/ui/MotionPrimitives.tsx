"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";

/**
 * Spring physics presets tuned for tactile, responsive motion.
 */
export const SPRING_SNAPPY = { type: "spring" as const, stiffness: 460, damping: 32, mass: 0.8 };
export const SPRING_SMOOTH = { type: "spring" as const, stiffness: 320, damping: 30, mass: 0.9 };

/**
 * Gentle mobile haptic feedback when supported.
 */
export function triggerHaptic(pattern: number | number[] = 10) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported browsers
    }
  }
}

/**
 * Auto-normalizes international phone inputs:
 * - Strips duplicate leading zero after country codes like +234 (e.g. "+234 0801..." -> "+234 801...")
 * - Collapses extra whitespace while keeping typing comfortable.
 */
export function normalizePhoneNumber(raw: string): { value: string; normalized: boolean } {
  const cleaned = raw.replace(/[^\d+\s()-]/g, "").replace(/\s{2,}/g, " ");
  // Strip duplicate leading 0 right after +234 (or +44, +233, +254, +27)
  const dupZeroRegex = /^(\+(?:234|44|233|254|27))\s*0+(\d)/;
  if (dupZeroRegex.test(cleaned)) {
    return {
      value: cleaned.replace(dupZeroRegex, "$1 $2"),
      normalized: true,
    };
  }
  return { value: cleaned, normalized: false };
}

/**
 * Smoothly crossfades skeleton placeholders into loaded content without layout snapping.
 */
export function SkeletonHandoff({
  loading,
  skeleton,
  children,
  className = "",
}: {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            {skeleton}
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Hold-to-confirm destructive action button.
 * Requires holding for `holdMs` (default 1100ms) so irreversible deletions
 * can never happen from a single accidental tap.
 */
export function HoldToConfirmButton({
  onConfirm,
  label = "Hold to delete",
  holdingLabel = "Keep holding...",
  doneLabel = "Done",
  holdMs = 1100,
  icon,
  disabled = false,
  disabledReason,
  compact = false,
  className = "",
}: {
  onConfirm: () => void | Promise<void>;
  label?: string;
  holdingLabel?: string;
  doneLabel?: string;
  holdMs?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
  disabledReason?: string;
  compact?: boolean;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const firedRef = useRef(false);

  const stopHold = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startHold = (e?: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || busy) return;
    if (e && typeof e.currentTarget.setPointerCapture === "function") {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }
    firedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();
    triggerHaptic(8);

    const tick = (now: number) => {
      const pct = Math.min(1, (now - startRef.current) / holdMs);
      setProgress(pct);
      if (pct >= 1) {
        if (!firedRef.current) {
          firedRef.current = true;
          stopHold();
          triggerHaptic([14, 30, 14]);
          setBusy(true);
          Promise.resolve(onConfirm())
            .then(() => {
              setConfirmed(true);
              setTimeout(() => setConfirmed(false), 1200);
            })
            .finally(() => setBusy(false));
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <motion.button
      type="button"
      disabled={disabled || busy}
      title={disabled && disabledReason ? disabledReason : label}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          stopHold();
        }
      }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={`relative overflow-hidden select-none touch-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/35 text-rose-300 hover:bg-rose-950/60 hover:border-rose-500/50 transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
        compact ? "min-h-[40px] px-3 py-2 text-xs" : "min-h-[42px] px-3.5 py-2 text-xs font-semibold"
      } ${className}`}
    >
      {/* Progress fill bar */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-rose-600/45 pointer-events-none"
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : confirmed ? (
          <Check className="w-3.5 h-3.5 text-emerald-300" />
        ) : (
          icon
        )}
        <span>{busy ? "Removing..." : confirmed ? doneLabel : holding ? holdingLabel : label}</span>
      </span>
    </motion.button>
  );
}

/**
 * Teaching empty state with clear explanation and a primary call to action.
 */
export function TeachingEmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40">
      <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3.5">
        {icon}
      </div>
      <h4 className="text-sm font-semibold text-white">{title}</h4>
      <p className="text-xs text-slate-400 mt-1.5 max-w-[48ch] leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            triggerHaptic(10);
            onAction();
          }}
          className="mt-4 inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shadow-md shadow-emerald-950/50 transition-colors"
        >
          {actionLabel}
        </motion.button>
      )}
    </div>
  );
}

export interface MobileDockItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  badgeTone?: "default" | "alert";
  shortcutLabel?: string;
  onLongPress?: () => void;
}

/**
 * Detached translucent glassmorphic floating bottom navigation dock for mobile (< lg).
 * - Shrinks smoothly on downward scroll, re-expands on upward scroll
 * - Spring-gliding active pill (layoutId)
 * - Icon tap bounce + haptic feedback
 * - Press-and-hold quick shortcuts on primary tabs
 */
export function FloatingMobileDock({
  items,
  activeId,
  onSelect,
}: {
  items: MobileDockItem[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const [compact, setCompact] = useState(false);
  const [shortcutHint, setShortcutHint] = useState<string | null>(null);
  const lastYRef = useRef(0);
  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastYRef.current;
      if (y > 80 && delta > 8) {
        setCompact(true);
      } else if (delta < -6 || y < 40) {
        setCompact(false);
      }
      lastYRef.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const clearPress = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  return (
    <div
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 pointer-events-none flex flex-col items-center px-3"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      {/* Long-press shortcut confirmation pill */}
      <AnimatePresence>
        {shortcutHint && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={SPRING_SNAPPY}
            className="mb-2 px-3 py-1.5 rounded-full bg-slate-900/95 border border-emerald-500/40 text-[11px] font-medium text-emerald-300 shadow-lg backdrop-blur-xl"
          >
            {shortcutHint}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.nav
        aria-label="Primary navigation"
        animate={{
          scale: compact ? 0.94 : 1,
          y: compact ? 4 : 0,
        }}
        transition={SPRING_SMOOTH}
        className="pointer-events-auto w-full max-w-md flex items-center justify-around gap-1 px-2 py-1.5 rounded-2xl bg-slate-900/80 border border-white/10 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.65)]"
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={() => {
                longPressFiredRef.current = false;
                if (item.onLongPress) {
                  pressTimerRef.current = setTimeout(() => {
                    longPressFiredRef.current = true;
                    triggerHaptic([12, 24, 12]);
                    if (item.shortcutLabel) {
                      setShortcutHint(item.shortcutLabel);
                      setTimeout(() => setShortcutHint(null), 1600);
                    }
                    item.onLongPress?.();
                  }, 520);
                }
              }}
              onPointerUp={clearPress}
              onPointerLeave={clearPress}
              onPointerCancel={clearPress}
              onClick={() => {
                if (longPressFiredRef.current) return;
                triggerHaptic(8);
                onSelect(item.id);
              }}
              className="relative flex-1 flex flex-col items-center justify-center min-h-[44px] py-1.5 px-1 rounded-xl text-[10px] font-medium transition-colors select-none"
            >
              {isActive && (
                <motion.span
                  layoutId="snooka-mobile-dock-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl bg-emerald-500/18 border border-emerald-400/30"
                />
              )}
              <motion.span
                animate={isActive ? { scale: 1.08, y: -1 } : { scale: 1, y: 0 }}
                transition={SPRING_SNAPPY}
                className={`relative z-10 ${isActive ? "text-emerald-300" : "text-slate-400"}`}
              >
                {item.icon}
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-mono font-bold flex items-center justify-center ${
                      item.badgeTone === "alert"
                        ? "bg-rose-500 text-white"
                        : "bg-slate-800 text-emerald-300 border border-emerald-500/30"
                    }`}
                  >
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </motion.span>
              {!compact && (
                <span
                  className={`relative z-10 mt-0.5 truncate max-w-full ${
                    isActive ? "text-white font-semibold" : "text-slate-400"
                  }`}
                >
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </motion.nav>
    </div>
  );
}
