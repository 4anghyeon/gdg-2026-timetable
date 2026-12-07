// README용 화면 캡처 스크립트
// 브라우저의 Date를 원하는 시각으로 바꿔 행사 전, 당일, 종료 후 등 여러 상황을 재현합니다.
//
// 사용법:
//   pnpm build && pnpm start -p 3100
//   node scripts/capture-screenshots.mjs [baseUrl]
//
// macOS의 Google Chrome을 사용합니다. 다른 경로는 CHROME_PATH 환경 변수로 지정하세요.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.argv[2] ?? "http://localhost:3100";
const OUT = new URL("../docs/screenshots/", import.meta.url).pathname;
const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9400;

const MOBILE = { width: 390, height: 844, mobile: true };
const DESKTOP = { width: 1440, height: 900, mobile: false };

// 시간대마다 하나씩 고른 예시 선택 (시간 겹침 없음, 층 이동 포함)
const MINE = "1.3.13.5.6.27";
// 미리 넣어 두는 공유받은 시간표 (내 시간표에 "민수님 외 +1명" 등으로 표시됨)
const FRIENDS = [
  { id: "f1", name: "민수", s: "3.6.17", addedAt: "2026-12-05T10:00:00+09:00" },
  { id: "f2", name: "서연", s: "6.27", addedAt: "2026-12-06T10:00:00+09:00" },
];
// 공유 링크로 새로 들어오는 시간표
const INCOMING = "3.13.16.6";

const SHOTS = [
  {
    file: "01-before-event.png",
    title: "행사 전 (D-5)",
    at: "2026-12-07T10:00:00+09:00",
    path: "/",
    viewport: MOBILE,
  },
  {
    file: "02-live-my-schedule.png",
    title: "행사 당일 14:30, 진행 중",
    at: "2026-12-12T14:30:00+09:00",
    path: "/?view=mine",
    viewport: MOBILE,
  },
  {
    file: "03-break-next-session.png",
    title: "행사 당일 16:45, 쉬는 시간",
    at: "2026-12-12T16:45:00+09:00",
    path: "/?view=mine",
    viewport: MOBILE,
    scrollY: 520,
  },
  {
    file: "04-after-event.png",
    title: "행사 종료 후",
    at: "2026-12-13T10:00:00+09:00",
    path: "/?view=mine",
    viewport: MOBILE,
  },
  {
    file: "05-session-detail.png",
    title: "세션 상세",
    at: "2026-12-12T14:30:00+09:00",
    path: "/?session=3",
    viewport: MOBILE,
  },
  {
    file: "06-share.png",
    title: "공유 창",
    at: "2026-12-07T10:00:00+09:00",
    path: "/?share=1",
    viewport: MOBILE,
    wait: 4000,
  },
  {
    file: "07-shared-import.png",
    title: "공유 링크를 열었을 때",
    at: "2026-12-07T10:00:00+09:00",
    path: `/?s=${INCOMING}&n=%ED%95%98%EB%82%98`,
    viewport: MOBILE,
  },
  {
    file: "08-friends-tab.png",
    title: "공유받은 시간표 탭",
    at: "2026-12-07T10:00:00+09:00",
    path: "/?view=friends",
    viewport: MOBILE,
  },
  {
    file: "09-english.png",
    title: "English",
    at: "2026-12-12T14:30:00+09:00",
    path: "/?lang=en",
    viewport: MOBILE,
  },
  {
    file: "10-desktop-grid.png",
    title: "데스크톱 그리드 (14:30)",
    at: "2026-12-12T14:30:00+09:00",
    path: "/",
    viewport: DESKTOP,
  },
];

const IMAGES = [
  {
    file: "11-story-a.png",
    path: `/api/og?format=pop&s=${MINE}&n=%EC%A7%80%EB%AF%BC`,
  },
  {
    file: "12-story-b.png",
    path: `/api/og?format=story&s=${MINE}&n=%EC%A7%80%EB%AF%BC`,
  },
  { file: "13-og-image.png", path: `/api/og?s=${MINE}` },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 페이지가 로드되기 전에 Date를 고정 시각부터 흐르도록 바꿉니다. */
function fakeDateScript(iso) {
  return `(() => {
    const fixed = new Date(${JSON.stringify(iso)}).getTime();
    const Real = Date;
    const start = Real.now();
    const now = () => fixed + (Real.now() - start);
    class FakeDate extends Real {
      constructor(...args) { args.length === 0 ? super(now()) : super(...args); }
      static now() { return now(); }
    }
    globalThis.Date = FakeDate;
  })();`;
}

async function connect() {
  for (let i = 0; i < 50; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
  }
  throw new Error("Chrome에 연결하지 못했습니다.");
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), "capture-"));
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profile}`,
      "--hide-scrollbars",
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    const ws = new WebSocket(await connect());
    await new Promise((r) => ws.addEventListener("open", r));
    let id = 0;
    const pending = new Map();
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      pending.get(m.id)?.(m);
    });
    const send = (method, params = {}) =>
      new Promise((r) => {
        const i = ++id;
        pending.set(i, r);
        ws.send(JSON.stringify({ id: i, method, params }));
      });
    const evaluate = (expression) =>
      send("Runtime.evaluate", { expression, awaitPromise: true });

    await send("Page.enable");
    let script;
    for (const shot of SHOTS) {
      const { width, height, mobile } = shot.viewport;
      await send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        mobile,
        deviceScaleFactor: 2,
      });
      if (script) {
        await send("Page.removeScriptToEvaluateOnNewDocument", {
          identifier: script,
        });
      }
      script = (
        await send("Page.addScriptToEvaluateOnNewDocument", {
          source: fakeDateScript(shot.at),
        })
      ).result.identifier;

      // 내 선택을 심은 뒤 대상 화면으로 이동
      await send("Page.navigate", { url: `${BASE}/api/og` });
      await sleep(800);
      await evaluate(
        `localStorage.clear(); localStorage.setItem("devfest2026:selection", "${MINE}"); localStorage.setItem("devfest2026:name", "지민"); localStorage.setItem("devfest2026:friends", ${JSON.stringify(JSON.stringify(FRIENDS))});`,
      );
      await send("Page.navigate", { url: `${BASE}${shot.path}` });
      await sleep(shot.wait ?? 2500);
      if (shot.scrollY) {
        await evaluate(`window.scrollTo(0, ${shot.scrollY})`);
        await sleep(500);
      }

      const png = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(
        join(OUT, shot.file),
        Buffer.from(png.result.data, "base64"),
      );
      console.log(`${shot.file}  ${shot.title}`);
    }
    ws.close();
  } finally {
    chrome.kill();
    await sleep(500);
    rmSync(profile, { recursive: true, force: true });
  }

  for (const image of IMAGES) {
    const res = await fetch(`${BASE}${image.path}`);
    writeFileSync(join(OUT, image.file), Buffer.from(await res.arrayBuffer()));
    console.log(`${image.file}  ${res.status}`);
  }
}

await main();
