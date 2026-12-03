import Link from "next/link";
import { G3Symbol } from "./brand";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line px-5 pb-12 pt-8 text-[12px] leading-relaxed text-mute">
      <div className="mb-3 flex items-center gap-2 text-cacao">
        <G3Symbol size={18} />
        <span className="font-display text-[12px] tracking-[0.1em]">GÂTEAU SALON</span>
      </div>
      <p>
        <Link href="/privacy" className="underline underline-offset-2">
          개인정보처리방침
        </Link>
      </p>
    </footer>
  );
}
