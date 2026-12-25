"use client";

import React, { useEffect, useState } from "react";

export function TwilightBackdrop() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      const nx = (event.clientX / window.innerWidth - 0.5) * 16;
      const ny = (event.clientY / window.innerHeight - 0.5) * 16;
      setOffset({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      <div
        className="absolute inset-0 opacity-[0.16] transition-transform duration-300 ease-out"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          transform: `translate3d(${offset.x * 0.5}px, ${offset.y * 0.5}px, 0)`,
        }}
      />
      <div
        className="aurora-a absolute -top-32 -left-24 w-[540px] h-[540px] rounded-full blur-[120px] opacity-30"
        style={{
          background: "radial-gradient(circle, #2563EB 0%, transparent 70%)",
        }}
      />
      <div
        className="aurora-b absolute top-1/4 -right-24 w-[500px] h-[500px] rounded-full blur-[120px] opacity-25"
        style={{
          background: "radial-gradient(circle, #10B981 0%, transparent 70%)",
        }}
      />
      <div
        className="aurora-c absolute bottom-0 left-1/3 w-[440px] h-[440px] rounded-full blur-[130px] opacity-20"
        style={{
          background: "radial-gradient(circle, #F59E0B 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at top, transparent 0%, rgba(11,18,36,0.55) 75%, #0B1224 100%)",
        }}
      />
    </div>
  );
}
