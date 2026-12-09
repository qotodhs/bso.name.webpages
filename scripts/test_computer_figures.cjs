// Run with Node.js, playwright and Chrome.
const fs=require('fs'),path=require('path'),vm=require('vm'),http=require('http'),assert=require('assert');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=path.join(root,'bwr/study/computer');
const w={};const context={window:w};
for(const file of ['past-questions.js','predicted-questions.js','concepts/concept-data.js'])vm.runInNewContext(fs.readFileSync(path.join(base,file),'utf8'),context);
const qs=[...w.BWR_PAST_QUESTIONS,...w.BWR_PREDICTED_QUESTIONS];
assert.equal(new Set(qs.map(q=>q.id)).size,qs.length);
assert.equal(new Set(w.BWR_CONCEPTS.map(c=>c.id)).size,w.BWR_CONCEPTS.length);
for(const q of qs)assert(q.c.length===4&&Number.isInteger(q.a)&&q.a>=0&&q.a<4,q.id);
const records={};w.addBWRExplanations=r=>Object.assign(records,r);
const index=fs.readFileSync(path.join(base,'explanations/index.js'),'utf8');
const files=Array.from(index.matchAll(/"([0-9a-z]+\.js)"/g),m=>m[1]);
for(const file of files)vm.runInNewContext(fs.readFileSync(path.join(base,'explanations',file),'utf8'),context);
const ids=new Set(qs.map(q=>q.id)),concepts=new Set(w.BWR_CONCEPTS.map(c=>c.id));
for(const [id,r]of Object.entries(records)){
 assert(ids.has(id),id);assert(concepts.has(r.conceptId),id);
 for(const f of r.figures||[]){assert(f.alt);assert(fs.existsSync(path.resolve(base,'explanations',f.src)),f.src);}
}
const target=w.BWR_PAST_QUESTIONS.find(q=>q.id==='past-20180901-28');
assert.equal(target.a,3);assert.equal(Math.pow(5,3),125);
assert.equal(9%2,1);assert.equal('C'.charCodeAt(0)-64,3);assert.equal(Math.trunc(8.73),8);
const fixture=[target,w.BWR_PAST_QUESTIONS.find(q=>q.id==='past-20200704-02')];
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 let p=path.resolve(root,'.'+pathname);
 if(!p.startsWith(root+path.sep))return res.writeHead(403).end();
 try{
  if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');
  const ext=path.extname(p);res.setHeader('Content-Type',({'.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.html':'text/html; charset=utf-8'})[ext]||'application/octet-stream');
  res.end(fs.readFileSync(p));
 }catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1280,height:900}});
  await ctx.addInitScript(()=>{Math.random=()=>0.999;});
  await ctx.route('**/past-questions.js',r=>r.fulfill({contentType:'application/javascript',body:'window.BWR_PAST_QUESTIONS='+JSON.stringify(fixture)}));
  await ctx.route('**/predicted-questions.js',r=>r.fulfill({contentType:'application/javascript',body:'window.BWR_PREDICTED_QUESTIONS=[]'}));
  const page=await ctx.newPage(),errors=[],failures=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))failures.push(r.url());});
  const origin='http://127.0.0.1:'+server.address().port;
  async function imageCheck(){
   const img=page.locator('.explanation-figure img').first();
   await img.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>{const i=document.querySelector('.explanation-figure img');return i&&i.complete&&i.naturalWidth>0;});
   assert((await img.getAttribute('alt')).includes('C5'));
   for(const width of [1280,390]){
    await page.setViewportSize({width,height:900});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
   }
  }
  await page.goto(origin+'/bwr/study/computer/flashcards/');
  await page.locator('#startPractice').click();
  assert.equal(await page.locator('.explanation-figure').count(),0);
  await page.locator('#answers button').nth(0).click();
  await imageCheck();
  await page.screenshot({path:path.join(root,'..','excel-visual-mobile.png'),fullPage:true});
  await page.setViewportSize({width:1280,height:900});
  await page.screenshot({path:path.join(root,'..','excel-visual-desktop.png'),fullPage:true});
  await page.locator('#nextQuestion').click();
  assert.equal(await page.locator('.explanation-figure').count(),0);
  await page.locator('#answers button').nth(fixture[1].a).click();
  assert.equal(await page.locator('.explanation-figure').count(),0);
  const escaped=await page.evaluate(()=>{
   const render=window.BWR_EXPLANATION_FIGURES_HTML;
   return [render({figures:[{src:'javascript:alert(1)',alt:'x'}]}),render({figures:[{src:'../figures/excel-function-results.png',alt:'"><script>bad</script>',caption:'<b>text</b>'}]})];
  });
  assert.equal(escaped[0],'');assert(!escaped[1].includes('<script>'));assert(escaped[1].includes('&lt;b&gt;'));
  await page.goto(origin+'/bwr/study/computer/wrongnote/');
  await imageCheck();
  await page.goto(origin+'/bwr/study/computer/exams/');
  await page.locator('#startMock').click();
  assert.equal(await page.locator('.explanation-figure').count(),0);
  for(let i=0;i<2;i++){
   const title=await page.locator('#questionTitle').textContent();
   const q=fixture.find(item=>item.q===title);
   await page.locator('#answers button').nth(q.id===target.id?0:q.a).click();
   assert.equal(await page.locator('.explanation-figure').count(),0);
   await page.locator('#nextQuestion').click();
  }
  const illustrated=page.locator('#reviewList details').filter({has:page.locator('.explanation-figure')});
  if(!(await illustrated.getAttribute('open')) && !(await illustrated.evaluate(e=>e.open)))await illustrated.locator('summary').click();
  await imageCheck();
  await ctx.route('**/concept-data.js',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync(path.join(base,'concepts/concept-data.js'),'utf8')+'\nwindow.BWR_CONCEPTS=window.BWR_CONCEPTS.filter(c=>c.id==="math-power-mod");'}));
  await page.goto(origin+'/bwr/study/computer/concepts/');
  await page.locator('#flashcard').click();
  await imageCheck();
  const popup=page.waitForEvent('popup');await page.locator('.explanation-figure a').click();const original=await popup;
  await original.waitForLoadState();assert(original.url().endsWith('/figures/excel-function-results.png'));await original.close();
  assert(await page.locator('#conceptDetails').isVisible());
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  console.log('PASS: '+qs.length+' questions, '+Object.keys(records).length+' explanations, figures and concept references; 4 screens; no pre-answer reveal or stale images; desktop/mobile; full-size link; safe text; no browser/HTTP errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
