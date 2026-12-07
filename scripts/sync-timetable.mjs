// 원본 DevFest 2026 시간표 데이터를 받아 src/data/timetable.json 으로 저장합니다.
// 받아온 JS는 절대 실행하지 않고, AST로 파싱해 리터럴 값만 추출합니다.
import { writeFile } from "node:fs/promises";
import { parse } from "acorn";

const ORIGIN = "https://gdgincheon.dev";
const OUT = new URL("../src/data/timetable.json", import.meta.url);

async function text(url) {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.text();
}

/** 리터럴로만 이루어진 식을 JS 값으로 변환. 그 외 노드는 거부. */
function literal(node) {
  switch (node.type) {
    case "Literal":
      return node.value;
    case "TemplateLiteral":
      if (node.expressions.length > 0) throw new Error("template expression");
      return node.quasis.map((q) => q.value.cooked).join("");
    case "UnaryExpression":
      if (node.operator === "-") return -literal(node.argument);
      if (node.operator === "!") return !literal(node.argument);
      break;
    case "ArrayExpression":
      return node.elements.map(literal);
    case "ObjectExpression": {
      const obj = {};
      for (const p of node.properties) {
        if (p.type !== "Property" || p.computed || p.kind !== "init") {
          throw new Error("unsupported property");
        }
        const key = p.key.type === "Identifier" ? p.key.name : p.key.value;
        obj[key] = literal(p.value);
      }
      return obj;
    }
  }
  throw new Error(`unsupported node: ${node.type}`);
}

const entry = await text(`${ORIGIN}/assets/index.js`);
const file = entry.match(/devfest2026-timetable-static-[\w-]+\.js/)?.[0];
if (!file) throw new Error("시간표 데이터 파일을 찾지 못했습니다.");

const src = await text(`${ORIGIN}/assets/${file}`);
const ast = parse(src, { ecmaVersion: "latest", sourceType: "module" });
const decl = ast.body
  .find((n) => n.type === "VariableDeclaration")
  ?.declarations.find((d) => d.init?.type === "ObjectExpression");
if (!decl) throw new Error("데이터 객체를 찾지 못했습니다.");

const { ko, en = {} } = literal(decl.init);
const LEVEL_EN = {
  누구나: "All levels",
  입문: "Beginner",
  중급: "Intermediate",
  고급: "Advanced",
};
const pick = (o, keys) =>
  Object.fromEntries(keys.filter((k) => o?.[k] != null).map((k) => [k, o[k]]));
const data = {
  source: `${ORIGIN}/devfest2026/timetable/`,
  updatedAt: ko.updatedAt,
  syncedAt: new Date().toISOString(),
  rooms: ko.rooms,
  sessions: ko.sessions
    .map((s) => ({
      id: s.id,
      room: s.room,
      start: s.start,
      duration: s.duration,
      title: s.title,
      name: s.name ?? null,
      affiliation: s.affiliation ?? null,
      level: s.level ?? null,
      fields: s.fields ?? null,
      summary: s.summary ?? null,
      description: s.description ?? null,
      photo: s.photo ? `${ORIGIN}${s.photo}` : null,
      pending: s.pending ?? null,
      en: {
        ...pick(en[s.id], [
          "title",
          "affiliation",
          "fields",
          "summary",
          "description",
        ]),
        ...(s.level ? { level: LEVEL_EN[s.level] ?? s.level } : {}),
        ...(s.pending ? { pending: "Working title" } : {}),
      },
    }))
    .sort((a, b) => a.start.localeCompare(b.start)),
};

await writeFile(OUT, `${JSON.stringify(data, null, 2)}\n`);
console.log(
  `✓ ${data.sessions.length}개 세션 저장 (원본 수정 ${data.updatedAt})`,
);
