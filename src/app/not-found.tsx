import Link from "next/link";
import { SiteHeader } from "@/components/brand";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-col items-center px-5 py-24 text-center">
        <p className="eyebrow">NOT FOUND</p>
        <h1 className="mt-3 font-title text-[20px] font-bold">찾으시는 페이지가 없어요</h1>
        <p className="mt-2 text-[14px] text-mute">공개가 끝났거나 주소가 바뀌었을 수 있어요.</p>
        <Link href="/noel-2026" className="mt-8 rounded-[4px] border border-cacao px-5 py-3 text-[14px]">
          케이크 둘러보기
        </Link>
      </main>
    </>
  );
}
