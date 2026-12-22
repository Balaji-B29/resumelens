"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/**
 * Live GPU-accelerated sunset liquid backdrop with organically drifting warm
 * light orbs and a subtle cursor-following specular glow behind glass panels.
 */
export function AmbientBackdrop() {
  const mouseX = useMotionValue(-400);
  const mouseY = useMotionValue(-400);
  const smoothX = useSpring(mouseX, { stiffness: 70, damping: 24, mass: 0.8 });
  const smoothY = useSpring(mouseY, { stiffness: 70, damping: 24, mass: 0.8 });

  React.useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouseX.set(e.clientX - 240);
      mouseY.set(e.clientY - 240);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mouseX, mouseY]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-20 overflow-hidden"
    >
      {/* Drifting Sunset Liquid Orbs */}
      <motion.div
        className="absolute -top-[16%] -right-[10%] h-[58vw] w-[58vw] min-h-[420px] min-w-[420px] rounded-full opacity-75 blur-[95px] will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(249,146,72,0.95) 0%, rgba(235,96,82,0.5) 45%, transparent 72%)",
        }}
        animate={{
          x: [0, -60, 20, 0],
          y: [0, 45, -25, 0],
          scale: [1, 1.08, 0.96, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -top-[8%] -left-[12%] h-[54vw] w-[54vw] min-h-[400px] min-w-[400px] rounded-full opacity-70 blur-[100px] will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(218,112,86,0.9) 0%, rgba(176,72,88,0.45) 48%, transparent 72%)",
        }}
        animate={{
          x: [0, 55, -20, 0],
          y: [0, 65, 15, 0],
          scale: [1, 0.94, 1.06, 1],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-[18%] -right-[8%] h-[62vw] w-[62vw] min-h-[460px] min-w-[460px] rounded-full opacity-80 blur-[105px] will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(232,62,130,0.92) 0%, rgba(168,42,102,0.48) 46%, transparent 74%)",
        }}
        animate={{
          x: [0, -45, 30, 0],
          y: [0, -55, -10, 0],
          scale: [1, 1.1, 0.97, 1],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[4%] left-[8%] h-[42vw] w-[42vw] min-h-[340px] min-w-[340px] rounded-full opacity-55 blur-[95px] will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(168,68,178,0.72) 0%, rgba(108,34,76,0.42) 50%, transparent 75%)",
        }}
        animate={{
          x: [0, 70, -35, 0],
          y: [0, -40, 30, 0],
          scale: [1, 1.06, 0.92, 1],
        }}
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Interactive Pointer-Follow Glass Sheen */}
      <motion.div
        className="hidden sm:block absolute h-[480px] w-[480px] rounded-full opacity-35 blur-[80px] will-change-transform"
        style={{
          x: smoothX,
          y: smoothY,
          background:
            "radial-gradient(circle, rgba(255,232,214,0.65) 0%, rgba(251,146,120,0.22) 45%, transparent 72%)",
        }}
      />

      {/* Soft diagonal glass refraction sheen */}
      <motion.div
        className="absolute -inset-x-1/2 -top-1/2 h-[200%] w-[200%] opacity-[0.08]"
        style={{
          background:
            "linear-gradient(120deg, transparent 35%, rgba(255,255,255,0.85) 48%, rgba(255,220,200,0.45) 52%, transparent 65%)",
        }}
        animate={{ x: ["-18%", "18%", "-18%"] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}
