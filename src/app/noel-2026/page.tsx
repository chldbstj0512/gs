import type { Metadata } from "next";
import { SiteHeader } from "@/components/brand";
import { SiteFooter } from "@/components/footer";
import { RegionGrid } from "@/components/region-grid";
import { getCakes, shortDate } from "@/lib/data";

export const metadata: Metadata = {
  title: { absolute: "갸또살롱 · 모두가 기다려 온, 파티세리의 크리스마스" },
  description: "검증된 파티시에의 크리스마스 케이크를 모아 보고, 예약 신청까지 한 번에.",
  openGraph: {
    title: "모두가 기다려 온, 파티세리의 크리스마스 · 갸또살롱",
    description: "검증된 파티시에의 크리스마스 케이크를 모아 보고, 예약 신청까지 한 번에.",
    url: "/noel-2026",
    siteName: "갸또살롱",
    locale: "ko_KR",
    type: "website",
  },
};

export default async function NoelHome() {
  const cakes = await getCakes();
  const latest = cakes
    .map((c) => c.checked_at)
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);
  return (
    <>
      <SiteHeader />
      <main className="px-5">
        <section className="pb-7 pt-6">
          <p className="eyebrow">THE ART OF NOËL</p>
          <h1 className="mt-3 whitespace-pre-line font-title text-[28px] font-bold leading-[1.35]">
            {"모두가 기다려 온,\n파티세리의 크리스마스"}
          </h1>
        </section>
        <RegionGrid cakes={cakes} checkedLabel={shortDate(latest ?? null)} />
      </main>
      <SiteFooter />
    </>
  );
}
