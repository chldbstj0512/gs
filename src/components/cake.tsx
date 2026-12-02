import Image from "next/image";
import Link from "next/link";
import { photoUrl } from "@/lib/photo";
import type { CakeStatus, CakeSummary } from "@/lib/data";
import { catalogNo, minPrice, shortDate, won } from "@/lib/format";

export const STATUS_LABEL: Record<CakeStatus, string> = {
  open: "예약 신청 가능",
  closing: "예약 신청 가능 · 마감 임박",
  closed: "이번 시즌 마감",
};

export function StatusLine({
  status,
  checkedAt,
  size = "sm",
}: {
  status: CakeStatus;
  checkedAt?: string | null;
  size?: "sm" | "md";
}) {
  const closed = status === "closed";
  return (
    <span className={`flex items-center gap-1.5 ${size === "md" ? "text-[13px]" : "text-[11px]"}`}>
      <span
        aria-hidden
        className={`inline-block h-[7px] w-[7px] rounded-full ${closed ? "bg-disabled" : "bg-bordeaux"}`}
      />
      <span className={size === "md" ? "font-medium text-cacao" : "text-mute"}>
        {STATUS_LABEL[status]}
      </span>
      {checkedAt && size === "md" && (
        <span className="text-[12px] text-mute">· {shortDate(checkedAt)} 확인</span>
      )}
    </span>
  );
}

/** 정사각형 Plate White 칸 가운데 디저트 (누끼 사진은 58% 크기로 미리 맞춰 올림). 사진이 없으면 텍스트 카드 */
export function CakePhoto({
  cake,
  sizes,
  priority,
  dim,
}: {
  cake: Pick<CakeSummary, "name_ko" | "name_fr" | "photo_path" | "photo_allowed">;
  sizes: string;
  priority?: boolean;
  dim?: boolean;
}) {
  const src = cake.photo_allowed ? photoUrl(cake.photo_path) : null;
  if (src) {
    return (
      <div className={`relative aspect-square w-full bg-plate ${dim ? "opacity-60" : ""}`}>
        <Image
          src={src}
          alt={cake.name_ko}
          fill
          sizes={sizes}
          priority={priority}
          className="object-contain"
        />
      </div>
    );
  }
  return (
    <div className="flex aspect-square w-full flex-col items-center justify-center gap-1 border border-line bg-plate px-3 text-center">
      <span className={`font-title text-[17px] font-bold ${dim ? "text-disabled" : ""}`}>
        {cake.name_ko}
      </span>
      {cake.name_fr && (
        <span className="font-french text-[13px] italic text-mute">{cake.name_fr}</span>
      )}
    </div>
  );
}

export function CakeCard({ cake, priority }: { cake: CakeSummary; priority?: boolean }) {
  const closed = cake.status === "closed";
  const price = minPrice(cake.cake_sizes);
  return (
    <Link
      href={`/noel-2026/${cake.slug}`}
      className={`flex flex-col gap-[5px] ${closed ? "opacity-75" : ""}`}
    >
      <CakePhoto cake={cake} sizes="(max-width: 480px) 50vw, 220px" priority={priority} dim={closed} />
      <span className="mt-1.5 font-display text-[10px] tracking-[0.1em] text-mute">
        {catalogNo(cake.catalog_no)}
      </span>
      <span className={`font-title text-[15px] font-bold leading-snug ${closed ? "text-mute" : ""}`}>
        {cake.name_ko}
      </span>
      {cake.name_fr && (
        <span className="font-french text-[13px] italic text-mute">{cake.name_fr}</span>
      )}
      {cake.patisserie && (
        <span className="text-[11px] text-mute">
          {cake.patisserie.name_ko} · {cake.patisserie.region}
        </span>
      )}
      {price !== null && (
        <span className={`text-[13px] font-medium ${closed ? "text-mute" : ""}`}>{won(price)}~</span>
      )}
      <StatusLine status={cake.status} />
    </Link>
  );
}

export function CakeGrid({ cakes, priorityCount = 0 }: { cakes: CakeSummary[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-7">
      {cakes.map((c, i) => (
        <CakeCard key={c.id} cake={c} priority={i < priorityCount} />
      ))}
    </div>
  );
}
