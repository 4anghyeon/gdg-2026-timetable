"use client";

import { useState } from "react";
import { useSchedule } from "@/components/schedule-context";
import { Sheet } from "@/components/sheet";
import { encodeSelection, sanitizeName } from "@/lib/selection";
import { useLocalStorage } from "@/lib/use-local-storage";

export function ShareDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { d, lang, mine } = useSchedule();
  const [storedName, setStoredName] = useLocalStorage("devfest2026:name");
  const name = storedName ?? "";
  const [copied, setCopied] = useState(false);

  const params = new URLSearchParams({ s: encodeSelection(mine) });
  const cleanName = sanitizeName(name);
  if (cleanName) params.set("n", cleanName);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const link = `${origin}/?${params}`;
  if (lang === "en") params.set("lang", "en");
  const imageUrl = `/api/og?${params}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt(d.copyLink, link);
    }
  }

  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      closeLabel={d.close}
      title={<h2 className="text-lg font-bold">{d.shareTitle}</h2>}
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-zinc-700">{d.shareName}</span>
          <input
            value={name}
            onChange={(e) => setStoredName(e.target.value.slice(0, 20) || null)}
            placeholder={d.shareNamePlaceholder}
            maxLength={20}
            className="h-11 rounded-lg border border-zinc-200 px-3 focus:border-blue-500 focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-2 rounded-lg bg-zinc-100 p-2">
          <input
            readOnly
            value={link}
            aria-label={d.copyLink}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 bg-transparent px-1 text-xs text-zinc-600 outline-none"
          />
          <button
            type="button"
            onClick={copy}
            className="shrink-0 rounded-md bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            {copied ? d.copied : d.copyLink}
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-zinc-700">
            {d.preview}
          </span>
          {/* biome-ignore lint/performance/noImgElement: 동적으로 생성되는 공유 이미지 */}
          <img
            key={imageUrl}
            src={imageUrl}
            alt=""
            width={1200}
            height={630}
            className="aspect-[1200/630] w-full rounded-lg border border-zinc-200 bg-zinc-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={imageUrl}
            download="devfest-incheon-2026.png"
            className="rounded-xl border border-zinc-200 py-3 text-center text-sm font-semibold hover:bg-zinc-50"
          >
            {d.saveImage}
          </a>
          {canShare ? (
            <button
              type="button"
              onClick={() =>
                navigator.share({ title: d.appName, url: link }).catch(() => {})
              }
              className="rounded-xl border border-zinc-200 py-3 text-sm font-semibold hover:bg-zinc-50"
            >
              {d.nativeShare}
            </button>
          ) : (
            <button
              type="button"
              onClick={copy}
              className="rounded-xl border border-zinc-200 py-3 text-sm font-semibold hover:bg-zinc-50"
            >
              {copied ? d.copied : d.copyLink}
            </button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
