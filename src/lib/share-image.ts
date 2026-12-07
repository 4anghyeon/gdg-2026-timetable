/**
 * 공유 이미지 주소에 붙이는 버전 값.
 * 이미지 디자인을 바꾸면 올려서 브라우저와 메신저에 캐시된 옛 이미지를 무효화합니다.
 */
export const SHARE_IMAGE_VERSION = "3";

/** 원본 데이터에 섞인 특수문자를 이미지에 쓸 일반 문자로 바꿉니다. */
export function toPlainText(text: string) {
  return text
    .replace(/\s*\u00b7\s*/g, ", ") // middle dot
    .replace(/\s*\u2022\s*/g, " - ") // bullet
    .replace(/\s*\u2014\s*/g, " - ") // em dash
    .replace(/\u2013/g, "-") // en dash
    .replace(/\s*\u00d7\s*/g, " x ") // multiplication sign
    .replace(/\s*\u2192\s*/g, " -> ") // right arrow
    .replace(/\u2026/g, "...") // ellipsis
    .replace(/[\u201c\u201d\u300e\u300f]/g, '"') // curly double quotes, corner brackets
    .replace(/[\u2018\u2019]/g, "'") // curly single quotes
    .replace(/\s{2,}/g, " ")
    .trim();
}
