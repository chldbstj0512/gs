import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackHeader } from "@/components/brand";
import { CakePhoto, StatusLine } from "@/components/cake";
import { SiteFooter } from "@/components/footer";
import { ShareButton } from "@/components/share-button";
import { PageSkeleton } from "@/components/skeleton";
import { catalogNo, getCake, getCakeSlugs, won } from "@/lib/data";
import { photoUrl } from "@/lib/photo";

export async function generateStaticParams() {
  const slugs = await getCakeSlugs();
  return (slugs.length ? slugs : ["__placeholder__"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/noel-2026/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cake = await getCake(slug);
  if (!cake) return { title: "찾을 수 없는 케이크" };
  const title = `${cake.name_ko} · ${cake.patisserie?.name_ko}`;
  const description = cake.description?.slice(0, 80) ?? "파티시에의 크리스마스 케이크";
  const img = cake.photo_allowed ? photoUrl(cake.photo_path) : null;
  return {
    title,
    description,
    openGraph: { title, description, url: `/noel-2026/${slug}`, images: img ? [img] : undefined },
  };
}

export default function CakePage({ params }: PageProps<"/noel-2026/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CakeDetail params={params} />
    </Suspense>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-6">
      <h2 className="eyebrow mb-3">{label}</h2>
      {children}
    </section>
  );
}

async function CakeDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cake = await getCake(slug);
  if (!cake) notFound();
  const closed = cake.status === "closed";
  const p = cake.patisserie!;

  return (
    <>
      <BackHeader title="NOËL 2026" backHref="/noel-2026" tone="plate" />
      <CakePhoto cake={cake} sizes="480px" priority dim={closed} />
      <main className="px-5 pb-32">
        <div className="pb-6 pt-6">
          <p className="eyebrow">
            {catalogNo(cake.catalog_no)} · {p.name_ko}
          </p>
          <h1 className="mt-2 font-title text-[24px] font-bold leading-snug">{cake.name_ko}</h1>
          {cake.name_fr && <p className="mt-1 font-french text-[16px] italic text-mute">{cake.name_fr}</p>}
          <div className="mt-3">
            <StatusLine status={cake.status} checkedAt={cake.checked_at} size="md" />
          </div>
        </div>

        {(cake.description || cake.composition) && (
          <Section label="ABOUT THE CAKE">
            {cake.description && (
              <p className="whitespace-pre-line text-[14px] leading-[1.75]">{cake.description}</p>
            )}
            {cake.composition && (
              <p className="mt-3 whitespace-pre-line text-[13px] leading-relaxed text-mute">{cake.composition}</p>
            )}
          </Section>
        )}

        {cake.cake_sizes.length > 0 && (
          <Section label="SIZE">
            <ul className="flex flex-col gap-3">
              {cake.cake_sizes.map((s) => (
                <li key={s.id} className="flex items-center justify-between text-[14px]">
                  <span className="flex items-center gap-2">
                    <span className={s.is_available ? "" : "text-disabled line-through"}>{s.label}</span>
                    {s.servings && (
                      <span className="rounded-full bg-creme px-2 py-0.5 text-[11px] text-mute">{s.servings}</span>
                    )}
                  </span>
                  <span className={s.is_available ? "font-medium" : "text-disabled"}>
                    {s.is_available ? won(s.price) : "마감"}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section label="PICKUP">
          <p className="text-[14px] leading-relaxed">
            {p.name_ko}
            {p.area ? ` · ${p.region} ${p.area}` : ` · ${p.region}`}
          </p>
          <p className="mt-1 text-[13px] text-mute">매장에서 직접 픽업해요. 날짜와 시간은 신청서에서 골라요.</p>
          {cake.storage_note && (
            <p className="mt-2 whitespace-pre-line text-[13px] text-mute">{cake.storage_note}</p>
          )}
        </Section>

        <Section label="PATISSERIE">
          <Link href={`/patisserie/${p.slug}`} className="flex items-center justify-between border border-line bg-plate px-4 py-4">
            <span>
              <span className="block font-title text-[16px] font-bold">{p.name_ko}</span>
              <span className="mt-0.5 block text-[12px] text-mute">
                {[p.region, p.area, p.category].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span aria-hidden className="text-mute">→</span>
          </Link>
        </Section>

        {cake.patissier && (
          <Section label="PATISSIER">
            <Link
              href={`/patissier/${cake.patissier.slug}`}
              className="flex items-center justify-between border border-line bg-plate px-4 py-4"
            >
              <span>
                <span className="block font-title text-[16px] font-bold">{cake.patissier.name_ko}</span>
                {cake.patissier.name_en && (
                  <span className="mt-0.5 block font-display text-[11px] tracking-[0.1em] text-mute">
                    {cake.patissier.name_en}
                  </span>
                )}
              </span>
              <span aria-hidden className="text-mute">→</span>
            </Link>
          </Section>
        )}
      </main>
      <SiteFooter />

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] border-t border-line bg-ivory/95 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="flex gap-2">
          <ShareButton title={`${cake.name_ko} · ${p.name_ko}`} path={`/noel-2026/${cake.slug}`} />
          {closed ? (
            <span className="flex h-12 flex-1 items-center justify-center rounded-[4px] bg-disabled text-[15px] text-ivory">
              이번 시즌 마감
            </span>
          ) : (
            <Link
              href={`/noel-2026/${cake.slug}/reserve`}
              className="flex h-12 flex-1 items-center justify-center rounded-[4px] bg-bordeaux text-[15px] font-medium text-ivory"
            >
              예약하기
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
