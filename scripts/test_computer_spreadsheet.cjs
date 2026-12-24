// Run with Node.js, playwright and Chrome.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),http=require('http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=path.join(root,'bwr/study/computer'),w={};
vm.runInNewContext(fs.readFileSync(path.join(base,'practice-sheet/sheet.js'),'utf8'),{window:w});
const m=w.BWR_PRACTICE_SHEET.createModel();
const calc=(formula)=>{m.set('F12',formula);return m.get('F12');};
for(const [formula,expected]of [
 ['=MOD(9,2)',1],['=COLUMN(C5)',3],['=ROW(C5)',5],['=TRUNC(8.73)',8],['=POWER(5,3)',125],
 ['=MOD(18,-4)',-2],['=INT(-7.4)',-8],['=TRUNC(-7.4)',-7],['=ROUND(-1.5,0)',-2],
 ['=ROUND(1234,-2)',1200],['=ROUNDUP(-1.23,1)',-1.3],['=ROUNDDOWN(-1.23,1)',-1.2],
 ['=ODD(4)',5],['=ODD(-4)',-5],['=ODD(0)',1],['=EVEN(-5)',-6],
 ['=SQRT(9)',3],['=ABS(-3)',3],['=2+3*4',14],['=2^3^2',512],['=(2+3)*4',20],
 ['=50%*200',100],['="A"&"B"','AB'],['=IF(2>1,125,1/0)',125],['=IF(FALSE,1/0,3)',3],
 ['=MOD(3,0)','#DIV/0!'],['=1/0','#DIV/0!'],['=SQRT(-1)','#NUM!'],['=UNKNOWN(2)','#NAME?'],
 ['=SUM(','#VALUE!'],['=A99','#REF!'],['=globalThis.alert(1)','#NAME?'],['=POWER(2)','#VALUE!']
])assert.strictEqual(calc(formula),expected,formula);
m.set('A1','5');m.set('A2','3');m.set('A3','text');
assert.equal(calc('=SUM(A1:A3)'),8);assert.equal(calc('=AVERAGE(A1:A3)'),4);
assert.equal(calc('=MIN(A1:A3)'),3);assert.equal(calc('=MAX(A1:A3)'),5);
assert.equal(calc('=COUNT(A1:A3)'),2);assert.equal(calc('=COUNTA(A1:A3)'),3);
assert.equal(calc('=PRODUCT(A1:A2)'),15);assert.equal(calc('=POWER($A$1,A2)'),125);
m.set('A1','6');assert.equal(m.get('F12'),216);
m.set('A1','=A2');m.set('A2','=A1');assert.equal(m.get('A1'),'#CYCLE!');
m.clear();assert.equal(m.get('A1'),'');
const bank={};vm.runInNewContext(fs.readFileSync(path.join(base,'past-questions.js'),'utf8'),{window:bank});
const fixture=['past-20180901-28','past-20200704-02'].map(id=>bank.BWR_PAST_QUESTIONS.find(q=>q.id===id));
const server=http.createServer((req,res)=>{
 let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!p.startsWith(root+path.sep))return res.writeHead(403).end();
 try{if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');
 res.setHeader('Content-Type',({'.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.html':'text/html; charset=utf-8'})[path.extname(p)]||'application/octet-stream');
 res.end(fs.readFileSync(p));}catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const ctx=await browser.newContext({viewport:{width:1280,height:900}});
 await ctx.addInitScript(()=>{Math.random=()=>0.999;});
 await ctx.route('**/past-questions.js',r=>r.fulfill({contentType:'application/javascript',body:'window.BWR_PAST_QUESTIONS='+JSON.stringify(fixture)}));
 await ctx.route('**/predicted-questions.js',r=>r.fulfill({contentType:'application/javascript',body:'window.BWR_PREDICTED_QUESTIONS=[]'}));
 const page=await ctx.newPage(),errors=[],failed=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))failed.push(r.url());});
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin+'/bwr/study/computer/flashcards/');
 await page.locator('#startPractice').click();
 assert(await page.locator('#spreadsheetPractice').isHidden());
 assert.equal(await page.locator('.practice-sheet').count(),0);
 await page.locator('#answers button').nth(0).click();
 const host=page.locator('#spreadsheetPractice'),cell=ref=>host.getByRole('textbox',{name:ref,exact:true});
 assert(await host.isVisible());
 await host.getByRole('button',{name:'보기 수식 넣기'}).click();
 assert.equal(await cell('B1').inputValue(),'1');
 assert.equal(await cell('B2').inputValue(),'3');
 assert.equal(await cell('B3').inputValue(),'8');
 assert.equal(await cell('B4').inputValue(),'125');
 await host.getByRole('button',{name:'모두 지우기'}).click();
 await cell('A1').fill('5');await cell('A1').press('Enter');
 await cell('A2').fill('3');await cell('A2').press('Enter');
 await cell('B1').fill('=POWER(A1,A2)');await cell('B1').press('Enter');
 assert.equal(await cell('B1').inputValue(),'125');
 await cell('A1').fill('6');await cell('A1').press('Enter');
 assert.equal(await cell('B1').inputValue(),'216');
 await cell('B1').focus();
 assert.equal(await host.getByRole('textbox',{name:'선택한 셀의 수식'}).inputValue(),'=POWER(A1,A2)');
 await host.getByRole('textbox',{name:'선택한 셀의 수식'}).fill('=MOD(9,2)');
 await host.getByRole('button',{name:'입력',exact:true}).click();
 assert.equal(await cell('B1').inputValue(),'1');
 await cell('C1').focus();
 await cell('C1').evaluate(input=>{const transfer=new DataTransfer();transfer.setData('text/plain','10\t20\n30\t40');input.dispatchEvent(new ClipboardEvent('paste',{clipboardData:transfer,bubbles:true,cancelable:true}));});
 await cell('C1').press('Enter');
 assert.equal(await cell('D2').inputValue(),'40');
 await cell('E1').fill('=SUM(C1:D2)');await cell('E1').press('Enter');assert.equal(await cell('E1').inputValue(),'100');
 await cell('E2').fill('=E2');await cell('E2').press('Enter');assert.equal(await cell('E2').inputValue(),'#CYCLE!');
 for(const width of [1280,390]){
  await page.setViewportSize({width,height:900});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow');
 }
 await host.screenshot({path:path.join(root,'..','spreadsheet-practice-mobile.png')});
 await page.setViewportSize({width:1280,height:900});
 await host.screenshot({path:path.join(root,'..','spreadsheet-practice-desktop.png')});
 await page.locator('#nextQuestion').click();assert(await host.isHidden());assert.equal(await page.locator('.practice-sheet').count(),0);
 await page.locator('#answers button').nth(fixture[1].a).click();assert(await host.isHidden());
 await page.goto(origin+'/bwr/study/computer/wrongnote/');
 await page.locator('.sheet-exercise > summary').click();
 await page.locator('.practice-sheet input').first().waitFor({state:'attached'});
 assert.equal(await page.locator('.practice-sheet input').count(),72);
 await page.goto(origin+'/bwr/study/computer/exams/');
 await page.locator('#startMock').click();assert.equal(await page.locator('.practice-sheet').count(),0);
 await page.locator('#finishMock').click();
 await page.locator('.sheet-exercise > summary').click();
 await page.locator('.practice-sheet input').first().waitFor({state:'attached'});
 assert.equal(await page.locator('.practice-sheet input').count(),72);
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 console.log('PASS: function calculations, range/absolute references, dependency updates, cycle/error handling, post-answer mounting, examples, formula bar, paste, reset, next-question cleanup, desktop/mobile, wrongnote and mock review.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
