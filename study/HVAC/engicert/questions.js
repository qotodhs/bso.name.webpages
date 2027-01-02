// 공조냉동기계기사 문제은행 로더
// 문제 데이터는 과목별 파일로 나누고, 이 파일을 불러온 페이지의 위치와 관계없이 동작합니다.
window.HVAC_QUESTION_BANK = [];
window.HVAC_EXAMS = [];
window.HVAC_SUBJECTS = {
  all: { label: "전체 과목", short: "전체" },
  energy: { label: "1과목 에너지관리", short: "에너지관리" },
  design: { label: "2과목 공조냉동설계", short: "공조냉동설계" },
  safety: { label: "3과목 시운전 및 안전관리", short: "시운전·안전" },
  maintenance: { label: "4과목 유지보수 공사관리", short: "유지보수·공사" },
  ncs: { label: "6과목 NCS 학습모듈 (심화)", short: "NCS 모듈" }
};

const questionLoaderScript = document.currentScript;
const questionDataBase = new URL("./question-data/", questionLoaderScript.src);
const explanationBase = new URL("./explanations/", questionLoaderScript.src);
const theoryBase = new URL("../theory/", questionLoaderScript.src);
// HTML 이 questions.js 에 붙인 ?v= 를 데이터·해설 파일에도 그대로 붙인다.
// 배포할 때 세 index.html 의 ?v= 만 올리면 브라우저가 예전 데이터를 쓰지 않는다.
const HVAC_DATA_VERSION = new URL(questionLoaderScript.src).searchParams.get("v") || "";
const hvacVersioned = (filename, base) => {
  const url = new URL(filename, base);
  if (HVAC_DATA_VERSION) url.searchParams.set("v", HVAC_DATA_VERSION);
  return url.href;
};

// 기출문제 해설 저장소. 해설 파일이 문제 파일보다 먼저 실행되므로
// addHVACExamQuestions 시점에는 이미 채워져 있다.
window.HVAC_EXPLANATIONS = {};
window.addHVACExplanations = (rows) => {
  Object.assign(window.HVAC_EXPLANATIONS, rows);
};

// 해설에 곁들이는 그림. { 문항 ID: [{ src, alt, caption }] } — src 는 engicert 페이지 기준 경로.
window.HVAC_EXPLANATION_FIGURES = {};
window.addHVACExplanationFigures = (rows) => {
  Object.assign(window.HVAC_EXPLANATION_FIGURES, rows);
};

// 문항별 '관련 이론 보기' 대상. { 문항 ID: "chapterId#절번호" } — 이론 노트의 see 와 같은 형식.
// 등록하지 않은 문항은 그 과목의 첫 챕터로 간다.
window.HVAC_THEORY_LINKS = {};
window.addHVACTheoryLinks = (rows) => {
  Object.assign(window.HVAC_THEORY_LINKS, rows);
};

// '관련 이론 보기' 로 갔을 때 그 절에서 강조할 문구. { 문항 ID: "문구" 또는 ["문구", …] }
// 이론 노트가 ?mark= 로 받아, 문구가 들어 있는 줄(판별 기준·핵심·표 행·함정 …)을 모두 칠한다.
// 문구가 그 절에 실제로 있는지는 scripts/validate_hvac_theory.mjs 가 확인한다.
window.HVAC_THEORY_MARKS = {};
window.addHVACTheoryMarks = (rows) => {
  Object.assign(window.HVAC_THEORY_MARKS, rows);
};

