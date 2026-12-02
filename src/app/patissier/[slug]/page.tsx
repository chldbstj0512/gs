import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackHeader } from "@/components/brand";
import { CakeGrid } from "@/components/cake";
import { SiteFooter } from "@/components/footer";
import { PageSkeleton } from "@/components/skeleton";
import { getPatissier, getPatissierSlugs } from "@/lib/data";
import { photoUrl } from "@/lib/photo";

export async function generateStaticParams() {
  const slugs = await getPatissierSlugs();
  return (slugs.length ? slugs : ["__placeholder__"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/patissier/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getPatissier(slug);
  if (!c) return { title: "찾을 수 없는 파티시에" };
  return { title: `파티시에 ${c.name_ko}` };
}

export default function PatissierPage({ params }: PageProps<"/patissier/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PatissierDetail params={params} />
    </Suspense>
  );
}

async function PatissierDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getPatissier(slug);
  if (!c) notFound();
  const img = c.photo_allowed ? photoUrl(c.photo_path) : null;

  return (
    <>
      <BackHeader title="PATISSIER" backHref="/noel-2026" />
      <main className="px-5">
        <section className="flex items-center gap-4 pb-6 pt-6">
          {img && (
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-plate">
              <Image src={img} alt={c.name_ko} fill sizes="80px" className="object-cover" />
            </div>
          )}
          <div>
            <p className="eyebrow">PATISSIER</p>
            <h1 className="mt-1 font-title text-[24px] font-bold">{c.name_ko}</h1>
            {c.name_en && <p className="mt-0.5 font-display text-[12px] tracking-[0.12em] text-mute">{c.name_en}</p>}
          </div>
        </section>

        {c.careers.length > 0 && (
          <section className="border-t border-line py-6">
            <h2 className="eyebrow mb-3">CAREER</h2>
            <ul className="flex flex-col gap-2 text-[14px] leading-relaxed">
              {c.careers.map((k) => (
                <li key={k.id} className="flex gap-2">
                  <span aria-hidden className="text-gilt">·</span>
                  <span>{k.body}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {c.patisseries.length > 0 && (
          <section className="border-t border-line py-6">
            <h2 className="eyebrow mb-3">PATISSERIE</h2>
            <div className="flex flex-col gap-2">
              {c.patisseries.map((p) => (
                <Link key={p.slug} href={`/patisserie/${p.slug}`} className="flex items-center justify-between border border-line bg-plate px-4 py-4">
                  <span>
                    <span className="block font-title text-[16px] font-bold">{p.name_ko}</span>
                    {p.role && <span className="mt-0.5 block text-[12px] text-mute">{p.role}</span>}
                  </span>
                  <span aria-hidden className="text-mute">→</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="border-t border-line py-6">
          <h2 className="eyebrow mb-4">NOËL 2026</h2>
          {c.cakes.length ? <CakeGrid cakes={c.cakes} /> : <p className="text-[14px] text-mute">케이크를 준비하고 있어요.</p>}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
