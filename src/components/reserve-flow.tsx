"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { submitReservation, type ReserveResult } from "@/app/actions";
import type { CakeSize, PickupSlot } from "@/lib/data";
import { BackHeader } from "./brand";
import { CakePhoto } from "./cake";

type Cake = {
  slug: string;
  name_ko: string;
  name_fr: string | null;
  photo_path: string | null;
  photo_allowed: boolean;
  patisserie: { slug: string; name_ko: string; region: string; area: string | null };
  cake_sizes: CakeSize[];
};

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
function dateLabel(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${m}월 ${d}일 (${WEEK[w]})`;
}
/** 받침에 따라 와/과: 재인과, 테스트 파티세리와 (영문 등 한글이 아니면 '와') */
function withWa(name: string) {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  const hasBatchim = code >= 0 && code <= 11171 && code % 28 !== 0;
  return `${name}${hasBatchim ? "과" : "와"}`;
}
const timeLabel = (t: string) => t.slice(0, 5);
function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

export function ReserveFlow({ cake, slots }: { cake: Cake; slots: PickupSlot[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const step = useSearchParams().get("step") === "2" ? 2 : 1;

  const sizes = cake.cake_sizes;
  const firstAvailable = sizes.find((s) => s.is_available)?.id ?? null;
  const [sizeId, setSizeId] = useState<number | null>(sizes.filter((s) => s.is_available).length === 1 ? firstAvailable : null);
  const [quantity, setQuantity] = useState(1);
  const [qtyOpen, setQtyOpen] = useState(false);
  const [slotId, setSlotId] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consents, setConsents] = useState({ collect: false, third: false, marketing: false });
  const [consentOpen, setConsentOpen] = useState(false);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [done, setDone] = useState<Extract<ReserveResult, { ok: true }> | null>(null);
  const [pending, startTransition] = useTransition();

  const size = sizes.find((s) => s.id === sizeId) ?? null;
  const slot = slots.find((s) => s.id === slotId) ?? null;
  const step1Ready = !!size && !!slot;

  // 1단계 선택 없이 ?step=2로 들어오면 1단계로
  useEffect(() => {
    if (step === 2 && !step1Ready && !done) router.replace(pathname, { scroll: false });
  }, [step, step1Ready, done, pathname, router]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const allChecked = consents.collect && consents.third && consents.marketing;

  const requiredChecked = consents.collect && consents.third;
  const consentError = !requiredChecked ? errors.consent : "";

  function submit() {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "성함을 적어 주세요";
    if (!/^010\d{8}$/.test(phone.replace(/\D/g, ""))) e.phone = "010으로 시작하는 휴대폰 번호를 적어 주세요";
    if (!requiredChecked) e.consent = "필수 항목에 동의해 주세요";
    setErrors(e);
    if (Object.keys(e).length || !size || !slot) {
      if (e.consent) setConsentOpen(true);
      return;
    }
    startTransition(async () => {
      let res: ReserveResult;
      try {
        res = await submitReservation({
          cakeSlug: cake.slug,
          sizeId: size.id,
          slotId: slot.id,
          quantity,
          name,
          phone,
          consentCollect: true,
          consentThirdParty: true,
          consentMarketing: consents.marketing,
          website,
        });
      } catch {
        setToast("신청이 안 됐어요. 다시 눌러 주세요.");
        return;
      }
      if (res.ok) {
        setDone(res);
        window.scrollTo(0, 0);
      } else if (res.reason === "invalid") {
        setErrors({
          name: res.fieldErrors.name,
          phone: res.fieldErrors.phone,
          consent: res.fieldErrors.consentCollect || res.fieldErrors.consentThirdParty,
        } as Record<string, string>);
      } else {
        setToast(res.message);
        if (res.reason === "unavailable") router.refresh();
      }
    });
  }

  if (done) {
    return (
      <main className="flex min-h-dvh flex-col px-5 pb-10 pt-24" style={{ animation: "fade-in .4s ease" }}>
        <p className="eyebrow">MERCI</p>
        <h1 className="mt-3 font-title text-[24px] font-bold">예약이 신청되었어요</h1>
        <p className="mt-4 text-[15px] leading-[1.75]">
          {withWa(done.patisserieName)} 함께해 주셔서 감사합니다.
          <br />
          예약 가능 여부를 문자로 안내해 드릴게요.
        </p>
        <dl className="mt-8 border-y border-line py-3 text-[14px]">
          <Line k="케이크" v={`${cake.name_ko} · ${size?.label} × ${quantity}`} />
          <Line k="픽업" v={slot ? `${dateLabel(slot.pickup_date)} ${timeLabel(slot.pickup_time)}` : ""} />
          <Line k="연락처" v={done.maskedPhone} />
        </dl>
        <p className="mt-4 text-[12px] leading-relaxed text-mute">
          결제와 예약 확정은 파티세리에서 안내해 드려요.
        </p>
        <div className="mt-auto pt-10">
          <Link href="/noel-2026" className="flex h-12 items-center justify-center rounded-[4px] border border-cacao text-[15px]">
            다른 케이크 보기
          </Link>
        </div>
      </main>
    );
  }

  return (
    <>
      <BackHeader
        title={step === 1 ? "RÉSERVATION · 1/2" : "RÉSERVATION · 2/2"}
        backHref={step === 1 ? `/noel-2026/${cake.slug}` : pathname}
      />
      <main className="px-5 pb-32">
        <div className="flex items-center gap-4 border-b border-line pb-5 pt-2">
          {cake.photo_allowed && cake.photo_path && (
            <div className="w-16 shrink-0">
              <CakePhoto cake={cake} sizes="64px" />
            </div>
          )}
          <div>
            <p className="text-[12px] text-mute">{cake.patisserie.name_ko}</p>
            <p className="font-title text-[17px] font-bold">{cake.name_ko}</p>
            {cake.name_fr && <p className="font-french text-[13px] italic text-mute">{cake.name_fr}</p>}
          </div>
        </div>

        {step === 1 ? (
          <>
            <fieldset className="py-6">
              <legend className="mb-3 text-[14px] font-medium">사이즈</legend>
              <div className="flex flex-col gap-2">
                {sizes.map((s) => {
                  const on = s.id === sizeId;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!s.is_available}
                      onClick={() => setSizeId(s.id)}
                      aria-pressed={on}
                      className={`flex items-center justify-between rounded-[4px] border px-4 py-3.5 text-left text-[14px] ${
                        on ? "border-cacao bg-plate" : "border-line"
                      } disabled:text-disabled`}
                    >
                      <span className="flex items-center gap-2">
                        <Radio on={on} />
                        {s.label}
                        {s.servings && <span className="rounded-full bg-creme px-2 py-0.5 text-[11px] text-mute">{s.servings}</span>}
                      </span>
                      <span>{s.is_available ? won(s.price) : "마감"}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex items-center justify-between border-t border-line py-5 text-[14px]">
              <span className="font-medium">수량</span>
              {qtyOpen ? (
                <span className="flex items-center gap-3">
                  <button type="button" aria-label="수량 줄이기" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="h-9 w-9 rounded-[4px] border border-line">−</button>
                  <span className="w-6 text-center">{quantity}</span>
                  <button type="button" aria-label="수량 늘리기" onClick={() => setQuantity((q) => Math.min(10, q + 1))} className="h-9 w-9 rounded-[4px] border border-line">+</button>
                </span>
              ) : (
                <span className="flex items-center gap-3">
                  {quantity}개
                  <button type="button" onClick={() => setQtyOpen(true)} className="text-[13px] text-mute underline underline-offset-2">변경</button>
                </span>
              )}
            </div>

            <div className="border-t border-line py-5">
              <p className="mb-3 text-[14px] font-medium">픽업 날짜 · 시간</p>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="flex w-full items-center justify-between rounded-[4px] border border-line px-4 py-3.5 text-[14px]"
              >
                <span className={slot ? "" : "text-mute"}>
                  {slot ? `${dateLabel(slot.pickup_date)} ${timeLabel(slot.pickup_time)}` : "날짜와 시간을 골라 주세요"}
                </span>
                <span aria-hidden className="text-mute">▾</span>
              </button>
              <p className="mt-2 text-[12px] text-mute">매장 픽업 · {cake.patisserie.region}{cake.patisserie.area ? ` ${cake.patisserie.area}` : ""}</p>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between py-5 text-[14px]">
              <div className="leading-relaxed">
                <p>{size?.label} × {quantity} · {size ? won(size.price * quantity) : ""}</p>
                <p className="text-mute">{slot ? `${dateLabel(slot.pickup_date)} ${timeLabel(slot.pickup_time)} 픽업` : ""}</p>
              </div>
              <Link href={pathname} scroll={false} className="text-[13px] text-mute underline underline-offset-2">수정</Link>
            </div>

            <Field label="성함" error={errors.name}>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((x) => ({ ...x, name: "" }));
                }}
                maxLength={30}
                autoComplete="name"
                placeholder="홍길동"
                className={inputCls(!!errors.name)}
              />
            </Field>
            <Field label="연락처" error={errors.phone} hint="예약 가능 여부를 이 번호로 문자 안내해 드려요.">
              <input
                value={phone}
                onChange={(e) => {
                  setPhone(formatPhone(e.target.value));
                  if (errors.phone) setErrors((x) => ({ ...x, phone: "" }));
                }}
                inputMode="numeric"
                autoComplete="tel"
                placeholder="010-0000-0000"
                className={inputCls(!!errors.phone)}
              />
            </Field>
            <input
              tabIndex={-1}
              aria-hidden
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
              name="website"
            />

            <div className={`mt-6 rounded-[4px] border ${consentError ? "border-bordeaux" : "border-line"}`}>
              <div className="flex items-center justify-between px-4 py-3.5">
                <label className="flex items-center gap-2.5 text-[14px] font-medium">
                  <Check
                    on={allChecked}
                    onChange={(v) => setConsents({ collect: v, third: v, marketing: v })}
                  />
                  전체 동의
                </label>
                <button type="button" onClick={() => setConsentOpen((o) => !o)} aria-expanded={consentOpen} className="text-mute">
                  {consentOpen ? "▴" : "▾"}
                </button>
              </div>
              {consentOpen && (
                <ul className="flex flex-col gap-3 border-t border-line px-4 py-4 text-[13px]">
                  <ConsentItem label="(필수) 개인정보 수집·이용" on={consents.collect} onChange={(v) => setConsents((c) => ({ ...c, collect: v }))} href="/privacy#collect" />
                  <ConsentItem label="(필수) 개인정보 제3자 제공" on={consents.third} onChange={(v) => setConsents((c) => ({ ...c, third: v }))} href="/privacy#third-party" />
                  <ConsentItem label="(선택) 혜택 알림 받기" on={consents.marketing} onChange={(v) => setConsents((c) => ({ ...c, marketing: v }))} href="/privacy#marketing" />
                </ul>
              )}
            </div>
            {consentError && <p className="mt-2 text-[12px] text-bordeaux">{consentError}</p>}
            <p className="mt-4 text-[12px] leading-relaxed text-mute">
              신청 내용은 {cake.patisserie.name_ko}에 전달돼요. 결제와 예약 확정은 파티세리에서 안내해 드려요.
            </p>
          </>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] border-t border-line bg-ivory/95 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        {step === 1 ? (
          <button
            type="button"
            disabled={!step1Ready}
            onClick={() => router.push(`${pathname}?step=2`, { scroll: true })}
            className="h-12 w-full rounded-[4px] bg-bordeaux text-[15px] font-medium text-ivory disabled:bg-disabled"
          >
            다음
          </button>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={submit}
            className="h-12 w-full rounded-[4px] bg-bordeaux text-[15px] font-medium text-ivory disabled:opacity-70"
          >
            {pending ? "신청하는 중…" : "예약 신청하기"}
          </button>
        )}
      </div>

      {pickerOpen && (
        <SlotSheet
          slots={slots}
          selected={slotId}
          onClose={() => setPickerOpen(false)}
          onPick={(id) => {
            setSlotId(id);
            setPickerOpen(false);
          }}
        />
      )}

      {toast && (
        <div role="alert" className="fixed inset-x-0 bottom-24 z-50 mx-auto w-fit max-w-[440px] rounded-[4px] bg-cacao px-4 py-3 text-[13px] text-ivory" style={{ animation: "fade-in .2s ease" }}>
          {toast}
        </div>
      )}
    </>
  );
}

function SlotSheet({
  slots,
  selected,
  onClose,
  onPick,
}: {
  slots: PickupSlot[];
  selected: number | null;
  onClose: () => void;
  onPick: (id: number) => void;
}) {
  const dates = useMemo(() => [...new Set(slots.map((s) => s.pickup_date))], [slots]);
  const initial = slots.find((s) => s.id === selected)?.pickup_date ?? dates.find((d) => slots.some((s) => s.pickup_date === d && s.is_open)) ?? dates[0];
  const [date, setDate] = useState(initial);
  const [temp, setTemp] = useState<number | null>(selected);
  const times = slots.filter((s) => s.pickup_date === date);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="픽업 날짜와 시간">
      <button type="button" aria-label="닫기" onClick={onClose} className="absolute inset-0 bg-cacao/40" style={{ animation: "fade-in .2s ease" }} />
      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[480px] rounded-t-[12px] bg-ivory px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3" style={{ animation: "sheet-up .25s ease" }}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        <p className="mb-4 text-[15px] font-medium">픽업 날짜 · 시간</p>
        {dates.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-mute">아직 열린 픽업 시간이 없어요.<br />조금 뒤에 다시 확인해 주세요.</p>
        ) : (
          <>
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-4">
              {dates.map((d) => {
                const anyOpen = slots.some((s) => s.pickup_date === d && s.is_open);
                const on = d === date;
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={!anyOpen}
                    onClick={() => setDate(d)}
                    className={`shrink-0 rounded-[4px] border px-3 py-2 text-[13px] ${on ? "border-cacao bg-cacao text-ivory" : "border-line"} disabled:text-disabled`}
                  >
                    {dateLabel(d)}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {times.map((t) => {
                const on = t.id === temp;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!t.is_open}
                    onClick={() => setTemp(t.id)}
                    className={`rounded-[4px] border py-3 text-[14px] ${on ? "border-cacao bg-plate font-medium" : "border-line"} disabled:text-disabled disabled:line-through`}
                  >
                    {timeLabel(t.pickup_time)}
                  </button>
                );
              })}
            </div>
          </>
        )}
        <button
          type="button"
          disabled={!temp || !slots.find((s) => s.id === temp)?.is_open}
          onClick={() => temp && onPick(temp)}
          className="mt-5 h-12 w-full rounded-[4px] bg-bordeaux text-[15px] font-medium text-ivory disabled:bg-disabled"
        >
          선택 완료
        </button>
      </div>
    </div>
  );
}

function inputCls(err: boolean) {
  return `h-12 w-full rounded-[4px] border bg-ivory px-4 text-[15px] outline-none focus:border-cacao ${err ? "border-bordeaux" : "border-line"}`;
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="mt-4 block">
      <span className="mb-2 block text-[14px] font-medium">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-[12px] text-bordeaux">{error}</span> : hint ? <span className="mt-1.5 block text-[12px] text-mute">{hint}</span> : null}
    </label>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid grid-cols-[64px_1fr] gap-3 py-1.5">
      <dt className="text-mute">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

function Radio({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border ${on ? "border-cacao" : "border-line"}`}>
      {on && <span className="h-2.5 w-2.5 rounded-full bg-cacao" />}
    </span>
  );
}

function Check({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <input
      type="checkbox"
      checked={on}
      onChange={(e) => onChange(e.target.checked)}
      className="h-[18px] w-[18px] shrink-0 accent-[#6E1F2A]"
    />
  );
}

function ConsentItem({ label, on, onChange, href }: { label: string; on: boolean; onChange: (v: boolean) => void; href: string }) {
  return (
    <li className="flex items-center justify-between">
      <label className="flex items-center gap-2.5">
        <Check on={on} onChange={onChange} />
        {label}
      </label>
      <Link href={href} target="_blank" className="text-[12px] text-mute underline underline-offset-2">보기</Link>
    </li>
  );
}
