import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "./supabase";

export const SEASON = "noel-2026";

export type CakeStatus = "open" | "closing" | "closed";

export type CakeSize = {
  id: number;
  label: string;
  servings: string | null;
  price: number;
  is_available: boolean;
  sort_order: number;
};

export type PatisserieRef = {
  slug: string;
  name_ko: string;
  name_en: string | null;
  region: string;
  area: string | null;
  category: string | null;
};

export type PatissierRef = {
  slug: string;
  name_ko: string;
  name_en: string | null;
};

export type CakeSummary = {
  id: number;
  slug: string;
  catalog_no: number;
  name_ko: string;
  name_fr: string | null;
  photo_path: string | null;
  photo_allowed: boolean;
  status: CakeStatus;
  checked_at: string | null;
  sort_order: number;
  patisserie: PatisserieRef | null;
  cake_sizes: Pick<CakeSize, "price" | "is_available">[];
};

export type CakeDetail = Omit<CakeSummary, "cake_sizes"> & {
  description: string | null;
  composition: string | null;
  storage_note: string | null;
  patissier: (PatissierRef & { careers_headline?: string | null }) | null;
  cake_sizes: CakeSize[];
};

export type PickupSlot = {
  id: number;
  pickup_date: string;
  pickup_time: string;
  is_open: boolean;
};

const SUMMARY_SELECT = `id, slug, catalog_no, name_ko, name_fr, photo_path, photo_allowed, status, checked_at, sort_order,
  patisserie:patisseries(slug, name_ko, name_en, region, area, category),
  cake_sizes(price, is_available)`;

const STATUS_ORDER: Record<CakeStatus, number> = { closing: 0, open: 1, closed: 2 };

function sortCakes<T extends CakeSummary>(cakes: T[]) {
  return [...cakes].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      a.sort_order - b.sort_order ||
      a.catalog_no - b.catalog_no,
  );
}

/** 홈 목록: 공개된 케이크 (공개된 파티세리 것만) */
export async function getCakes(): Promise<CakeSummary[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("cakes");
  const { data, error } = await publicClient()
    .from("cakes")
    .select(SUMMARY_SELECT)
    .eq("season", SEASON)
    .eq("is_published", true);
  if (error) throw error;
  const rows = (data ?? []) as unknown as CakeSummary[];
  return sortCakes(rows.filter((c) => c.patisserie));
}

export async function getCake(slug: string): Promise<CakeDetail | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("cakes", `cake:${slug}`);
  const { data, error } = await publicClient()
    .from("cakes")
    .select(
      `id, slug, catalog_no, name_ko, name_fr, description, composition, storage_note, photo_path, photo_allowed,
       status, checked_at, sort_order,
       patisserie:patisseries(slug, name_ko, name_en, region, area, category),
       patissier:patissiers(slug, name_ko, name_en),
       cake_sizes(id, label, servings, price, is_available, sort_order)`,
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  const cake = data as unknown as CakeDetail | null;
  if (!cake || !cake.patisserie) return null;
  cake.cake_sizes = [...cake.cake_sizes].sort((a, b) => a.sort_order - b.sort_order);
  return cake;
}

export async function getCakeSlugs(): Promise<string[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const { data } = await publicClient()
    .from("cakes")
    .select("slug")
    .eq("season", SEASON)
    .eq("is_published", true);
  return (data ?? []).map((r) => r.slug as string);
}

export type PatisserieDetail = PatisserieRef & {
  intro: string | null;
  address: string | null;
  parking: string | null;
  business_hours: string | null;
  instagram: string | null;
  photo_path: string | null;
  photo_allowed: boolean;
  patissiers: (PatissierRef & { role: string | null })[];
  cakes: CakeSummary[];
};

