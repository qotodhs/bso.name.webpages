// 기출문제 해설 로더
// 해설을 작성한 회차 파일만 여기에 추가하면 됩니다.
// 해설이 없는 문항은 questions.js 가 정답 보기 내용을 담은 안내문으로 대체합니다.
const hvacExplanationBase = new URL("./", document.currentScript.src);
const hvacExplanationVersion = new URL(document.currentScript.src).searchParams.get("v");
// source-incomplete.js 를 먼저 두어, 나중에 작성한 회차별 파일이 덮어쓰도록 한다.
[
  "source-notes.js",
  "source-incomplete.js",
  "figures.js",
  "theory-links.js",
  "theory-marks.js",
  "20030316.js",
  "20030525.js",
  "20030810.js",
  "20040307.js",
  "20040523.js",
  "20040808.js",
  "20050529.js",
  "20060305.js",
  "20060806.js",
  "20080511.js",
  "20080727.js",
  "20090301.js",
  "20090510.js",
  "20090726.js",
  "20100307.js",
  "20100509.js",
  "20100725.js",
  "20110320.js",
  "20110612.js",
  "20110821.js",
  "20120304.js",
  "20120826.js",
  "20130310.js",
  "20130602.js",
  "20130818.js",
  "20140302.js",
  "20140525.js",
  "20140817.js",
  "20150308.js",
  "20150531.js",
  "20150816.js",
  "20160306.js",
  "20160508.js",
  "20160821.js",
  "20170305.js",
  "20170507.js",
  "20170826.js",
  "20180304.js",
  "20180428.js",
  "20180819.js",
  "20190303.js",
  "20190427.js",
  "20190804.js",
  "20200606.js",
  "20200822.js",
  "20200926.js",
  "20210307.js",
  "20210515.js",
  "20210814.js",
  "20220305.js",
  "20220424.js"
].forEach((filename) => {
  const url = new URL(filename, hvacExplanationBase);
  if (hvacExplanationVersion) url.searchParams.set("v", hvacExplanationVersion);
  const src = url.href;
  document.write(`<script src="${src}"><\/script>`);
});
