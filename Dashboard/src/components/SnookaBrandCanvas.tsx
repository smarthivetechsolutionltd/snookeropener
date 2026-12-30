"use client";

import React, { useEffect, useRef } from "react";

/**
 * 60fps requestAnimationFrame HTML5 canvas background for Snooka auth screens.
 * Draws subtle geometric snooker cushion trajectories and drifting cue nodes
 * updated purely via refs so React state changes never cause stutter or replay.
 */
export function SnookaBrandCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    // Subtle cue-ball nodes gliding and reflecting gently like a snooker table
    const nodes = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 197) % 1000) / 1000 * width,
      y: ((i * 353) % 1000) / 1000 * height,
      vx: ((i % 2 === 0 ? 1 : -1) * (0.18 + (i % 5) * 0.05)),
      vy: ((i % 3 === 0 ? 1 : -1) * (0.15 + (i % 4) * 0.05)),
      r: i % 4 === 0 ? 3.2 : 2.1,
      accent: i % 5 === 0,
    }));

    const startTime = performance.now();

    const draw = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural baize grid lines
      ctx.strokeStyle = "rgba(16, 185, 129, 0.035)";
      ctx.lineWidth = 1;
      const step = 72;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Smooth animated telemetry arc
      const cx = width * 0.28;
      const cy = height * 0.5;
      const pulseR = 190 + Math.sin(elapsed * 0.65) * 18;
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.06)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Update & draw gliding nodes + trajectory links
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 16 || n.x > width - 16) n.vx *= -1;
        if (n.y < 16 || n.y > height - 16) n.vy *= -1;

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 220) {
            const alpha = (1 - dist / 220) * 0.14;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = `rgba(52, 211, 153, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.accent ? "rgba(52, 211, 153, 0.55)" : "rgba(148, 163, 184, 0.3)";
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 opacity-85"
    />
  );
}
