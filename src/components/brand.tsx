import Link from "next/link";

/** 크림 결 심볼 G3 (확정 로고). 선 굵기는 크기에 비례: 32px 이하 소형판 4.5%, 그 이상 1.3%의 지름 */
const G3_PATH =
  "M100 100C101 70 127.2 44.3 159.9 53.2C168.6 55.6 171.4 84.8 164 92.1M100 100C121.9 79.5 158.6 79.8 175.4 109.3C179.9 117.1 161.2 139.8 150.8 139.7M100 100C130 101 155.7 127.2 146.8 159.9C144.4 168.6 115.2 171.4 107.9 164M100 100C120.5 121.9 120.2 158.6 90.7 175.4C82.9 179.9 60.2 161.2 60.3 150.8M100 100C99 130 72.8 155.7 40.1 146.8C31.4 144.4 28.6 115.2 36 107.9M100 100C78.1 120.5 41.4 120.2 24.6 90.7C20.1 82.9 38.8 60.2 49.2 60.3M100 100C70 99 44.3 72.8 53.2 40.1C55.6 31.4 84.8 28.6 92.1 36M100 100C79.5 78.1 79.8 41.4 109.3 24.6C117.1 20.1 139.8 38.8 139.7 49.2";

export function G3Symbol({
  size = 26,
  color = "currentColor",
  className,
}: {
  size?: number;
  color?: string;
  className?: string;
}) {
  // viewBox(200) 단위: 소형판 9(=4.5%), 큰 심볼은 피그마 스플래시 기준 88px에서 약 2px
  const strokeWidth = size <= 32 ? 9 : 4.8;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d={G3_PATH}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display tracking-[0.1em] ${className}`}>GÂTEAU SALON</span>
  );
}

export function SiteHeader() {
  return (
    <header className="flex items-center gap-2.5 px-5 py-4">
      <Link href="/noel-2026" className="flex items-center gap-2.5" aria-label="갸또살롱 홈">
        <G3Symbol size={26} />
        <Wordmark className="text-[15px]" />
      </Link>
    </header>
  );
}

export function BackHeader({
  title,
  backHref,
  right,
  tone = "ivory",
}: {
  title?: string;
  backHref: string;
  right?: React.ReactNode;
  tone?: "ivory" | "plate";
}) {
  return (
    <header
      className={`sticky top-0 z-20 grid grid-cols-[40px_1fr_40px] items-center px-3 py-2.5 ${
        tone === "plate" ? "bg-plate" : "bg-ivory"
      }`}
    >
      <Link
        href={backHref}
        aria-label="뒤로"
        className="flex h-10 w-10 items-center justify-center text-xl"
      >
        ←
      </Link>
      <span className="text-center font-display text-[12px] tracking-[0.16em] text-mute">
        {title}
      </span>
      <span className="flex justify-end">{right}</span>
    </header>
  );
}
