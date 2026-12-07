import { SESSION_IDS } from "@/lib/timetable";

/** ["s1","s17"] -> "1.17" */
export function encodeSelection(ids: Iterable<string>) {
  return [...new Set(ids)]
    .map((id) => Number(id.slice(1)))
    .sort((a, b) => a - b)
    .join(".");
}

/** "1.17" -> ["s1","s17"] (존재하지 않는 세션은 무시) */
export function decodeSelection(value: string | null | undefined): string[] {
  if (!value) return [];
  return [
    ...new Set(
      value
        .split(/[.,\s]+/)
        .filter((v) => /^\d+$/.test(v))
        .map((v) => `s${Number(v)}`)
        .filter((id) => SESSION_IDS.has(id)),
    ),
  ].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}

export function sameSelection(a: string[], b: string[]) {
  return encodeSelection(a) === encodeSelection(b);
}

/** 공유 이름: 길이 제한 + 제어문자 제거 */
export function sanitizeName(value: string | null | undefined) {
  if (!value) return null;
  // biome-ignore lint/suspicious/noControlCharactersInRegex: 제어문자 제거 목적
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return cleaned ? cleaned.slice(0, 20) : null;
}
