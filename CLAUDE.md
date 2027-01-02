# bso.name — 작업 지침

GitHub Pages 정적 사이트. `main` 에 병합되면 자동 배포된다.

현재 진행 중인 일은 **공조냉동기계기사 기출문제 해설 작성**이다. 아래는 그 작업의 규칙이다.

## 디렉터리

```
study/HVAC/
  engicert/            문제은행 (풀이 화면)
    questions.js       로더. 해설·안내문을 문제에 붙인다
    question-data/history/YYYYMMDD.js   기출 51회차, 5,060문항
    question-images/history/YYYYMMDD/   원본 스캔 이미지
    explanations/
      index.js         작성한 회차 파일 목록. 새 파일은 여기 등록
      source-notes.js  원문 자료가 유실된 문항 안내문
      source-incomplete.js  그 문항들의 해설 (회차 파일보다 먼저 로드)
      theory-links.js  문항별 '관련 이론 보기' 대상 { 문항 ID: "chapterId#절번호" }
      theory-marks.js  그 절에서 칠해 보여 줄 근거 문구 { 문항 ID: "문구" | ["문구", …] }
      YYYYMMDD.js      회차별 해설
  theory/              이론 노트
    theory.js          로더 + 데이터 형식 주석(정본) + THEORY_DATA_VERSION
    app.js             왼쪽 목차(과목 > 파트 > 챕터) + 챕터 하나씩 보기 + 절 단위 검색
    theory-data/0{1..4}-*.js   4과목 49챕터 225절
```

## 이론 노트 작성 규칙

절은 **핵심 → 자세히** 두 층으로 보인다. 형식은 `theory.js` 상단 주석이 정본이다.

```
핵심   formulas → key(판별 기준 한 줄) → core(핵심 문장 몇 줄)   외울 것을 먼저
자세히 body → figures → table → points[{title, items}] → list    왜 그런지·어떻게 쓰는지
끝     traps(함정) → tip → see(함께 보기 "chapterId#절번호")
```

- **새 내용을 절 끝에 덧붙이지 않는다.** 판별 기준이면 `key`, 외울 사실이면 `core`,
  함정·단골 오답이면 `traps`, 부연이면 `points` 의 맞는 소제목 아래에 넣는다.
  예전에는 문항을 풀 때마다 `list` 끝에 붙여 15개짜리 목록이 생겼고 읽히지 않았다
- 공식부터 내밀면 비약이 되는 절(개념을 먼저 세워야 하는 절)만 `lead: "body"`
- 절 제목에 번호를 적지 않는다(렌더러가 붙인다). `list` 는 7개 이하, 넘으면 `points`
- 챕터 제목은 해설이 "'…' 단원" 으로 인용하므로 바꾸지 않는다
- 과목이 다른 같은 주제는 옮기지 말고 `see` 로 잇는다. 절 순서를 바꾸면 그 절을 가리키는 `see` 번호도 고친다
- `app.js`·데이터 형식을 바꾸면 `theory.js` 의 `THEORY_DATA_VERSION` 과 `index.html` 의 `?v=` 를 함께 올린다.
  화면과 데이터가 다른 판으로 캐시되면 새 필드가 통째로 빠져 보인다

```bash
node scripts/validate_hvac_theory.mjs                       # 구조·see 대상·단원 인용
node scripts/validate_hvac_theory.mjs --baseline origin/main # 문장을 옮기기만 했는지(사라진 문장 0)
```

`--baseline` 은 문장 단위로 대조하므로 bullet 을 판별 기준·핵심·함정으로 쪼개 옮겨도 통과하고,
한 글자라도 고쳐 쓰면 그 문장이 '사라진 문장' 으로 잡힌다. 내용을 일부러 고친 경우에는 그 목록이
고친 문장뿐인지 확인한다.

## 문제 데이터 형식

`[id, subject, subjectLabel, question, choices[4], answerIndex, images[], choiceImages[4]?]`

`choiceImages` 는 **보기가 그림인 문항에만** 붙이는 선택 항목이다. 없으면 지금까지처럼 `choices` 문구를 렌더링하므로 기존 행은 그대로 둬도 된다. 붙일 때도 `choices` 에는 그림을 말로 옮긴 문구를 남긴다 — `img` 의 `alt` 와 정답 피드백·결과 리뷰에서 그 문구를 쓴다. 보기가 그림뿐인 문항이 아직 308건 남아 있다(choiceImages 12건 처리 완료). 보기가 수식이나 도시기호처럼 **말이나 LaTeX 로 옮길 수 있는 것**이면 이미지를 붙이지 말고 그렇게 처리하는 편이 낫다.

