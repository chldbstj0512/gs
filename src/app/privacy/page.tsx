import type { Metadata } from "next";
import { BackHeader } from "@/components/brand";
import { SiteFooter } from "@/components/footer";

export const metadata: Metadata = { title: "개인정보처리방침" };

const CONTACT = "chldbstj0512@gmail.com";

function H({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mt-9 scroll-mt-16 text-[15px] font-bold">
      {children}
    </h2>
  );
}

function T({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="mt-3 border-t border-line text-[13px]">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[88px_1fr] gap-3 border-b border-line py-2.5">
          <dt className="text-mute">{k}</dt>
          <dd className="leading-relaxed">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Privacy() {
  return (
    <>
      <BackHeader title="PRIVACY" backHref="/noel-2026" />
      <main className="px-5 pb-6 text-[14px] leading-[1.75]">
        <h1 className="mt-4 font-title text-[22px] font-bold">개인정보처리방침</h1>
        <p className="mt-1 text-[12px] text-mute">시행일 2026년 12월 3일</p>
        <p className="mt-5">
          갸또살롱(이하 &lsquo;서비스&rsquo;)은 크리스마스 케이크 예약 신청을 파티세리에 전달하기 위해 꼭 필요한 정보만 받아요.
          회원가입은 없고, 결제 정보는 받지 않아요.
        </p>

        <H id="collect">1. 수집·이용하는 개인정보 (필수)</H>
        <T
          rows={[
            ["항목", "성함, 연락처(휴대폰 번호)"],
            ["목적", "예약 신청 접수, 파티세리 전달, 예약 가능 여부 문자 안내"],
            ["보유 기간", "픽업일로부터 30일이 지나면 지체 없이 파기해요"],
          ]}
        />
        <p className="mt-3 text-[13px] text-mute">
          동의하지 않으실 수 있지만, 동의하지 않으면 예약 신청을 할 수 없어요. 신청 오남용을 막기 위해 접속 IP를
          되돌릴 수 없는 값으로 바꿔 함께 보관해요.
        </p>

        <H id="third-party">2. 개인정보 제3자 제공 (필수)</H>
        <T
          rows={[
            ["제공받는 자", "신청하신 케이크의 파티세리"],
            ["항목", "성함, 연락처, 케이크·사이즈·수량, 픽업 날짜·시간"],
            ["목적", "예약 가능 여부 확인, 예약 확정과 결제 안내, 픽업"],
            ["보유 기간", "해당 예약의 픽업이 끝날 때까지 (관계 법령에 따른 보관은 예외)"],
          ]}
        />
        <p className="mt-3 text-[13px] text-mute">동의하지 않으면 파티세리에 신청을 전달할 수 없어 예약 신청을 할 수 없어요.</p>

        <H id="marketing">3. 혜택 알림 (선택)</H>
        <T
          rows={[
            ["항목", "연락처(휴대폰 번호)"],
            ["목적", "새 시즌 케이크 오픈, 이벤트 소식 문자 안내"],
            ["보유 기간", "동의를 철회하실 때까지"],
          ]}
        />
        <p className="mt-3 text-[13px] text-mute">동의하지 않아도 예약 신청은 그대로 할 수 있어요.</p>

        <H>4. 처리 위탁</H>
        <T
          rows={[
            ["Supabase", "신청 정보 저장 (서버 위치: 대한민국 서울)"],
            ["Vercel", "웹사이트 운영 (서버 위치: 대한민국 서울)"],
            ["Resend", "운영자에게 신청 알림 메일 발송"],
          ]}
        />

        <H>5. 파기</H>
        <p className="mt-2">
          보유 기간이 지난 정보는 매일 자동으로 삭제해요. 운영자가 확인용으로 받은 알림 메일도 같은 기간이 지나면 삭제해요.
        </p>

        <H>6. 정보주체의 권리</H>
        <p className="mt-2">
          언제든 내 정보의 열람, 정정, 삭제, 처리 정지, 혜택 알림 동의 철회를 요청하실 수 있어요. 아래 메일로 연락해
          주시면 지체 없이 처리해 드려요.
        </p>

        <H>7. 개인정보 보호책임자</H>
        <T rows={[["담당", "갸또살롱 운영자"], ["메일", CONTACT]]} />

        <p className="mt-8 text-[12px] text-mute">이 방침이 바뀌면 시행 7일 전에 이 페이지에서 알려 드려요.</p>
      </main>
      <SiteFooter />
    </>
  );
}
