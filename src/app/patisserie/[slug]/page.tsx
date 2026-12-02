import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackHeader } from "@/components/brand";
import { CakeGrid } from "@/components/cake";
import { SiteFooter } from "@/components/footer";
import { PageSkeleton } from "@/components/skeleton";
import { getPatisserie, getPatisserieSlugs } from "@/lib/data";
import { photoUrl } from "@/lib/photo";

export async function generateStaticParams() {
  const slugs = await getPatisserieSlugs();
  return (slugs.length ? slugs : ["__placeholder__"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/patisserie/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPatisserie(slug);
  if (!p) return { title: "찾을 수 없는 파티세리" };
  return { title: p.name_ko, description: p.intro?.slice(0, 80) ?? `${p.region} ${p.area ?? ""} 파티세리` };
}

export default function PatisseriePage({ params }: PageProps<"/patisserie/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PatisserieDetail params={params} />
    </Suspense>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[72px_1fr] gap-3 py-2.5 text-[14px]">
      <dt className="text-mute">{label}</dt>
      <dd className="whitespace-pre-line leading-relaxed">{children}</dd>
    </div>
  );
}

async function PatisserieDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPatisserie(slug);
  if (!p) notFound();
  const img = p.photo_allowed ? photoUrl(p.photo_path) : null;
  const handle = p.instagram?.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "");

  return (
    <>
      <BackHeader title="PATISSERIE" backHref="/noel-2026" />
      <main className="px-5">
        {img && (
          <div className="relative -mx-5 aspect-[4/3] bg-plate">
            <Image src={img} alt={p.name_ko} fill sizes="480px" className="object-cover" priority />
          </div>
        )}
        <section className="pb-6 pt-6">
          <p className="eyebrow">{[p.region, p.area].filter(Boolean).join(" · ")}</p>
          <h1 className="mt-2 font-title text-[24px] font-bold">{p.name_ko}</h1>
          {p.name_en && <p className="mt-1 font-display text-[12px] tracking-[0.12em] text-mute">{p.name_en}</p>}
          {p.intro && <p className="mt-4 whitespace-pre-line text-[14px] leading-[1.75]">{p.intro}</p>}
        </section>

        <dl className="border-t border-line py-3">
          {p.category && <Row label="분류">{p.category}</Row>}
          {p.address && <Row label="주소">{p.address}</Row>}
          {p.business_hours && <Row label="영업시간">{p.business_hours}</Row>}
          {p.parking && <Row label="주차">{p.parking}</Row>}
          {handle && (
            <Row label="인스타그램">
              <a href={`https://instagram.com/${handle}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                @{handle}
              </a>
            </Row>
          )}
        </dl>

        {p.patissiers.length > 0 && (
          <section className="border-t border-line py-6">
            <h2 className="eyebrow mb-3">PATISSIER</h2>
            <div className="flex flex-col gap-2">
              {p.patissiers.map((c) => (
                <Link key={c.slug} href={`/patissier/${c.slug}`} className="flex items-center justify-between border border-line bg-plate px-4 py-4">
                  <span>
                    <span className="block font-title text-[16px] font-bold">{c.name_ko}</span>
                    <span className="mt-0.5 block text-[12px] text-mute">{[c.role, c.name_en].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span aria-hidden className="text-mute">→</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="border-t border-line py-6">
          <h2 className="eyebrow mb-4">NOËL 2026</h2>
          {p.cakes.length ? <CakeGrid cakes={p.cakes} /> : <p className="text-[14px] text-mute">케이크를 준비하고 있어요.</p>}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
