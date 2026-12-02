import Link from "next/link";
import { G3Symbol } from "./brand";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line px-5 pb-12 pt-8 text-[12px] leading-relaxed text-mute">
      <div className="mb-3 flex items-center gap-2 text-cacao">
        <G3Symbol size={18} />
        <span className="font-display text-[12px] tracking-[0.1em]">GÂTEAU SALON</span>
      </div>
      <p>입점과 노출 순서는 광고비로 바뀌지 않아요.</p>
      <p>갸또살롱은 예약 신청을 파티세리에 전달해 드려요. 결제와 예약 확정은 각 파티세리에서 진행해요.</p>
      <p className="mt-3">
        <Link href="/privacy" className="underline underline-offset-2">
          개인정보처리방침
        </Link>
      </p>
    </footer>
  );
}
