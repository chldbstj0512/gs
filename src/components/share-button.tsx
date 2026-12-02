"use client";

import { useState } from "react";

export function ShareButton({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = new URL(path, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* 사용자가 공유를 취소함 */
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      className="h-12 w-[88px] shrink-0 rounded-[4px] border border-line bg-ivory text-[14px]"
    >
      {copied ? "복사됨" : "공유"}
    </button>
  );
}
