import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BackHeader } from "@/components/brand";
import { ReserveFlow } from "@/components/reserve-flow";
import { PageSkeleton } from "@/components/skeleton";
import { getReservableCake } from "@/lib/data";

export const metadata: Metadata = { title: "예약 신청", robots: { index: false } };

export default function ReservePage({ params }: PageProps<"/noel-2026/[slug]/reserve">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Reserve params={params} />
    </Suspense>
  );
}

async function Reserve({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const data = await getReservableCake(slug);
  if (!data) notFound();
  if (data.cake.status === "closed") {
    return (
      <>
        <BackHeader title="RÉSERVATION" backHref={`/noel-2026/${slug}`} />
        <main className="px-5 py-20 text-center">
          <h1 className="font-title text-[20px] font-bold">이번 시즌 신청이 마감됐어요</h1>
          <p className="mt-2 text-[14px] text-mute">다른 케이크를 둘러봐 주세요.</p>
        </main>
      </>
    );
  }
  return <ReserveFlow cake={data.cake} slots={data.slots} />;
}
