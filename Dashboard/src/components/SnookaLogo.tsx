"use client";

import React from "react";
import Image from "next/image";

interface SnookaLogoProps {
  size?: number;
  className?: string;
}

/**
 * Official Snooka brand mark (snookahub.com).
 * Presented in a crisp light-tinted badge so the deep teal (#28656A)
 * mark stays true to color with high contrast against dark surfaces.
 */
export function SnookaLogo({ size = 36, className = "" }: SnookaLogoProps) {
  const pad = Math.max(4, Math.round(size * 0.12));
  const imgSize = Math.max(16, size - pad * 2);

  return (
    <div
      style={{ width: size, height: size, padding: pad }}
      className={`inline-flex items-center justify-center rounded-xl bg-white/95 border border-teal-500/30 shadow-sm flex-shrink-0 overflow-hidden ${className}`}
    >
      <Image
        src="/snooka-logo.png"
        alt="Snooka"
        width={imgSize}
        height={imgSize}
        priority
        className="w-full h-full object-contain"
      />
    </div>
  );
}
