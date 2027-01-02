#!/usr/bin/env node
// 문항별 '관련 이론 보기' 강조 문구(engicert/explanations/theory-marks.js)를 채운다.
//
// 절 단위로 링크가 걸리고 해설이 있는데 아직 문구가 없는 문항마다, 도착 절의 줄(판별 기준·핵심·
// 공식 설명·표 행·소제목 항목·목록·함정·설명 문단·그림 설명) 가운데 문항(지문·정답 보기·해설)과
// 가장 닮은 줄을 고른다. 닮음은 글자 2-gram 의 tf-idf 코사인이다. 그 줄에서 수식 밖의 앞부분을
// 잘라 '그 절에서 그 줄에만 있는' 문구로 만든다.
//
// 이미 적힌 문구는 건드리지 않는다(손으로 고른 것이 우선). 다시 돌려도 새 문항만 채운다.
//
//   node scripts/build_hvac_theory_marks.mjs            # 채우고 파일을 다시 쓴다
//   node scripts/build_hvac_theory_marks.mjs --dry      # 쓰지 않고 통계·표본만
//   node scripts/build_hvac_theory_marks.mjs --dry --sample 40
//
// 쓰고 나면 node scripts/validate_hvac_theory.mjs 로 문구가 절에 있는지 확인한다.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hvac = path.join(repo, "study", "HVAC");
const explDir = path.join(hvac, "engicert", "explanations");
const args = process.argv.slice(2);
const dry = args.includes("--dry");
const sampleCount = Number(args[args.indexOf("--sample") + 1]) || (args.includes("--sample") ? 30 : 0);
const MIN_SCORE = Number(process.env.MIN_SCORE || 0.12); // 이보다 덜 닮으면 문구를 달지 않는다(절 제목 깜빡임만 남는다)
const SECOND_RATIO = 0.9; // 둘째 줄이 첫째의 이만큼 닮으면 함께 칠한다

// ── 이론 ──
const chapters = [];
for (const f of ["01-energy.js", "02-design.js", "03-safety.js", "04-maintenance.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(hvac, "theory", "theory-data", f), "utf8"),
    { window: { addHVACTheory: (subject, list) => chapters.push(...list.map((c) => ({ ...c, subject }))) } });
}
const byId = new Map(chapters.map((c) => [c.id, c]));

// 화면에서 한 줄로 칠해지는 단위(theory/app.js 의 MARK_LINES 와 같은 범위)
function linesOf(section) {
  const out = [];
  const push = (text) => { if (typeof text === "string" && text.trim()) out.push(text.trim()); };
  push(section.key);
  (section.core || []).forEach(push);
  (section.formulas || []).forEach(([, note]) => push(note));
  const tables = section.tables || (section.table ? [section.table] : []);
  tables.forEach((t) => (t.rows || []).forEach((row) => push(row.join(" "))));
  (section.points || []).forEach((g) => (g.items || []).forEach(push));
  (section.list || []).forEach(push);
  (section.traps || []).forEach(push);
  push(section.body);
  push(section.tip);
  (section.figures || []).forEach((f) => push(f.caption));
  return out;
}

