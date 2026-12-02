import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Gowun_Batang,
  Marcellus,
  Noto_Sans_KR,
} from "next/font/google";
import "./globals.css";
import { Splash } from "@/components/splash";
import { SPLASH_BOOT } from "@/components/splash-boot";

const noto = Noto_Sans_KR({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-noto-sans-kr",
  display: "swap",
  preload: false,
});
const gowun = Gowun_Batang({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-gowun-batang",
  display: "swap",
  preload: false,
});
const marcellus = Marcellus({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-marcellus",
  display: "swap",
});
const cormorant = Cormorant_Garamond({
  weight: ["400", "500"],
  style: ["italic"],
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://gateausalon.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "갸또살롱 · 이번 겨울, 파티시에의 손끝에서",
    template: "%s · 갸또살롱",
  },
  description:
    "검증된 파티시에의 노엘 2026 크리스마스 케이크를 모았어요. 여기서 바로 예약을 신청하면 파티세리가 직접 연락드려요.",
  openGraph: {
    siteName: "GÂTEAU SALON",
    locale: "ko_KR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#FBF8F3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      suppressHydrationWarning
      lang="ko"
      className={`${noto.variable} ${gowun.variable} ${marcellus.variable} ${cormorant.variable}`}
    >
      <body className="bg-ivory text-cacao antialiased">
        <script dangerouslySetInnerHTML={{ __html: SPLASH_BOOT }} />
        <Splash />
        <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-ivory">
          {children}
        </div>
      </body>
    </html>
  );
}
