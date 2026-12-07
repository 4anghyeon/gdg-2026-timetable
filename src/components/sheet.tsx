"use client";

import { type ReactNode, useEffect, useRef } from "react";

/** 모바일에서는 바텀시트, 데스크톱에서는 가운데 모달 */
export function Sheet({
  open,
  onClose,
  title,
  closeLabel,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 배경 클릭 닫기 (키보드는 Esc로 기본 지원)
    <dialog
      ref={ref}
      // 열림 상태는 URL이 결정하므로, Esc로 브라우저가 직접 닫지 않게 막고 onClose로 위임
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="sheet m-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-2xl bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-black/40 sm:m-auto sm:max-h-[85dvh] sm:max-w-lg sm:rounded-2xl"
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex items-start gap-3 border-b border-zinc-100 px-5 pt-4 pb-3">
            <div className="min-w-0 flex-1">{title}</div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100"
            >
              <svg
                viewBox="0 0 20 20"
                className="size-5"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 5l10 10M15 5L5 15"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain px-5 py-4">
            {children}
          </div>
          {footer && (
            <div className="border-t border-zinc-100 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