export async function getPatisserie(slug: string): Promise<PatisserieDetail | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("patisseries", `patisserie:${slug}`);
  const db = publicClient();
  const { data, error } = await db
    .from("patisseries")
    .select(
      `id, slug, name_ko, name_en, region, area, category, intro, address, parking, business_hours, instagram, photo_path, photo_allowed,
       patisserie_patissiers(role, patissier:patissiers(slug, name_ko, name_en))`,
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: cakes } = await db
    .from("cakes")
    .select(SUMMARY_SELECT)
    .eq("season", SEASON)
    .eq("is_published", true)
    .eq("patisserie_id", data.id);
  type Link = { role: string | null; patissier: PatissierRef | null };
  const links = (data.patisserie_patissiers ?? []) as unknown as Link[];
  return {
    ...(data as unknown as PatisserieDetail),
    patissiers: links
      .filter((l) => l.patissier)
      .map((l) => ({ ...(l.patissier as PatissierRef), role: l.role })),
    cakes: sortCakes((cakes ?? []) as unknown as CakeSummary[]),
  };
}

export async function getPatisserieSlugs(): Promise<string[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const { data } = await publicClient()
    .from("patisseries")
    .select("slug")
    .eq("is_published", true);
  return (data ?? []).map((r) => r.slug as string);
}

export type PatissierDetail = PatissierRef & {
  photo_path: string | null;
  photo_allowed: boolean;
  career_public: boolean;
  careers: { id: number; body: string; sort_order: number }[];
  patisseries: (Pick<PatisserieRef, "slug" | "name_ko" | "name_en"> & { role: string | null })[];
  cakes: CakeSummary[];
};

export async function getPatissier(slug: string): Promise<PatissierDetail | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("patissiers", `patissier:${slug}`);
  const db = publicClient();
  const { data, error } = await db
    .from("patissiers")
    .select(
      `id, slug, name_ko, name_en, photo_path, photo_allowed, career_public,
       patissier_careers(id, body, sort_order),
       patisserie_patissiers(role, patisserie:patisseries(slug, name_ko, name_en))`,
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: cakes } = await db
    .from("cakes")
    .select(SUMMARY_SELECT)
    .eq("season", SEASON)
    .eq("is_published", true)
    .eq("patissier_id", data.id);
  type Link = { role: string | null; patisserie: Pick<PatisserieRef, "slug" | "name_ko" | "name_en"> | null };
  const links = (data.patisserie_patissiers ?? []) as unknown as Link[];
  const careers = ((data.patissier_careers ?? []) as PatissierDetail["careers"]).sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  return {
    ...(data as unknown as PatissierDetail),
    careers: data.career_public ? careers : [],
    patisseries: links
      .filter((l) => l.patisserie)
      .map((l) => ({ ...(l.patisserie as PatissierDetail["patisseries"][number]), role: l.role })),
    cakes: sortCakes((cakes ?? []) as unknown as CakeSummary[]),
  };
}

export async function getPatissierSlugs(): Promise<string[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const { data } = await publicClient()
    .from("patissiers")
    .select("slug")
    .eq("is_published", true);
  return (data ?? []).map((r) => r.slug as string);
}

/** 신청서용: 매 요청마다 새로 읽음 (캐시 안 함) */
export async function getReservableCake(slug: string) {
  const db = publicClient();
  const { data: cake } = await db
    .from("cakes")
    .select(
      `id, slug, name_ko, name_fr, photo_path, photo_allowed, status, patisserie_id,
       patisserie:patisseries(slug, name_ko, region, area),
       cake_sizes(id, label, servings, price, is_available, sort_order)`,
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (!cake || !cake.patisserie) return null;
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  const { data: slots } = await db
    .from("pickup_slots")
    .select("id, pickup_date, pickup_time, is_open")
    .eq("patisserie_id", cake.patisserie_id)
    .gte("pickup_date", today)
    .order("pickup_date")
    .order("pickup_time");
  return {
    cake: {
      ...(cake as unknown as {
        id: number;
        slug: string;
        name_ko: string;
        name_fr: string | null;
        photo_path: string | null;
        photo_allowed: boolean;
        status: CakeStatus;
        patisserie: Pick<PatisserieRef, "slug" | "name_ko" | "region" | "area">;
        cake_sizes: CakeSize[];
      }),
    },
    slots: (slots ?? []) as PickupSlot[],
  };
}

export { minPrice, won, catalogNo, shortDate } from "./format";