지문(`question`)이 이미지로만 갖고 있던 **보기 박스나 표**는 텍스트로 옮길 수 있다. 지문 첫 줄 뒤에
`\n` 으로 줄을 이어 `> ` 로 시작하는 줄은 보기 박스(`>   (가) …` 처럼 두 칸 이상 들여 쓰면 하위 항목),
`|` 로 시작하는 줄은 표(첫 줄 머리글, 둘째 줄 `|---|` 구분선)로 그린다. 칸 안의 `$...$` 도 렌더링된다.
규칙은 `questions.js` 의 `HVAC_formatQuestion` 이 정본이고 문제은행·결과 리뷰·오답노트가 함께 쓴다.
예: `HVAC-20220424-010`(㉠~㉣ 절차서 보기 박스, 보기는 `㉠`~`㉣`), `HVAC-20200926-023`(표 두 개 —
`|` 줄이 이어지면 한 표로 합쳐지므로 표 사이에 빈 줄을 둔다). 원본에 선도·회로도가 함께 있으면
표만 텍스트로 옮기고 이미지는 그림 부분만 크롭해 남긴다.

`answerIndex` 는 **0부터** 센다. `answer: 2` 는 ③이다. 이걸 "2번"으로 읽어 정답을 잘못 판단한 적이 있다.

## 해설 작성 규칙

- **200~300자.** 넘으면 개념은 이론으로 빼고 해설에서는 그 단원을 가리킨다.
- **보기 4개를 모두 짚는다.** 정답 근거 + 나머지 셋이 각각 왜 아닌지. 단, 오답이 그냥 다른 숫자인 계산·법령 문항은 예외.
- **계산 문항은 함정을 명시한다.** "√3을 빠뜨리면 659가 나와 ④에 걸린다" 식으로.
- **판별 기준을 앞세운다.** 네 개를 따로 외우게 하지 말고, 하나의 기준에서 갈리는 것으로 묶는다.
- 수식은 `$...$` 안에 LaTeX. engicert·theory 모두 KaTeX가 붙어 있어 문제·보기·해설 전부 렌더링된다.
- **순서가 있는 개념은 줄을 나눠 쓴다.** 해설도 지문과 같은 서식(`HVAC_formatQuestion`)으로 그리므로
  `\n` 으로 줄을 바꾸고 `> ` 줄로 단계 박스를 만들 수 있다. 판별 기준 한 줄 → `>` 단계 박스 → 정답 → 나머지 보기 순.
  예: 보일러 출력 계열(`HVAC-20060305-048` 등 8문항, 1단 정미 → 2단 상용 → 3단 정격 → 4단 과부하).
  분량은 박스 안 글자까지 세되 300자를 조금 넘는 정도는 둔다
- `\ohm` 은 KaTeX에 없다. `\Omega` 를 쓴다.
- `\,^\circ` 는 KaTeX 파싱 오류다(`\,` 에 위첨자가 붙는다). `\,{}^\circ\mathrm{C}` 로 쓴다.

## 해설·이론에 그림 붙이기

선도처럼 말로는 안 되는 것은 SVG 로 그려 `study/HVAC/figures/` 에 둔다.
풀이 화면과 이론 노트가 같은 파일을 쓴다(두 페이지 모두 `../figures/…` 로 닿는다).

- 해설: `explanations/figures.js` 에 `{ 문항 ID: [{ src, alt, caption }] }` 로 등록하면
  해설 문단 아래와 결과 리뷰에 붙는다. 같은 계열 문항은 같은 그림을 함께 건다