// 지문 서식. 지문은 한 줄이 기본이고, 줄바꿈(\n) 뒤에 블록을 이어 붙일 수 있다.
//   "> " 로 시작하는 줄 — 보기 박스(<보기>, ㉠~㉣ 진술 등). ">   (가) …" 처럼 > 뒤를 두 칸 이상
//                         들여 쓰면 들여 쓴 하위 항목이 된다
//   "|" 로 시작하는 줄   — 표. 첫 줄이 머리글이고, 둘째 줄이 |---|---| 면 구분선으로 보고 건너뛴다
// 원문이 표·보기 상자를 이미지로만 갖고 있던 문항을 텍스트로 옮길 때 쓴다.
// inline 은 각 페이지의 수식 렌더러(withInlineMath)라 칸 안에서도 $...$ 가 그대로 렌더링된다.
window.HVAC_formatQuestion = (text, inline) => {
  const lines = String(text ?? "").split("\n");
  if (lines.length === 1) return inline(lines[0]);
  const cells = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
  const isRule = (row) => /^\|?[\s:|-]+\|?$/.test(row.trim()) && row.includes("-");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith(">")) {
      const items = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        const body = lines[i].slice(1).replace(/^ /, "");
        const sub = /^\s{2,}/.test(body);
        items.push(`<p${sub ? ' class="sub"' : ""}>${inline(body.trim())}</p>`);
        i += 1;
      }
      out.push(`<div class="question-box">${items.join("")}</div>`);
    } else if (line.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        rows.push(lines[i]);
        i += 1;
      }
      const [head, ...rest] = rows.filter((row, index) => !(index === 1 && isRule(row)));
      out.push(`
        <div class="question-table-wrap"><table class="question-table">
          <thead><tr>${cells(head).map((cell) => `<th>${inline(cell)}</th>`).join("")}</tr></thead>
          <tbody>${rest.map((row) => `<tr>${cells(row).map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table></div>`);
    } else {
      if (line.trim()) out.push(`<span class="question-line">${inline(line)}</span>`);
      i += 1;
    }
  }
  return out.join("");
};

// 원문 그림·표·수식이 유실된 문항에 붙일 안내문.
window.HVAC_SOURCE_NOTES = {};
window.addHVACSourceNotes = (rows) => {
  Object.assign(window.HVAC_SOURCE_NOTES, rows);
};

window.addHVACQuestions = (subject, rows) => {
  rows.forEach(([id, topic, question, choices, answer, explanation]) => {
    const theoryUrl = new URL(theoryBase);
    theoryUrl.searchParams.set("subject", subject);
    theoryUrl.searchParams.set("topic", topic);

    window.HVAC_QUESTION_BANK.push({
      id,
      subject,
      topic,
      question,
      choices,
      answer,
      explanation,
      sourceType: "predicted",
      theory: theoryUrl.href
    });
  });
};

window.addHVACExamQuestions = (exam, rows) => {
  window.HVAC_EXAMS.push(exam);
  const choiceMarks = ["①", "②", "③", "④"];

  rows.forEach(([id, subject, subjectLabel, question, choices, answer, images, choiceImages]) => {
    const topic = `${exam.label} · ${subjectLabel}`;
    const theoryUrl = new URL(theoryBase);
    theoryUrl.searchParams.set("subject", subject);
    theoryUrl.searchParams.set("topic", subjectLabel);
    const theoryLink = window.HVAC_THEORY_LINKS[id];
    if (theoryLink) {
      const [chapterId, number] = theoryLink.split("#");
      theoryUrl.hash = number ? `${chapterId}__${number}` : chapterId;
      const marks = window.HVAC_THEORY_MARKS[id];
      if (number && marks) [].concat(marks).forEach((mark) => theoryUrl.searchParams.append("mark", mark));
    }

    const authored = window.HVAC_EXPLANATIONS[id];
    const answerText = String(choices[answer] || "").trim();
    // 해설을 아직 쓰지 않은 문항은 최소한 정답 '내용'과 찾아볼 곳을 알려준다.
    const fallback = /원문 이미지의 보기/.test(answerText) || !answerText
      ? `정답은 ${choiceMarks[answer]}번입니다. 이 문항은 보기가 이미지로만 제공되어 해설을 준비하지 못했습니다. ${subjectLabel} 이론에서 관련 개념을 확인하세요.`
      : `정답은 ${choiceMarks[answer]} ${answerText} 입니다. 상세 해설은 아직 준비 중이며, ${subjectLabel} 이론 노트에서 근거를 확인할 수 있습니다.`;

    window.HVAC_QUESTION_BANK.push({
      id,
      subject,
      topic,
      question,
      choices,
      answer,
      explanation: authored || fallback,
      hasAuthoredExplanation: Boolean(authored),
      explanationFigures: window.HVAC_EXPLANATION_FIGURES[id] || [],
      sourceNote: window.HVAC_SOURCE_NOTES[id] || "",
      images,
      // 보기가 그림인 문항. 없으면 undefined 라 기존 문항은 그대로 텍스트로 렌더링된다.
      choiceImages: Array.isArray(choiceImages) ? choiceImages : null,
      sourceType: "exam",
      exam: exam.id,
      examLabel: exam.label,
      sourceSubject: subjectLabel,
      // 이론 노트가 절마다 '이 절의 기출 풀기' 를 만들 때 쓰는 역방향 키("chapterId#절번호")
      theoryRef: theoryLink || null,
      theory: theoryUrl.href
    });
  });
};

// 해설 파일을 문제 파일보다 먼저 실행시킨다.
[
  "index.js"
].forEach((filename) => {
  const src = hvacVersioned(filename, explanationBase);
  document.write(`<script src="${src}"><\/script>`);
});

[
  "01-energy.js",
  "02-design.js",
  "03-safety.js",
  "04-maint-00-core.js",
  "04-maint-01-materials.js",
  "04-maint-02-support.js",
  "04-maint-03-water.js",
  "04-maint-04-heating.js",
  "04-maint-05-refrigeration.js",
  "04-maint-06-management.js",
  "05-law.js",
  "06-ncs.js",
  "history/index.js"
].forEach((filename) => {
  const src = hvacVersioned(filename, questionDataBase);
  document.write(`<script src="${src}"><\/script>`);
});

// 새 판 알림. 문제 데이터는 페이지를 열 때 한 번만 읽으므로, 며칠 열어 둔 탭은
// 배포 뒤에도 예전 문제·해설을 보여 준다(실제로 고친 문항을 네 번 연달아 다시 받았다).
// 탭으로 돌아올 때와 15분마다 이 페이지의 HTML 을 캐시 없이 다시 받아, 거기 적힌
// questions.js?v= 가 지금 실행 중인 판과 다르면 새로고침을 권하는 띠를 띄운다.
// 판 번호는 배포 때 어차피 올리는 ?v= 를 그대로 쓰므로 따로 관리할 파일이 없다.
(() => {
  if (!HVAC_DATA_VERSION || !window.fetch || location.protocol === "file:") return;
  const INTERVAL = 15 * 60 * 1000;
  let lastCheck = Date.now();
  let shownFor = "";

  const showBanner = (latest) => {
    if (shownFor === latest || !document.body) return;
    shownFor = latest;
    document.getElementById("hvac-update-banner")?.remove();
    const style = document.createElement("style");
    style.textContent = `
      #hvac-update-banner { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%);
        z-index: 1000; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
        width: min(600px, calc(100vw - 32px)); box-sizing: border-box; padding: 12px 16px; border-radius: 10px;
        background: #1f2937; color: #f9fafb; font-size: 14px; line-height: 1.5;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25); }
      #hvac-update-banner > div { flex: 1 1 240px; }
      #hvac-update-banner small { display: block; color: #d1d5db; font-size: 12px; }
      #hvac-update-banner button { border: 0; border-radius: 6px; padding: 6px 12px;
        font: inherit; font-weight: 600; cursor: pointer; flex: none; white-space: nowrap; }
      #hvac-update-banner .hvac-update-reload { background: #facc15; color: #1f2937; }
      #hvac-update-banner .hvac-update-later { background: transparent; color: #d1d5db; }`;
    const banner = document.createElement("div");
    banner.id = "hvac-update-banner";
    banner.setAttribute("role", "status");
    banner.innerHTML = `
      <div>새 판이 올라왔습니다. 새로고침하면 고친 문제·해설·이론이 보입니다.
        <small>풀던 문제 세션은 새로고침하면 처음부터 다시 시작됩니다.</small></div>
      <button type="button" class="hvac-update-reload">새로고침</button>
      <button type="button" class="hvac-update-later">나중에</button>`;
    banner.querySelector(".hvac-update-reload").addEventListener("click", () => location.reload());
    banner.querySelector(".hvac-update-later").addEventListener("click", () => banner.remove());
    banner.prepend(style);
    document.body.append(banner);
  };

  const check = async () => {
    lastCheck = Date.now();
    try {
      const page = new URL(location.href);
      page.hash = "";
      const html = await (await fetch(page.href, { cache: "no-store" })).text();
      const latest = html.match(/questions\.js\?v=([^"'&\s>]+)/)?.[1];
      if (latest && latest !== HVAC_DATA_VERSION) showBanner(latest);
    } catch (error) {
      // 오프라인이거나 잠깐 실패한 것이므로 다음 기회에 다시 본다.
    }
  };

  const checkIfDue = () => {
    if (document.visibilityState === "visible" && Date.now() - lastCheck > 60 * 1000) check();
  };
  document.addEventListener("visibilitychange", checkIfDue);
  window.addEventListener("focus", checkIfDue);
  // 뒤로 가기 캐시(bfcache)에서 되살아난 페이지는 스크립트를 다시 돌리지 않는다.
  window.addEventListener("pageshow", (event) => { if (event.persisted) check(); });
  setInterval(() => { if (document.visibilityState === "visible") check(); }, INTERVAL);
})();
