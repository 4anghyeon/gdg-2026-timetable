import { eventDate, type Lang, roomLabel, type Session } from "@/lib/timetable";

function stamp(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function icsEscape(text: string) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/** RFC 5545: 75옥텟 단위 줄 접기 (UTF-8 기준) */
function fold(line: string) {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    const limit = out.length === 0 ? 75 : 74;
    if (enc.encode(cur + ch).length > limit) {
      out.push(cur);
      cur = ch;
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function buildIcs(sessions: Session[], lang: Lang) {
  const venue = lang === "ko" ? "송도컨벤시아" : "Songdo Convensia";
  const now = stamp(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//devfest-incheon-2026-my-schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(lang === "ko" ? "DevFest Incheon 2026 내 시간표" : "DevFest Incheon 2026")}`,
  ];
  for (const s of sessions) {
    const room = roomLabel(s.room, lang);
    lines.push(
      "BEGIN:VEVENT",
      `UID:devfest-incheon-2026-${s.id}@my-schedule`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(eventDate(s.startMin))}`,
      `DTEND:${stamp(eventDate(s.endMin))}`,
      `SUMMARY:${icsEscape(`[${room}] ${s.title}`)}`,
      `LOCATION:${icsEscape(`${venue} ${room}`)}`,
      `DESCRIPTION:${icsEscape([s.name, s.affiliation, s.summary].filter(Boolean).join("\n"))}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape(`${room} · ${s.title}`)}`,
      "TRIGGER:-PT10M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

export function downloadIcs(sessions: Session[], lang: Lang) {
  const blob = new Blob([buildIcs(sessions, lang)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "devfest-incheon-2026.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
