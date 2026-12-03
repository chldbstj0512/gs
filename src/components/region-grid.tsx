"use client";

import { useState } from "react";
import type { CakeSummary } from "@/lib/data";
import { CakeGrid } from "./cake";

const REGIONS = ["전체", "서울", "수원", "대구", "부산", "대전"] as const;
const REGION_EN: Record<(typeof REGIONS)[number], string> = {
  전체: "ALL",
  서울: "SEOUL",
  수원: "SUWON",
  대구: "DAEGU",
  부산: "BUSAN",
  대전: "DAEJEON",
};

export function RegionGrid({ cakes, checkedLabel }: { cakes: CakeSummary[]; checkedLabel: string | null }) {
  const [region, setRegion] = useState<(typeof REGIONS)[number]>("전체");
  const visible = region === "전체" ? cakes : cakes.filter((c) => c.patisserie?.region === region);
  const open = visible.filter((c) => c.status !== "closed");
  const closed = visible.filter((c) => c.status === "closed");

  return (
    <>
      <div role="tablist" aria-label="지역" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {REGIONS.map((r) => {
          const on = r === region;
          return (
            <button
              key={r}
              role="tab"
              aria-selected={on}
              aria-label={r}
              onClick={() => setRegion(r)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 font-display text-[11px] tracking-[0.14em] transition-colors ${
                on ? "border-cacao bg-cacao text-ivory" : "border-line bg-ivory text-cacao"
              }`}
            >
              {REGION_EN[r]}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="py-16 text-center text-[14px] leading-relaxed text-mute">
          {region === "전체" ? "케이크를 준비하고 있어요." : `${region} 지역 케이크를 준비하고 있어요.`}
          <br />곧 소개해 드릴게요.
        </p>
      ) : (
        <>
          {open.length > 0 && (
            <section className="mt-7">
              <h2 className="mb-4 flex items-baseline justify-between text-[13px]">
                <span className="font-medium">예약 신청 가능 {open.length}</span>
                {checkedLabel && <span className="text-[12px] text-mute">{checkedLabel} 확인</span>}
              </h2>
              <CakeGrid cakes={open} priorityCount={4} />
            </section>
          )}
          {closed.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-4 text-[13px] font-medium text-mute">이번 시즌 마감 {closed.length}</h2>
              <CakeGrid cakes={closed} />
            </section>
          )}
        </>
      )}
    </>
  );
}
