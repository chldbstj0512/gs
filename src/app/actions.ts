"use server";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { adminClient, publicClient } from "@/lib/supabase";

const CONSENT_VERSION = "2026-12-03";

const schema = z.object({
  cakeSlug: z.string().min(1).max(120),
  sizeId: z.coerce.number().int().positive(),
  slotId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(10),
  name: z.string().trim().min(1, "성함을 적어 주세요").max(30, "30자 이내로 적어 주세요"),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => /^010\d{8}$/.test(v), "010으로 시작하는 휴대폰 번호를 적어 주세요")
    .transform((v) => `${v.slice(0, 3)}-${v.slice(3, 7)}-${v.slice(7)}`),
  consentCollect: z.literal(true, { message: "필수 동의가 필요해요" }),
  consentThirdParty: z.literal(true, { message: "필수 동의가 필요해요" }),
  consentMarketing: z.boolean(),
  website: z.string().max(0).optional(), // honeypot
});

export type ReserveInput = z.input<typeof schema>;

export type ReserveResult =
  | { ok: true; patisserieName: string; maskedPhone: string }
  | { ok: false; reason: "invalid"; fieldErrors: Record<string, string> }
  | { ok: false; reason: "unavailable" | "rate_limited" | "error"; message: string };

function hashIp(ip: string) {
  const key = process.env.IP_HASH_SALT || process.env.SUPABASE_SECRET_KEY || "gateausalon";
  return createHmac("sha256", key).update(ip).digest("hex").slice(0, 32);
}

export async function submitReservation(input: ReserveInput): Promise<ReserveResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    // 봇(허니팟)은 조용히 성공처럼 보이지 않게 일반 오류로
    if (fieldErrors.website) return { ok: false, reason: "error", message: "신청이 안 됐어요. 다시 눌러 주세요." };
    return { ok: false, reason: "invalid", fieldErrors };
  }
  const v = parsed.data;

  // 1) 케이크·사이즈·픽업 슬롯이 서로 맞고 열려 있는지 서버에서 다시 확인
  const db = publicClient();
  const { data: cake } = await db
    .from("cakes")
    .select(
      "id, name_ko, status, patisserie_id, patisserie:patisseries(name_ko), cake_sizes(id, label, price, is_available)",
    )
    .eq("slug", v.cakeSlug)
    .eq("is_published", true)
    .maybeSingle();
  const unavailable = (message: string): ReserveResult => ({ ok: false, reason: "unavailable", message });
  if (!cake || cake.status === "closed") return unavailable("이 케이크는 이번 시즌 신청이 마감됐어요.");
  const size = (cake.cake_sizes as { id: number; label: string; price: number; is_available: boolean }[]).find(
    (s) => s.id === v.sizeId,
  );
  if (!size || !size.is_available) return unavailable("선택한 사이즈가 마감됐어요. 다른 사이즈를 골라 주세요.");
  const { data: slot } = await db
    .from("pickup_slots")
    .select("id, pickup_date, pickup_time, is_open, patisserie_id")
    .eq("id", v.slotId)
    .maybeSingle();
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  if (!slot || !slot.is_open || slot.patisserie_id !== cake.patisserie_id || slot.pickup_date < today) {
    return unavailable("선택한 픽업 시간이 마감됐어요. 다른 시간을 골라 주세요.");
  }

  // 2) 같은 IP에서 10분에 5건까지
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const ipHash = hashIp(ip);
  let admin;
  try {
    admin = adminClient();
  } catch (e) {
    console.error("[reserve] admin client", e);
    return { ok: false, reason: "error", message: "신청이 안 됐어요. 다시 눌러 주세요." };
  }
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("reservations")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if ((count ?? 0) >= 5) {
    return { ok: false, reason: "rate_limited", message: "신청이 너무 많아요. 10분 뒤에 다시 시도해 주세요." };
  }

  // 3) 저장
  const now = new Date().toISOString();
  const { data: saved, error } = await admin
    .from("reservations")
    .insert({
      cake_id: cake.id,
      cake_size_id: size.id,
      pickup_slot_id: slot.id,
      size_label_snapshot: size.label,
      price_snapshot: size.price,
      pickup_date: slot.pickup_date,
      quantity: v.quantity,
      customer_name: v.name,
      customer_phone: v.phone,
      consent_collect_at: now,
      consent_third_party_at: now,
      consent_marketing_at: v.consentMarketing ? now : null,
      consent_version: CONSENT_VERSION,
      ip_hash: ipHash,
    })
    .select("id")
    .single();
  if (error || !saved) {
    console.error("[reserve] insert", error);
    return { ok: false, reason: "error", message: "신청이 안 됐어요. 다시 눌러 주세요." };
  }

  if (v.consentMarketing) {
    const { error: mErr } = await admin
      .from("marketing_contacts")
      .upsert({ phone: v.phone, consented_at: now, withdrawn_at: null }, { onConflict: "phone" });
    if (mErr) console.error("[reserve] marketing", mErr);
  }

  // 4) 운영자 알림 메일 (실패해도 신청은 성공)
  const patisserieName = (cake.patisserie as unknown as { name_ko: string } | null)?.name_ko ?? "";
  await notifyOperator({
    id: saved.id,
    patisserie: patisserieName,
    cake: cake.name_ko,
    size: size.label,
    price: size.price,
    quantity: v.quantity,
    date: slot.pickup_date,
    time: String(slot.pickup_time).slice(0, 5),
    name: v.name,
    phone: v.phone,
    marketing: v.consentMarketing,
  });

  return {
    ok: true,
    patisserieName,
    maskedPhone: `${v.phone.slice(0, 3)}-****-${v.phone.slice(-4)}`,
  };
}

