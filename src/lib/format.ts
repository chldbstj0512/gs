/** 목록 가격 표시: 가장 낮은 가격 */
export function minPrice(sizes: { price: number; is_available: boolean }[]) {
  const prices = sizes.filter((s) => s.is_available).map((s) => s.price);
  return prices.length ? Math.min(...prices) : null;
}

export function won(n: number) {
  return `${n.toLocaleString("ko-KR")}원`;
}

export function catalogNo(n: number) {
  return `No. ${String(n).padStart(3, "0")}`;
}

export function shortDate(iso: string | null) {
  if (!iso) return null;
  const [, m, d] = iso.split("-").map(Number);
  return `${m}/${d}`;
}
