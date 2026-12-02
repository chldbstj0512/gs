"use client";

import { useEffect, useState } from "react";
import { G3Symbol } from "./brand";

import { SPLASH_KEY as KEY } from "./splash-boot";
// 심볼 1.4s 페이드 → 0.2s 뒤 워드마크 1.0s → 0.8s 유지 → 디졸브 0.6s
const HOLD_UNTIL = 1600 + 800 + 400;
const OUT_MS = 600;

/**
 * 스플래시 (ONBOARD-01): 세션당 1회, 홈(/noel-2026)으로 바로 들어왔을 때만.
 * 딥링크(상세·신청 등)로 들어오면 건너뛰고, 탭하면 바로 넘어가요.
 */
export function Splash() {
  const [phase, setPhase] = useState<"show" | "out" | "hidden">("show");

  useEffect(() => {
    const show = document.documentElement.dataset.splash === "1";
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    if (!show) return; // CSS가 숨김 상태 유지
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t1 = setTimeout(() => setPhase("out"), reduced ? 900 : HOLD_UNTIL);
    return () => clearTimeout(t1);
  }, []);

  useEffect(() => {
    if (phase !== "out") return;
    const t = setTimeout(() => setPhase("hidden"), OUT_MS);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase === "hidden") delete document.documentElement.dataset.splash;
  }, [phase]);

  if (phase === "hidden") return null;
  return (
    <div
      role="presentation"
      onClick={() => setPhase("out")}
      className="splash fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bordeaux text-[#F1E8DA]"
      style={phase === "out" ? { animation: `splash-out ${OUT_MS}ms ease forwards` } : undefined}
    >
      <div style={{ animation: "splash-in 1.4s ease both" }}>
        <G3Symbol size={88} color="#F1E8DA" />
      </div>
      <p
        className="mt-6 text-center font-display text-[15px] tracking-[0.18em]"
        style={{ animation: "splash-in 1s ease 1.6s both" }}
      >
        GÂTEAU SALON
        <span className="mt-1.5 block text-[10px] tracking-[0.32em] opacity-80">CLASSIC</span>
      </p>
    </div>
  );
}