const dropMath = (text) => String(text).replace(/\$[^$]*\$/g, " ");
const squeeze = (text) => String(text).replace(/\s+/g, "");
function grams(text) {
  const s = squeeze(dropMath(text)).replace(/[.,·()\[\]'"“”‘’—–\-:;!?~/|<>=+*%]/g, "");
  const out = new Map();
  for (let i = 0; i + 1 < s.length; i += 1) {
    const g = s.slice(i, i + 2);
    out.set(g, (out.get(g) || 0) + 1);
  }
  return out;
}

const allLines = [];
for (const c of chapters) c.sections.forEach((s) => linesOf(s).forEach((l) => allLines.push(l)));
const df = new Map();
allLines.forEach((l) => new Set(grams(l).keys()).forEach((g) => df.set(g, (df.get(g) || 0) + 1)));
const idf = (g) => Math.log((allLines.length + 1) / ((df.get(g) || 0) + 1)) + 1;
function vector(text) {
  const v = new Map();
  let norm = 0;
  for (const [g, n] of grams(text)) { const w = (1 + Math.log(n)) * idf(g); v.set(g, w); norm += w * w; }
  return { v, norm: Math.sqrt(norm) || 1 };
}
function cosine(a, b) {
  let dot = 0;
  const [small, large] = a.v.size < b.v.size ? [a, b] : [b, a];
  for (const [g, w] of small.v) { const o = large.v.get(g); if (o) dot += w * o; }
  return dot / (a.norm * b.norm);
}

// 줄에서 '그 절의 다른 줄에는 없는' 수식 밖 앞부분을 문구로 잘라 낸다
function phraseFor(line, others) {
  const runs = line.split(/\$[^$]*\$/).map((r) => r.trim()).filter((r) => squeeze(r).length >= 4);
  for (const run of runs) {
    const words = run.split(/\s+/);
    for (let n = 1; n <= words.length; n += 1) {
      const phrase = words.slice(0, n).join(" ").replace(/[\s,·—–-]+$/, "");
      const key = squeeze(phrase);
      if (key.length < 6 && n < words.length) continue;
      // 따옴표·괄호가 열린 채 끊기지 않게 한 단어씩 더 붙인다
      const open = (phrase.match(/'/g) || []).length % 2 || (phrase.match(/\(/g) || []).length > (phrase.match(/\)/g) || []).length;
      if (open && n < words.length && key.length <= 40) continue;
      if (others.every((o) => !squeeze(dropMath(o)).includes(key))) return phrase.length > 40 ? null : phrase;
      if (key.length > 40) break;
    }
  }
  return null;
}

// ── 문항 ──
const load = (file, api) => { const out = {}; vm.runInNewContext(fs.readFileSync(path.join(explDir, file), "utf8"), { window: { [api]: (rows) => Object.assign(out, rows) } }); return out; };
const links = load("theory-links.js", "addHVACTheoryLinks");
const marksPath = path.join(explDir, "theory-marks.js");
const existing = fs.existsSync(marksPath) ? load("theory-marks.js", "addHVACTheoryMarks") : {};
const explanations = {};
const index = fs.readFileSync(path.join(explDir, "index.js"), "utf8");
for (const [, f] of index.matchAll(/"([0-9a-z-]+\.js)"/g)) {
  if (!/^\d{8}\.js$|^source-incomplete\.js$/.test(f)) continue;
  vm.runInNewContext(fs.readFileSync(path.join(explDir, f), "utf8"), { window: { addHVACExplanations: (rows) => Object.assign(explanations, rows) } });
}
const rows = {};
const qDir = path.join(hvac, "engicert", "question-data", "history");
for (const f of fs.readdirSync(qDir).filter((x) => /^\d{8}\.js$/.test(x))) {
  vm.runInNewContext(fs.readFileSync(path.join(qDir, f), "utf8"), { window: { addHVACExamQuestions: (e, list) => list.forEach((r) => { rows[r[0]] = r; }) } });
}

const result = { ...existing };
const made = [];
let skippedLow = 0, skippedPhrase = 0, skippedNoSection = 0;
for (const [id, ref] of Object.entries(links)) {
  if (existing[id] || !explanations[id] || !rows[id]) continue;
  const [cid, sec] = String(ref).split("#");
  const section = sec ? byId.get(cid)?.sections[Number(sec) - 1] : null;
  if (!section) { skippedNoSection += 1; continue; }
  const lines = linesOf(section);
  if (!lines.length) { skippedNoSection += 1; continue; }
  const row = rows[id];
  const query = vector([row[3], row[4][row[5]], explanations[id]].join(" "));
  const scored = lines.map((line, i) => ({ line, i, score: cosine(query, vector(line)) })).sort((a, b) => b.score - a.score);
  if (scored[0].score < MIN_SCORE) { skippedLow += 1; continue; }
  const picks = [scored[0]];
  if (scored[1] && scored[1].score >= scored[0].score * SECOND_RATIO && scored[1].score >= MIN_SCORE) picks.push(scored[1]);
  const phrases = [];
  for (const p of picks) {
    const phrase = phraseFor(p.line, lines.filter((_, i) => i !== p.i));
    if (phrase) phrases.push(phrase);
  }
  if (!phrases.length) { skippedPhrase += 1; continue; }
  result[id] = phrases.length === 1 ? phrases[0] : phrases;
  made.push({ id, ref, score: scored[0].score, phrases, line: scored[0].line });
}

console.log(`링크 ${Object.keys(links).length} · 기존 문구 ${Object.keys(existing).length} · 새로 ${made.length}`);
console.log(`건너뜀 — 닮음 ${MIN_SCORE} 미만 ${skippedLow}, 문구를 못 자름 ${skippedPhrase}, 절 없음 ${skippedNoSection}`);
if (sampleCount) {
  const pick = [...made].sort(() => Math.random() - 0.5).slice(0, sampleCount);
  for (const m of pick) console.log(`\n${m.id} → ${m.ref} (${m.score.toFixed(2)})\n  Q: ${String(rows[m.id][3]).slice(0, 70)}\n  문구: ${m.phrases.join(" | ")}\n  줄: ${m.line.slice(0, 110)}`);
}
if (dry) process.exit(0);

// 절 순서로 묶어 다시 쓴다
const sectionTitle = (ref) => {
  const [cid, sec] = ref.split("#");
  const c = byId.get(cid);
  return `${c.title} › ${String(c.sections[Number(sec) - 1].heading).replace(/^\s*\d+\.\s*/, "")}`;
};
const order = new Map();
chapters.forEach((c, ci) => c.sections.forEach((_, si) => order.set(`${c.id}#${si + 1}`, ci * 1000 + si)));
const groups = new Map();
for (const id of Object.keys(result).sort()) {
  const ref = links[id];
  if (!groups.has(ref)) groups.set(ref, []);
  groups.get(ref).push(id);
}
const header = fs.readFileSync(marksPath, "utf8").split("window.addHVACTheoryMarks(")[0];
const body = [...groups.keys()].sort((a, b) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9)).map((ref) => {
  const entries = groups.get(ref).map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(result[id])}`);
  return `  // ${sectionTitle(ref)}\n${entries.join(",\n")}`;
}).join(",\n\n");
fs.writeFileSync(marksPath, `${header}window.addHVACTheoryMarks({\n${body}\n});\n`);
console.log(`썼다: ${path.relative(repo, marksPath)} (${Object.keys(result).length}문항)`);
