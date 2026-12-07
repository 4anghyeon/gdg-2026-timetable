"use client";

import { useEffect, useState } from "react";
import { useSchedule } from "@/components/schedule-context";
import { Sheet } from "@/components/sheet";
import { track } from "@/lib/analytics";
import { encodeSelection, sanitizeName } from "@/lib/selection";
import { SHARE_IMAGE_VERSION } from "@/lib/share-image";
import { useDebouncedValue } from "@/lib/use-debounced-value";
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
  const [copied, setCopied] = useState(false);

  // 입력창은 바로 반영하고, 저장과 이미지 요청은 입력이 멈춘 뒤 한 번만
  const [draft, setDraft] = useState<string | null>(null);
  const name = draft ?? storedName ?? "";
  const debouncedName = useDebouncedValue(name, 400);
  useEffect(() => {
    if (draft === null) return;
    setStoredName(debouncedName || null);
  }, [draft, debouncedName, setStoredName]);

  const params = new URLSearchParams({ s: encodeSelection(mine) });
  const cleanName = sanitizeName(name);
  if (cleanName) params.set("n", cleanName);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const link = `${origin}/?${params}`;

  const [storedStyle, setStoredStyle] = useLocalStorage(
    "devfest2026:imageStyle",
  );
  // 스타일 A(스티커, 기본값) 또는 스타일 B(전체 목록)
  const imageStyle = storedStyle === "list" ? "list" : "pop";

  const imageParams = new URLSearchParams({ s: encodeSelection(mine) });
  // 입력을 시작하기 전에는 저장된 이름을 바로 사용 (처음 열 때 불필요한 요청 방지)
  const cleanDebouncedName = sanitizeName(
    draft === null ? name : debouncedName,
  );
  if (cleanDebouncedName) imageParams.set("n", cleanDebouncedName);
  if (lang === "en") imageParams.set("lang", "en");
  imageParams.set("format", imageStyle === "pop" ? "pop" : "story");
  imageParams.set("v", SHARE_IMAGE_VERSION);
  const imageUrl = `/api/og?${imageParams}`;

  // 다른 스타일 이미지도 미리 받아 두어 스타일 전환을 즉시 보여 줌
  const otherParams = new URLSearchParams(imageParams);
  otherParams.set("format", imageStyle === "pop" ? "story" : "pop");
  const otherImageUrl = `/api/og?${otherParams}`;
  useEffect(() => {
    if (!open) return;
    const img = new Image();
    img.src = otherImageUrl;
  }, [open, otherImageUrl]);
  const fileName = "devfest-incheon-2026.png";

  // 이미지 파일 공유(인스타그램 스토리 등)는 지원하는 브라우저에서만 노출
  const [canShareFile, setCanShareFile] = useState(false);
  useEffect(() => {
    const probe = new File([""], fileName, { type: "image/png" });
    setCanShareFile(!!navigator.canShare?.({ files: [probe] }));
  }, []);
  const [sharingImage, setSharingImage] = useState(false);

  async function shareImage() {
    track("share_image_share", { style: imageStyle });
    setSharingImage(true);
    try {
      const blob = await fetch(imageUrl).then((r) => r.blob());
      const file = new File([blob], fileName, { type: "image/png" });
      await navigator.share({ files: [file] });
    } catch {
      // 사용자가 공유 시트를 닫은 경우 등
    } finally {
      setSharingImage(false);
    }
  }

  async function copy() {
    track("share_link_copy");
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
            onChange={(e) => setDraft(e.target.value.slice(0, 20))}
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

        <div className="flex flex-col items-center gap-2">
          <div className="flex w-full items-center justify-between">
            <span className="text-sm font-semibold text-zinc-700">
              {d.preview}
            </span>
            <fieldset className="flex rounded-lg bg-zinc-100 p-0.5 text-xs font-semibold">
              <legend className="sr-only">{d.imageStyle}</legend>
              {(
                [
                  ["pop", d.styleA],
                  ["list", d.styleB],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={imageStyle === value}
                  onClick={() => {
                    setStoredStyle(value === "list" ? "list" : null);
                    track("share_image_style", { style: value });
                  }}
                  className={`rounded-md px-3 py-1.5 transition ${
                    imageStyle === value
                      ? "bg-white text-zinc-900 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </fieldset>
          </div>
          {/* biome-ignore lint/performance/noImgElement: 동적으로 생성되는 공유 이미지 */}
          <img
            key={imageUrl}
            src={imageUrl}
            alt=""
            width={1080}
            height={1920}
            className="aspect-[9/16] w-48 rounded-xl border border-zinc-200 bg-zinc-100 shadow-sm sm:w-56"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={imageUrl}
            download={fileName}
            onClick={() => track("share_image_save", { style: imageStyle })}
            className="rounded-xl border border-zinc-200 py-3 text-center text-sm font-semibold hover:bg-zinc-50"
          >
            {d.saveImage}
          </a>
          {canShareFile ? (
            <button
              type="button"
              onClick={shareImage}
              disabled={sharingImage}
              className="rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {d.shareImage}
            </button>
          ) : canShare ? (
            <button
              type="button"
              onClick={() => {
                track("share_link_native");
                navigator
                  .share({ title: d.appName, url: link })
                  .catch(() => {});
              }}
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
          {canShareFile && (
            <button
              type="button"
              onClick={() => {
                track("share_link_native");
                navigator
                  .share({ title: d.appName, url: link })
                  .catch(() => {});
              }}
              className="col-span-2 rounded-xl border border-zinc-200 py-3 text-sm font-semibold hover:bg-zinc-50"
            >
              {d.nativeShare}
            </button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
