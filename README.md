# 갸또살롱 · 노엘 2026 (client-web)

검증된 파티시에의 크리스마스 케이크 큐레이션 + 예약 신청 대행 모바일 웹.

- Next.js 16 (App Router, Cache Components) · Tailwind v4
- Supabase (서울) — 공개 데이터는 publishable 키 + RLS, 신청 저장은 서버에서 secret 키로만
- Vercel (icn1) · gateausalon.com
- 신청 알림 메일: Resend → 운영자 메일

## 화면
| 경로 | 화면 |
|---|---|
| `/noel-2026` | 홈 (LIST-01) + 스플래시 (ONBOARD-01, 세션당 1회) |
| `/noel-2026/[slug]` | 케이크 상세 (CARD-01) |
| `/noel-2026/[slug]/reserve` | 신청서 1·2단계, 완료 (RSV-01, RSV-02) |
| `/patisserie/[slug]` | 파티세리 (SHOP-01) |
| `/patissier/[slug]` | 파티시에 (CHEF-01) |
| `/privacy` | 개인정보처리방침 |

## 환경 변수 (Vercel)
| 이름 | 용도 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 주소 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 공개 읽기 |
| `SUPABASE_SECRET_KEY` | 신청 저장 (서버 전용, Sensitive) |
| `RESEND_API_KEY` | 알림 메일 (Sensitive) |
| `OPERATOR_EMAIL` | 알림 받을 메일 |
| `MAIL_FROM` (선택) | 보내는 주소, 기본 `noreply@gateausalon.com` |

## 운영
- 신청은 Supabase Table Editor → `reservations`에서 확인하고, 파티세리에 전달하면 `status`를 `forwarded`로 바꿔요.
- 개인정보는 픽업일 + 30일이 지나면 매일 04:10(KST)에 자동 삭제돼요.
- 데이터 수정 후 사이트 반영은 최대 1분.