- 이론: 절(section)에 `figures: [{ src, alt, caption }]`
- 사이트가 라이트 테마뿐이라 SVG 는 흰 배경을 깔고 `width`·`height` 를 준다
- 지금 있는 그림: `ph-condensing-rise.svg`(응축온도 상승 11문항), `ph-evaporating-drop.svg`(증발온도 저하 7문항),
  `duct-pressure-expansion.svg`(덕트 확대부 전압·정압·동압, 이론 energy-duct#1 + 1문항),
  `radiator-symbol.svg`(방열기 도시기호, 이론 maint-drawing#5),
  `boiler-types.svg`(보일러 형식 7종 개략 단면, 이론 energy-boiler#1 + 1문항),
  `diode-or-and.svg`(다이오드 OR·AND 회로, 이론 safety-logic#1),
  `expansion-valves.svg`(팽창장치 6종, 이론 design-evaporator#2 + 14문항),
  `dc-motor-torque.svg`(직류전동기 여자 방식별 토크 특성, 이론 safety-motor#2 + 2문항),
  `water-loops.svg`(냉각수·냉수·온수 계통이 어디를 도는지, 이론 energy-ahu#1 + 4문항),
  `air-washer.svg`(에어와셔 루버·세정실·엘리미네이터·플러딩 노즐, 이론 energy-ahu#9 + 14문항),
  `boiler-output-ladder.svg`(보일러 출력 정미·상용·정격·과부하 사다리, 이론 energy-boiler#2 + 8문항)
- 지문 그림이 처음부터 빠진 문항은 kinz.kr 의 회차 페이지(`/exam/…`)에서 원래 그림을 '보기만' 하고,
  같은 배치로 SVG 를 다시 그려 `question-images/history/YYYYMMDD/qNNN-1.svg` 에 둔다(파일을 가져오지 않는다).
  지금까지 20220424-022(중간냉각기), 20120304-079·20200822-063(다이오드 OR),
  20220424-047·20190303-069(직류전동기 토크 특성 — 생성 스크립트 없이 곡선식으로 그렸다),
  20040307-048(선도 8방향 — 원래 이미지는 위가 잘려 있었다)
- 사진·도해를 웹에서 가져오는 것은 자유 라이선스(Wikimedia Commons 등)만 가능한데, 찾아보면
  대개 19세기 기관차·선박용이라 시험의 형식과 맞지 않는다. 그럴 때는 개략도를 직접 그린다
- 선도 7장은 `node scripts/build_hvac_charts.js` 가 계산해서 그린다(손으로 고치지 말고 스크립트를 고쳐 다시 생성):
  `psychro-chart-reading.svg`(energy-psychrometrics#1), `psychro-processes.svg`(#2),
  `ph-diagram-reading.svg`(design-refrig-cycle#2), `pv-processes.svg`(design-thermo-1#4),
  `ts-processes.svg`(design-thermo-2#3), `otto-diesel-pv.svg`(design-power-cycle#2), `rankine-ts.svg`(design-power-cycle#4).
  습공기선도는 실제 식으로, p-h·T-s 돔은 모양만 맞춘 개략도다. 출판된 선도는 저작권이 있어 가져오지 않는다
- 상호작용 선도: 절에 `interactive: "psychro" | "pv" | "ph"` 를 적으면 그림 아래에 '직접 움직여 보기' 가 붙는다
  (`theory/interactive.js`, 지금 energy-psychrometrics#1·design-thermo-1#4·design-refrig-cycle#5).
  `ph` 는 R-134a 포화표(CoolProp, ASHRAE 기준)를 보간하고 과열증기만 정압비열 일정 근사다. 종류를 늘리면
  `HVAC_INTERACTIVE` 에 mount 함수를 더하고 검사기의 허용 목록도 함께 고친다

## 문항 하나를 받으면

1. **관련 문항을 먼저 전수 검색한다.** 같은 내용이 여러 회차에 반복 출제된다(피드백 효과 13건, 속도제어 14건, 전구 직렬 4건). 찾아서 **한꺼번에** 작성한다. 함정이 회차마다 다르므로 복붙하지 말고 각 문항 표현에 맞춰 쓴다.
2. 그림 문항은 **반드시 원본 이미지를 읽는다.** `Read` 로 열린다. 추론하지 말 것.
3. 이론에 해당 내용이 있는지 확인하고, 없으면 **이론에 먼저 넣는다.** 넣을 자리는 위 '이론 노트 작성 규칙'대로 고른다.
4. 그 절을 `explanations/theory-links.js` 에 계열 문항 전부와 함께 등록한다. 등록하지 않은 문항의
   '관련 이론 보기' 는 과목의 첫 챕터로 가 버린다. 해설이 있는 문항은 2026-11-08 에 전부 등록했고
   (2,503건). 맞는 절이 없던 문항은 절을 새로 만들어 모두 절 단위로 걸었다(2,506건).
   절을 중간에 끼워 넣으면 그 챕터의 뒷번호 링크가 한 칸씩 밀리므로 함께 고친다.
   같은 연결을 거꾸로도 쓴다 — 이론 노트가 절마다 '이 절의 기출 N문항 풀기' 를 그리고,
   문제은행은 `?theory=chapterId#절번호`(또는 `?theory=chapterId` 로 챕터 전체)를 받아 그 문항만 연다. 대상 챕터·절이 실재하는지는
   `validate_hvac_theory.mjs` 가 확인하므로, 절 순서를 바꾸면 이 파일의 번호도 함께 고친다
5. 근거가 절의 어느 줄인지 `explanations/theory-marks.js` 에 문구로 적는다. 문제은행이 `?mark=` 로
   넘기면 이론 노트가 그 문구가 든 줄(판별 기준·핵심·공식 행·표 행·목록·함정)을 노랗게 칠하고 첫 줄로
   스크롤한다. 사용자가 '관련 이론 보기' 로 가서 어디를 봐야 할지 몰랐던 데서 나왔다(2027-01-02).
   문구는 수식이 아닌 글자로, 그 절에 그대로 있어야 한다 — 검사기가 없는 문구를 잡는다.
   문구가 없는 문항도 도착한 절 제목은 잠깐 칠해진다. 기존 해설 문항은
   `node scripts/build_hvac_theory_marks.mjs` 가 닮은 줄로 채웠고(2,912 / 3,351), 새 문항은 손으로 적거나
   이 스크립트를 다시 돌린다(있는 문구는 건드리지 않는다). 절 내용을 고치면 검사기가 사라진 문구를 잡는다

## 데이터 결함 — 자주 나오는 네 가지

**정답 노출 이미지** — 보기와 정답(●)이 찍힌 이미지가 붙어 있다. `dwebp -crop x y w h` 로 잘라낸다. 회로도와 보기가 한 장에 있으면 지우지 말고 크롭.

**첨자 유실** — `저항 R 과 R 의 값? 1 5` 는 `R₁과 R₅`다. 흩어진 숫자를 순서대로 되붙인다. 문제 120건·보기 116건이 남아 있다(아래 패턴으로 센 값).

```bash
# 한 자리 숫자가 공백으로만 구분되어 2개 이상 연달아 나오면 첨자 유실 의심
node -e "…/(?:^|[^0-9.])\d( \d){1,}(?![0-9.])/ 로 question·choices 스캔…"
```
 **일괄 정규식 금지** — 문장마다 판단이 필요하다.

**정답 오류** — `임의 정답 1번으로 설정하였습니다` 같은 주석이 붙은 문항이 있다. 다른 회차의 동일 문제를 찾으면 대개 해결된다.

**빈 이미지** — 110 B짜리 빈 스트립 25장. **참조는 지웠지만 파일은 아직 남아 있다.**
참조 없는 이미지 37장(빈 이미지 25장 + 보기만 잘라낸 조각들)에 포함된다.
추가 발견 시 `find ... -size -120c`.

## 데이터 편집 시 주의

문자열 치환으로 문제 데이터를 고칠 때 **배열 경계를 삼키기 쉽다.** `","` 로 split 했다가 보기 배열의 여는 `["20` 을 날린 적이 있다. 반드시 고유한 전체 문자열로 치환하고, 치환 후 구조를 검증한다.

해설 파일 끝에 항목을 덧붙일 때 **마지막 기존 항목에는 콤마가 없다.** 콤마 없이 이어 붙이면 JS가 앞 항목의 문자열과 새 항목의 ID·본문을 한 덩어리로 읽어 객체가 조용히 깨진다 — 에러도 안 나고 해설만 사라진다. 붙이기 전에 콤마를 넣고, 아래 로더 검증으로 항목 수가 늘었는지 확인한다.

## 검증 (커밋 전 필수)

브라우저는 `explanations/index.js` 를 **집요하게 캐시한다.** 화면 확인이 안 되면 Node로 로더를 시뮬레이션하는 쪽이 확실하다.

```bash
# 로더 재현 + 해설 적용 수 + 정답 번호 불일치
cd study/HVAC/engicert && node -e "
const fs=require('fs');
global.window={HVAC_QUESTION_BANK:[],HVAC_EXPLANATIONS:{},HVAC_SOURCE_NOTES:{}};
window.addHVACExplanations=(r)=>Object.assign(window.HVAC_EXPLANATIONS,r);
window.addHVACSourceNotes=(r)=>Object.assign(window.HVAC_SOURCE_NOTES,r);
window.addHVACExplanationFigures=()=>{};
window.addHVACTheoryLinks=()=>{};
window.addHVACTheoryMarks=()=>{};
const idx=fs.readFileSync('explanations/index.js','utf8');
[...idx.matchAll(/\"([0-9a-z-]+\.js)\"/g)].map(m=>m[1]).forEach(f=>eval(fs.readFileSync('explanations/'+f,'utf8')));
const exp=window.HVAC_EXPLANATIONS, marks=['①','②','③','④']; let bad=[];
window.addHVACExamQuestions=(e,rows)=>rows.forEach(r=>{
  const x=exp[r[0]]; if(!x) return;
  const m=[...x.matchAll(/([①②③④])\s*(?:이|가)?\s*(?:정답|옳)|정답은?\s*([①②③④])/g)];
  const c=new Set(); m.forEach(g=>{const v=g[1]||g[2]; if(v) c.add(marks.indexOf(v));});
  if(c.size && !c.has(r[5])) bad.push(r[0]);
});
const p='question-data/history/';
fs.readdirSync(p).filter(f=>f.endsWith('.js')&&f!=='index.js').forEach(f=>eval(fs.readFileSync(p+f,'utf8')));
console.log('해설:', Object.keys(exp).length, '| 정답 불일치:', bad);
"
```

`틀린 것은?` 유형에서 "①은 옳다"를 정규식이 오탐한다. 알려진 오탐 3건: `HVAC-20120826-070`, `HVAC-20220424-013`, `HVAC-20090726-079`(해설 본문의 "기존 임의 정답 ①" 이라는 표현에 걸린다).

수식 전수 컴파일 때도 오탐이 하나 있다. `\begin{cases}` 안의 `\\` 는 행 구분자라 정상이므로, 이스케이프 오류를 찾는 검사에서 `\begin{` 이 있는 식은 건너뛴다.

이 밖에:
- 계산 문항은 **Node로 독립 검산**해 기록된 정답과 대조
- 수식은 브라우저에서 `katex.renderToString(expr, {throwOnError:true})` 전수 컴파일
- 문제 데이터를 건드렸으면 5,060행 구조 검증(보기 4개·정답 인덱스·이미지 배열)과 깨진 이미지 참조 0건 확인

## 커밋

브랜치 `agent/<주제>` → 검증 → PR → 병합. `git add` 는 **디렉터리째 담지 말고** 건드린 파일만. 사용자의 미커밋 작업이 섞여 들어간 적이 있다.

**배포 판 번호.** 데이터·해설을 고쳐 올릴 때는 `engicert`·`theory`·`wrongnote` 세 `index.html` 의
`?v=` 와 `theory.js` 의 `THEORY_DATA_VERSION` 을 같은 새 값(날짜, 같은 날 두 번째면 `2026-11-09b`)으로 올린다.
`questions.js` 가 자기 `?v=` 를 해설·문항 데이터 120개 파일에 그대로 붙이므로, 이것만 올리면
사용자 브라우저가 예전 파일을 쓰지 않는다. 올리지 않으면 배포 후에도 예전 해설·이론 링크가 보인다.
이미 열려 있던 탭은 `questions.js` 끝의 새 판 알림이 맡는다. 탭으로 돌아올 때와 15분마다 그 페이지 HTML 을
캐시 없이 다시 받아 `questions.js?v=` 가 달라졌으면 '새로고침' 띠를 띄운다. 그래서 세 `index.html` 의
`questions.js?v=` 를 올리지 않으면 이 알림도 뜨지 않는다. 사용자가 고친 문항을 예전 모습 그대로 다시
보내면(2027-01-02 에 네 번 연달아) 대개 며칠 열어 둔 탭이다

## 과목 매핑 (2025년 출제기준)

시험이 5과목에서 4과목으로 바뀌었다. 옛 회차의 `subjectLabel` 은
그대로 두고 `subject` 코드만 새 과목에 맞춘다.

| 코드 | 새 과목 | 옛 과목 |
|---|---|---|
| `energy` | 1과목 에너지관리 | 3과목 공기조화 (+ TAB) |
| `design` | 2과목 공조냉동설계 | 1과목 기계열역학 + 2과목 냉동공학 |
| `safety` | 3과목 시운전 및 안전관리 | 4과목 전기제어공학 (+ 관련법규·안전관리) |
| `maintenance` | 4과목 유지보수 공사관리 | 5과목 배관일반 (+ 오버홀·수질관리·덕트·도면) |

문항별로 엄밀히 나누지 않고 옛 과목 단위로 크게 잡는다. 현재
design 2000 / 나머지 각 1020 문항이다. 심화 문제의 `ncs` 는
그대로 두되, 모의고사는 `EXAM_SUBJECT_KEYS` 가 네 과목만 쓰므로
자동으로 제외된다.

## 진행 상황 (2026-08-22)

숫자는 모두 `origin/main` 기준이다. 워킹트리에는 다른 세션의
미커밋 작업이 섞여 있을 수 있으므로 세기 전에 어느 쪽을 보는지 정한다.

- 이론 49챕터 225절 — 4과목 전부 작성 완료. 2026-11-05 에 전 챕터를
  '핵심 → 자세히' 형식과 과목별 파트(3~4개)로 재배치했다. 문항을 풀다 이론에
  없는 내용을 만나면 계속 절을 늘리고 있다
- 해설 **1,596 / 5,060 (31.5 %)**
- 회차 완료: 2021-08-14(100), 2022-03-05(80), 2022-04-24(80)
- 나머지는 사용자가 보내는 문항 + 관련 문항 단위로 진행 중
- 회차 전체를 채울 때의 우선순위는 **최신순**

한 문항을 받으면 계열 전체가 딸려 나온다. 실제로 1문항 요청이
평균 10~20건 작업으로 이어졌고, 그때마다 이론에 절이 하나씩 붙었다.
계열을 하나로 묶는 **판별 기준 한 줄**을 찾아 해설과 이론에 함께
심어 두는 것이 이 작업의 핵심이다.

남아 있는 데이터 결함:

- **`임의 정답` 주석 48건.** 다른 회차의 쌍둥이 문항과 대조하면
  가려낼 수 있다. 지금까지 처리한 것 중 기록된 인덱스가 이미
  맞았던 경우(20090726-076·040)와 실제로 틀렸던 경우
  (20090726-060·052·038·026)가 있었다. 계산으로 검산이
  되는 문항이면 그쪽이 더 확실하다. 고칠 때는 `answerIndex` 와 함께
  **지문의 안내문도 지우고**, 해설에 무엇으로 확인했는지 적는다.
- **보기가 이미지뿐인 문항 308건.** `choiceImages` 로 처리하되,
  수식·도시기호처럼 텍스트로 옮길 수 있으면 그쪽이 낫다.
- **첨자 유실 문제 120건·보기 116건.**
- **정답(●)이 찍힌 이미지.** 지금까지 114장을 처리했다(2022-04-24 회차는 전부 정리). 도해가 없으면
  삭제, 도해가 있으면 보기 행만 크롭한다. 아직 상당수 남아 있고,
  회차 작업을 할 때마다 그 문항의 이미지를 함께 확인하는 편이 빠르다.
- **참조 없는 이미지 37장.** 빈 이미지 25장과 보기만 잘라낸 조각들이다.
  화면에는 나오지 않으므로 급하지 않다.
- **원문 유실 25건.** `source-notes.js` 에 안내문, `source-incomplete.js`
  에 해설을 넣는다. 안내문만 있고 해설이 없는 문항이 없도록
  검증에서 함께 확인한다.

## 여러 세션이 동시에 작업할 때

같은 회차 파일에 두 세션이 각각 해설을 추가하면 `git add <파일>` 이
상대의 미커밋 작업까지 통째로 삼킨다. 이 환경에서는 `git add -p` 를
쓸 수 없으므로, 커밋 전에 파일이 섞였는지부터 확인한다.

```bash
# 해설 파일: 이번에 추가된 ID 중 HEAD 에 없는 것 = 다른 세션의 작업
git diff explanations/YYYYMMDD.js | grep '^+  "HVAC' | grep -o 'HVAC-[0-9-]*'

# 문제 데이터(한 줄 파일): 어느 문항의 행이 바뀌었는지 행 단위로 대조
git show HEAD:<경로> > /tmp/head.js
node -e "…두 파일을 eval 해 행별 JSON 비교…"
```

섞인 파일을 통째로 두면 작업의 대부분이 커밋되지 않는다. 실제로
해설 파일 46개 중 38개가 섞여 있었다. 그럴 때는 **인덱스를 직접
조립**한다. 워킹트리는 양쪽 작업을 그대로 둔 채, 인덱스에만 내 것을
올리는 방법이다.

1. `explanations` 디렉터리를 통째로 백업한다(중간에 실패하면 상대
   작업이 날아간다)
2. 파일마다 `origin/main` 텍스트를 가져와, **내가 새로 넣은 항목은
   뒤에 붙이고 내가 고친 기존 항목은 값 문자열을 찾아 치환**한다
3. 그 내용을 워킹트리에 잠깐 써 넣고 `git add` 한 뒤, **곧바로 원본을
   복원**한다. 인덱스에는 내 것만, 워킹트리에는 양쪽이 남는다
4. 커밋 후 백업과 `diff -rq` 로 대조해 상대 작업이 온전한지 확인한다

내 항목의 ID 목록은 그 세션에서 쓴 작성 스크립트에서 뽑는 것이 확실하다.
단, 스크립트 안에 **앵커로 쓴 ID 문자열까지 딸려 오므로** 커밋 후
`origin/main` 과 맵 단위로 대조해 유입 0건·누락 0건을 확인한다.

검증은 워킹트리가 아니라 **인덱스에 담긴 트리**에서 돌린다.
워킹트리에는 상대 작업이 섞여 있어 배포될 내용을 보증하지 못한다.

```bash
git archive $(git write-tree) study/HVAC | tar -x -C /tmp/idx
# /tmp/idx 위에서 로더 재현·KaTeX 컴파일·이미지 참조 검사
```

**이미지 삭제와 그 참조를 지우는 데이터 수정은 반드시 함께 커밋한다.**
한쪽만 올리면 깨진 이미지 참조가 배포된다.

작업을 시작하기 전에 대상 문항의 해설·이미지가 이미 처리되었는지
확인한다. 다른 세션이 먼저 끝내 둔 것을 다시 작업한 적이 있고,
사용자가 보낸 문항이 이미 완료된 회차의 것이었던 적도 있다.

## 실기 필답형 — `study/HVAC/practical`

필기 문제은행과 별개 화면이다. 사용자가 과년도 문제를 텍스트로 적어 보내면
데이터로 옮기고 모범답안·채점 포인트·해설을 붙인다.

```
practical/
  practical.js                 로더 + 데이터 형식 주석(정본). 새 시행일 파일은 files 에 등록
  practical-data/YYYYMMDD.js   시행일 하나 = 파일 하나. 문항 ID 는 P-YYYYMMDD-NN
  question-images/원본/YYYYMMDD/  사용자가 넣는 원본 스캔
  index.html app.js styles.css  목록 · 답안 입력 · 모범답안 비교 · 자기채점
```

- 그림·선도가 필요한 문항은 **이미지를 받기 전에 풀지 않는다.** `needs` 에
  필요한 자료를 적어 두면 화면에 '자료 대기'로 뜨고, 사용자에게도 그 목록으로 요청한다
- 모범답안은 `steps`(식 → 대입 → 결과) + `answer` + `check`(자동 확인값)
  + `grading`(채점 포인트). **채점 포인트 합 = 배점**이어야 한다
- 해설은 필기와 같은 규칙(렌더링 기준 200~300자, 함정 명시, 판별 기준 앞세우기)
- 계산은 Node 로 독립 검산한다. 선도에서 읽는 값은 선도 판독값임을 해설에 밝힌다
- 사용자 지문에 제목이 없으므로 `title` 은 내용으로 붙인다

```bash
node scripts/validate_hvac_practical.mjs   # 구조·배점 합·그림·이론 링크·HTML id
```
KaTeX 가 node 에 없어 수식 컴파일은 브라우저에서 `katex.renderToString(…, {throwOnError:true})` 로 돈다.

---

# CKA · CKAD 연습실 — `study/IT/k8s`

공조냉동과는 별개의 학습 공간이다. 실기 시험이라 객관식이 아니라
**과제를 주고 명령·매니페스트를 입력받아 채점**하는 구조로 만들었다.

```
study/IT/k8s/
  index.html        허브 (진도 · 영역 배점)
  hub.js            허브 스크립트
  styles.css        세 화면 공통 스타일
  tasks.js          로더 + 시험·영역 정의(K8S_EXAMS) + 고정 모의고사 세트(K8S_MOCKS)
                    + 과제 형식 주석
  docs.js           공식 문서 고정 링크 + 문서별 검색어(K8S_DOC_HINTS)
                    + 렌더 함수(세 화면이 함께 쓴다)
  task-data/        과제 데이터 8개 파일 (105과제)
  vendor/js-yaml.min.js   매니페스트 채점용 (MIT, 번들)
  practice/
    index.html  app.js   드릴(즉시 채점) · 모의 세션(타이머·일괄 채점)
                         모의 세션은 배점대로 무작위 출제 또는 고정 세트 선택
                         문항별 소요 시간을 재고 통과 시 최고 기록을 남긴다
    grader.js           kubectl 명령 / YAML 매니페스트 채점기
  notes/
    index.html  app.js  notes.js
    note-data/  노트 4개 파일 (10주제 35절)
```

## 과제 형식

`tasks.js` 상단 주석이 정본이다. 요점만:

- 한 과제가 CKA·CKAD 양쪽에 속하되 영역 이름이 다르므로
  `areas: { cka:"workloads", ckad:"deploy" }` 로 시험별 영역을 따로 적는다.
  한쪽을 빼면 그 시험에서 제외된다.
- `type: "command"` 는 `match` 로 채점한다. `argv`(순서만 맞으면 되는
  토큰 열) + `flags`(값·`true`·`{oneOf}`·`{matches}`·`{all}`) +
  `command`(`--` 뒤) + `redirect`(`>` 대상) + `forbid`.
  `match` 를 배열로 주면 그중 점수가 높은 쪽으로 채점한다.
- `type: "manifest"` 는 `checks: [{label, path, equals|matches|contains|oneOf|exists|absent, kind}]`.
  `path` 는 `spec.containers[0].image`, `spec.containers[name=logger].image` 형식.
- 채점 결과는 `{pass, score, checks[]}` 이고 `score` 는 조건 충족 비율이라
  모의 세션의 부분점수로 그대로 쓴다.
- 고정 모의고사는 `K8S_MOCKS` 에 `{id, exam, label, minutes, tasks:[과제 id]}`
  로 적는다. 과제를 새로 만들지 않고 있는 것을 골라 순서만 정하는 구조라,
  세트를 늘리는 비용이 거의 없다. 검증 스크립트가 없는 id 를 잡아 준다.
- 힌트에는 `docs.js` 의 `K8S_DOC_HINTS[과제의 docs]` 를 함께 띄운다
  (`kubernetes.io/docs` 검색창에 칠 영문 키워드 + 그 페이지 링크).
  **새 문서 URL 을 쓰는 과제를 추가하면 여기에 키워드도 등록해야 한다** —
  빠지면 검증에서 실패한다.

채점기는 `k`→`kubectl`, `po/pod/pods` 같은 축약, `-n`/`--namespace=`/`-nweb`,
`deploy/web` 분해, `-it` 묶음, 파이프·리다이렉션을 정규화한다.
같은 플래그를 여러 번 준 경우(`--from-literal`)는 배열로 모은다.

## 실습실 — `study/IT/k8s/lab`

연습실(명령을 문자열로 채점)과 달리, **브라우저 안에서 도는 가짜 컨트롤플레인**에
직접 명령을 쳐서 오브젝트를 만들고 그 **결과 상태로 채점**한다. 정적 호스팅이라
진짜 클러스터를 띄울 수 없어 직접 만들었다.

```
lab/
  index.html  lab.css      3분할 IDE (과제 · 터미널 · 편집기)
  cluster.js               오브젝트 저장소 + 컨트롤러 루프(1초마다 tick)
  kubectl.js               kubectl 구현 + 표/YAML/JSONPath 출력
  shell.js                 메모리 파일시스템 + 유닉스 명령 + 파이프·리다이렉션
  terminal.js              터미널 UI(히스토리·Tab 완성)
  app.js                   랩 구동·타이머·채점
  labs.js  lab-data/*.js   랩 4개 26과제
```

- 컨트롤러는 `tick()` 한 번이 한 바퀴다. 파드는 2~3초 뒤에 Running 이 된다 —
  바로 뜨면 "기다렸다 확인하는" 습관이 안 붙는다.
- 고장은 **이미지 이름으로 판정**한다(`doesnotexist` 등). 어노테이션에 박아 두면
  이미지를 고쳐도 낫지 않아 트러블슈팅 랩이 성립하지 않는다.
- 랩 형식: `{ id, exam, title, minutes, intro, files, seed(c, helpers), solution, tasks }`.
  과제의 `verify(ctx)` 는 `ctx.c`(클러스터)와 `ctx.read(경로)`를 보고
  `true` 또는 `{ok, detail}` 을 돌려준다.
- **과제끼리 서로의 정답을 무너뜨리지 않게 한다.** 처음에 "파드를 만들어라"와
  "그 파드를 지워라"를 같은 랩에 넣어 채점이 영원히 엇갈린 적이 있다.
  지우기·확장 같은 작업은 별도 시드 리소스로 분리한다.

### 검증 (필수)

```bash
node scripts/validate_k8s_lab.mjs
```

랩마다 `solution` 을 가짜 클러스터에서 실제로 실행한 뒤 모든 `verify` 가
통과하는지 본다. 구현되지 않은 kubectl 기능에 기대는 과제와, 시뮬레이터
자체의 버그를 여기서 잡는다(실제로 cordon 된 노드에 스케줄러가 파드를 다시
올리는 버그를 이 검사가 찾았다).

## 검증 (필수)

**모든 과제의 모범답안이 자기 채점 기준을 통과해야 한다.** 과제를 추가하면
반드시 이 검사를 돌린다 — HVAC 의 정답 불일치 검사에 해당한다.

```bash
node scripts/validate_k8s_task_bank.mjs
```

검사 내용: 로더 재현 → ID 중복·필수 필드·`areas` 키 확인 → `docs` 링크가
시험 중 열람이 허용되는 도메인(`kubernetes.io`·`helm.sh`)인지 확인 →
`type: command` 는 `answer` 를 `match` 로 채점, `type: manifest` 는 `answer` 를
`checks` 로 채점해 **전부 pass 인지** 확인 → 영역마다 과제가 1개 이상인지
(모의 세션 표본 조건) → `K8S_MOCKS` 의 과제 id 가 실재하고 그 시험에 속하는지 →
모든 `docs` URL 에 검색 키워드가 등록돼 있는지 →
`app.js` 가 찾는 엘리먼트 ID 가 HTML 에 있는지 →
영역별 분포 출력. `failures` 가 비어 있어야 하고 종료 코드가 0 이어야 한다.

## 남은 일

- 과제 105개(명령 70 · 매니페스트 35), 고정 모의고사 6세트(각 12문항).
  영역별로는 CKA 스토리지(11)와 네트워킹(13)이 아직 얇다. 모의 세션은
  배점 비율대로 뽑으므로 얇은 영역이 반복 출제된다 — 이쪽부터 늘린다
- 노트 10주제. 과제를 늘리다 노트에 없는 개념이 나오면 절을 먼저 추가한다
- 실습실의 kubectl 은 시험에서 쓰는 범위만 구현했다. 지원하지 않는 것은
  조용히 무시하지 말고 "이 실습 환경에서는 …" 이라고 분명히 답하게 해 둔다
- 실습실도 진짜 클러스터는 아니다. 네트워크·런타임·노드 장애는 흉내 내지
  못하므로, 각 화면에 `kind` 로 실제 클러스터를 띄우는 안내를 함께 두었다