async function notifyOperator(r: {
  id: number;
  patisserie: string;
  cake: string;
  size: string;
  price: number;
  quantity: number;
  date: string;
  time: string;
  name: string;
  phone: string;
  marketing: boolean;
}) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.OPERATOR_EMAIL;
  if (!key || !to) {
    console.warn("[reserve] RESEND_API_KEY or OPERATOR_EMAIL missing; email skipped", r.id);
    return;
  }
  const from = process.env.MAIL_FROM || "갸또살롱 알림 <noreply@gateausalon.com>";
  const rows: [string, string][] = [
    ["파티세리", r.patisserie],
    ["케이크", r.cake],
    ["사이즈 · 수량", `${r.size} × ${r.quantity}`],
    ["금액(1개)", `${r.price.toLocaleString("ko-KR")}원`],
    ["픽업", `${r.date} ${r.time}`],
    ["성함", r.name],
    ["연락처", r.phone],
    ["혜택 알림 동의", r.marketing ? "예" : "아니요"],
  ];
  const text = [
    `[신청 #${r.id}] ${r.patisserie} · ${r.cake}`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "파티세리에 전달한 뒤 Supabase reservations 표에서 status를 forwarded로 바꿔 주세요.",
  ].join("\n");
  const html = `<div style="font-family:sans-serif;font-size:14px;color:#2B1D16">
<p><b>새 예약 신청 #${r.id}</b></p>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#7D6E64;border-bottom:1px solid #E8DFD2">${esc(k)}</td><td style="border-bottom:1px solid #E8DFD2">${esc(v)}</td></tr>`,
    )
    .join("")}</table>
<p style="color:#7D6E64">파티세리에 전달한 뒤 Supabase reservations 표에서 status를 forwarded로 바꿔 주세요.</p></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `[갸또살롱] 신청 #${r.id} ${r.patisserie} · ${r.cake} · ${r.date}`,
        text,
        html,
      }),
    });
    if (!res.ok) console.error("[reserve] resend", res.status, await res.text());
  } catch (e) {
    console.error("[reserve] resend", e);
  }
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}
