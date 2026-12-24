(() => {
  "use strict";
  const ROWS = 12, COLS = 6;
  const error = (code) => { throw new Error(code); };
  const colName = (n) => String.fromCharCode(64 + n);
  const address = (c, r) => colName(c) + r;

  // Parse formulas as data; never execute cell contents as JavaScript.
  function parse(source) {
    const tokens = []; let pos = 0;
    while (pos < source.length) {
      const text = source.slice(pos), space = text.match(/^\s+/);
      if (space) { pos += space[0].length; continue; }
      const match = text.match(/^(?:"(?:[^"]|"")*"|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|\$?[A-Za-z]+\$?\d+|[A-Za-z_][A-Za-z0-9_.]*|<>|<=|>=|[+\-*/^&%=<>(),:;])/);
      if (!match) error("#VALUE!");
      tokens.push(match[0]); pos += match[0].length;
      if (tokens.length > 500) error("#VALUE!");
    }
    let at = 0;
    const take = () => tokens[at++];
    const expect = (token) => { if (take() !== token) error("#VALUE!"); };
    const precedence = {"=":1,"<>":1,"<":1,">":1,"<=":1,">=":1,"&":2,"+":3,"-":3,"*":4,"/":4,"^":5};
    function primary() {
      const token = take();
      if (token === undefined) error("#VALUE!");
      let node;
      if (token === "+" || token === "-") node = {kind:"unary",op:token,child:primary()};
      else if (token === "(") { node = expression(0); expect(")"); }
      else if (token[0] === '"') node = {kind:"literal",value:token.slice(1,-1).replace(/""/g,'"')};
      else if (/^(?:\d|\.)/.test(token)) node = {kind:"literal",value:Number(token)};
      else if (/^\$?[A-Za-z]+\$?\d+$/.test(token)) {
        node = {kind:"ref",ref:token.replace(/\$/g,"").toUpperCase()};
        if (tokens[at] === ":") {
          take(); const end = take();
          if (!/^\$?[A-Za-z]+\$?\d+$/.test(end || "")) error("#REF!");
          node = {kind:"range",from:node.ref,to:end.replace(/\$/g,"").toUpperCase()};
        }
      } else if (/^[A-Za-z_]/.test(token)) {
        const name = token.toUpperCase();
        if (tokens[at] === "(") {
          take(); const args = [];
          if (tokens[at] !== ")") {
            args.push(expression(0));
            while (tokens[at] === "," || tokens[at] === ";") { take(); args.push(expression(0)); }
          }
          expect(")"); node = {kind:"call",name,args};
        } else if (name === "TRUE" || name === "FALSE") node = {kind:"literal",value:name === "TRUE"};
        else error("#NAME?");
      } else error("#VALUE!");
      while (tokens[at] === "%") { take(); node = {kind:"percent",child:node}; }
      return node;
    }
    function expression(min) {
      let node = primary();
      while (precedence[tokens[at]] >= min) {
        const op = take(), p = precedence[op];
        node = {kind:"binary",op,left:node,right:expression(op === "^" ? p : p+1)};
      }
      return node;
    }
    const ast = expression(0);
    if (at !== tokens.length) error("#VALUE!");
    return ast;
  }

  function createModel() {
    const cells = new Map();
    function position(ref) {
      const match = /^([A-Z]+)([1-9]\d*)$/.exec(ref);
      if (!match) error("#REF!");
      const c = [...match[1]].reduce((n, ch) => n*26+ch.charCodeAt(0)-64,0), r=Number(match[2]);
      if (c > COLS || r > ROWS) error("#REF!");
      return {c,r};
    }
    function value(ref, visiting = new Set()) {
      position(ref);
      if (visiting.has(ref)) error("#CYCLE!");
      const raw = cells.get(ref) || "";
      if (!raw.startsWith("=")) return raw.trim() !== "" && Number.isFinite(Number(raw)) ? Number(raw) : raw;
      visiting.add(ref);
      try { return evaluate(parse(raw.slice(1)), visiting, ref); }
      finally { visiting.delete(ref); }
    }
    const number = (v) => {
      if (v === "" || v === false) return 0;
      if (v === true) return 1;
      if (!Number.isFinite(Number(v))) error("#VALUE!");
      return Number(v);
    };
    function evaluate(node, visiting, current) {
      const evalNode = (child) => evaluate(child, visiting, current);
      const scalar = (child) => { const v=evalNode(child); if(Array.isArray(v)) error("#VALUE!"); return v; };
      if (node.kind === "literal") return node.value;
      if (node.kind === "ref") return value(node.ref,visiting);
      if (node.kind === "range") {
        const a=position(node.from),b=position(node.to),result=[];
        for(let r=Math.min(a.r,b.r);r<=Math.max(a.r,b.r);r++)
          for(let c=Math.min(a.c,b.c);c<=Math.max(a.c,b.c);c++)result.push(value(address(c,r),visiting));
        return result;
      }
      if (node.kind === "unary") return number(scalar(node.child))*(node.op==="-"?-1:1);
      if (node.kind === "percent") return number(scalar(node.child))/100;
      if (node.kind === "binary") {
        const a=scalar(node.left),b=scalar(node.right);
        if(node.op==="&")return String(a)+String(b);
        const ops={"=":()=>a===b,"<>":()=>a!==b,"<":()=>a<b,">":()=>a>b,"<=":()=>a<=b,">=":()=>a>=b};
        if(ops[node.op])return ops[node.op]();
        const x=number(a),y=number(b);
        if(node.op==="+")return x+y;
        if(node.op==="-")return x-y;
        if(node.op==="*")return x*y;
        if(node.op==="/") { if(!y)error("#DIV/0!"); return x/y; }
        if(node.op==="^")return x**y;
      }
      if(node.kind !== "call")error("#VALUE!");
      const args=node.args,name=node.name;
      const arity=(min,max=min)=>{if(args.length<min||args.length>max)error("#VALUE!");};
      if(name==="IF"){arity(2,3);return scalar(args[0])?evalNode(args[1]):args[2]?evalNode(args[2]):false;}
      if(name==="COLUMN"||name==="ROW"){
        arity(0,1); const ref=args[0];
        if(ref && ref.kind!=="ref" && ref.kind!=="range")error("#VALUE!");
        const p=position(ref?(ref.ref||ref.from):current);return name==="COLUMN"?p.c:p.r;
      }
      const aggregate=["SUM","AVERAGE","MIN","MAX","COUNT","COUNTA","PRODUCT"];
      if(aggregate.includes(name)){
        arity(0,100);
        const flat=args.flatMap(n=>{
          const v=evalNode(n);
          if(Array.isArray(v))return v;
          if(n.kind!=="ref" && name!=="COUNTA" && (typeof v==="boolean" || typeof v==="string" && v.trim()!=="" && Number.isFinite(Number(v))))return [number(v)];
          return [v];
        });
        const nums=flat.filter(v=>typeof v==="number");
        if(name==="COUNTA")return flat.filter(v=>v!=="").length;
        if(name==="COUNT")return nums.length;
        if(name==="SUM")return nums.reduce((a,b)=>a+b,0);
        if(name==="PRODUCT")return nums.length?nums.reduce((a,b)=>a*b,1):0;
        if(name==="AVERAGE"){if(!nums.length)error("#DIV/0!");return nums.reduce((a,b)=>a+b,0)/nums.length;}
        return nums.length?(name==="MIN"?Math.min(...nums):Math.max(...nums)):0;
      }
      if(name==="POWER"||name==="MOD"){
        arity(2);const a=number(scalar(args[0])),b=number(scalar(args[1]));
        if(name==="MOD"){if(!b)error("#DIV/0!");return a-b*Math.floor(a/b);}
        return a**b;
      }
      if(["TRUNC","INT","ROUND","ROUNDUP","ROUNDDOWN","ABS","SQRT","ODD","EVEN"].includes(name)){
        arity(1,["TRUNC","ROUND","ROUNDUP","ROUNDDOWN"].includes(name)?2:1);
        if(["ROUND","ROUNDUP","ROUNDDOWN"].includes(name))arity(2);
        const n=number(scalar(args[0])),digits=args[1]?Math.trunc(number(scalar(args[1]))):0;
        if(Math.abs(digits)>100)error("#NUM!");
        const scale=10**digits;
        if(name==="TRUNC"||name==="ROUNDDOWN")return Math.trunc(n*scale)/scale;
        if(name==="ROUNDUP")return Math.sign(n)*Math.ceil(Math.abs(n)*scale)/scale;
        if(name==="ROUND")return Math.sign(n)*Math.round((Math.abs(n)+Number.EPSILON)*scale)/scale;
        if(name==="INT")return Math.floor(n);
        if(name==="ABS")return Math.abs(n);
        if(name==="SQRT"){if(n<0)error("#NUM!");return Math.sqrt(n);}
        if(name==="EVEN")return Math.sign(n)*Math.ceil(Math.abs(n)/2)*2;
        return (n<0?-1:1)*(Math.ceil((Math.abs(n)-1)/2)*2+1);
      }
      error("#NAME?");
    }
    return {
      set(ref,raw){position(ref);cells.set(ref,String(raw).slice(0,1000));},
      raw(ref){return cells.get(ref)||"";},clear(){cells.clear();},
      get(ref){try{const v=value(ref);if(Array.isArray(v))return "#VALUE!";return typeof v==="number"&&!Number.isFinite(v)?"#NUM!":v;}catch(e){return /^#[A-Z0-9/]+[!?]$/.test(e.message)?e.message:"#VALUE!";}}
    };
  }

  function mount(host,item) {
    host.replaceChildren();
    const model=createModel(); let active="A1";
    const title=document.createElement("h3"); title.textContent="스프레드시트로 직접 연습";
    const help=document.createElement("p"); help.textContent="셀에 숫자나 =로 시작하는 수식을 입력하고 Enter를 누르세요. 셀을 선택하면 위 수식 입력줄에서 원래 내용을 확인하고 고칠 수 있습니다. 좁은 화면에서는 표를 옆으로 밀어 다른 열을 확인하세요.";
    const form=document.createElement("form");form.className="sheet-form";
    const label=document.createElement("label");label.textContent="수식 입력";
    const name=document.createElement("span");name.className="sheet-address";name.textContent=active;
    const formula=document.createElement("input");formula.type="text";formula.autocomplete="off";formula.spellcheck=false;formula.setAttribute("aria-label","선택한 셀의 수식");formula.placeholder="예: =POWER(5,3)";
    label.append(name,formula);const apply=document.createElement("button");apply.type="submit";apply.textContent="입력";form.append(label,apply);
    const toolbar=document.createElement("div");toolbar.className="sheet-toolbar";
    const examples=document.createElement("button");examples.type="button";examples.textContent="보기 수식 넣기";
    const reset=document.createElement("button");reset.type="button";reset.textContent="모두 지우기";toolbar.append(examples,reset);
    const wrap=document.createElement("div");wrap.className="sheet-scroll";wrap.tabIndex=0;wrap.setAttribute("role","region");wrap.setAttribute("aria-label","연습 시트 A열부터 F열, 1행부터 12행. 가로로 스크롤할 수 있습니다.");
    const table=document.createElement("table");table.className="practice-sheet";const caption=document.createElement("caption");caption.textContent="연습 시트 · A1:F12";table.append(caption);
    const head=document.createElement("thead"),hr=document.createElement("tr");hr.append(document.createElement("th"));
    for(let c=1;c<=COLS;c++){const th=document.createElement("th");th.scope="col";th.textContent=colName(c);th.dataset.col=colName(c);hr.append(th);}
    head.append(hr);table.append(head);
    const body=document.createElement("tbody"),inputs=new Map();
    const status=document.createElement("p");status.className="sheet-status";status.setAttribute("role","status");
    const display=(v)=>typeof v==="boolean"?(v?"TRUE":"FALSE"):String(v);
    function paint(){
      for(const [ref,input]of inputs){
        if(document.activeElement!==input)input.value=display(model.get(ref));
        input.closest("td").classList.toggle("sheet-active",ref===active);
        input.title=model.raw(ref).startsWith("=")?model.raw(ref)+" → "+display(model.get(ref)):ref;
      }
      const col=active.match(/^[A-Z]+/)[0],row=active.match(/\d+$/)[0];
      host.querySelectorAll("[data-col]").forEach(e=>e.classList.toggle("sheet-selected",e.dataset.col===col));
      host.querySelectorAll("[data-row]").forEach(e=>e.classList.toggle("sheet-selected",e.dataset.row===row));
      name.textContent=active;formula.value=model.raw(active);
      status.textContent=active+" · "+(model.raw(active)?display(model.get(active)):"빈 셀");
    }
    function commit(ref,input){model.set(ref,input.value);paint();}
    for(let r=1;r<=ROWS;r++){
      const tr=document.createElement("tr"),th=document.createElement("th");th.scope="row";th.textContent=r;th.dataset.row=String(r);tr.append(th);
      for(let c=1;c<=COLS;c++){
        const ref=address(c,r),td=document.createElement("td"),input=document.createElement("input");
        input.type="text";input.autocomplete="off";input.spellcheck=false;input.maxLength=1000;input.setAttribute("aria-label",ref);inputs.set(ref,input);
        input.addEventListener("focus",()=>{active=ref;paint();input.value=model.raw(ref);});
        input.addEventListener("input",()=>{formula.value=input.value;});
        input.addEventListener("blur",()=>{commit(ref,input);input.value=display(model.get(ref));});
        input.addEventListener("keydown",event=>{
          if(event.key==="Enter"){event.preventDefault();commit(ref,input);input.blur();inputs.get(address(c,r<ROWS?r+1:1)).focus();}
          if(event.key==="Escape"){input.value=model.raw(ref);input.blur();}
        });
        input.addEventListener("paste",event=>{
          const text=event.clipboardData.getData("text");
          if(!/[\t\r\n]/.test(text))return;
          event.preventDefault();
          text.replace(/\r/g,"").trimEnd().split("\n").slice(0,ROWS-r+1).forEach((line,dy)=>line.split("\t").slice(0,COLS-c+1).forEach((raw,dx)=>model.set(address(c+dx,r+dy),raw)));
          input.value=model.raw(ref);paint();
        });
        td.append(input);tr.append(td);
      }
      body.append(tr);
    }
    table.append(body);wrap.append(table);
    const supported=document.createElement("details");supported.className="sheet-supported";const summary=document.createElement("summary");summary.textContent="연습 가능한 수식";const text=document.createElement("p");text.textContent="사칙연산, 거듭제곱(^), 백분율(%), 비교, 문자 연결(&), 셀·범위 참조(A1, $A$1, A1:A3), SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, PRODUCT, IF, MOD, POWER, COLUMN, ROW, TRUNC, INT, ROUND, ROUNDUP, ROUNDDOWN, ABS, SQRT, ODD, EVEN. 지원하지 않는 함수는 #NAME?로 표시합니다. 연습 내용은 이 문제를 보는 동안 유지됩니다.";supported.append(summary,text);
    form.addEventListener("submit",event=>{event.preventDefault();model.set(active,formula.value);paint();});
    examples.addEventListener("click",()=>{
      model.clear();let count=0;
      item.c.forEach((choice,i)=>{
        const match=choice.match(/=?\b([A-Z][A-Z0-9.]*\s*\(.*\))/);
        if(match){model.set("A"+(i+1),"보기 "+(i+1));model.set("B"+(i+1),"="+match[1]);count++;}
      });
      if(!count){model.set("A1","5");model.set("A2","3");model.set("B1","=POWER(A1,A2)");model.set("B2","=SUM(A1:A2)");}
      active="B1";paint();
    });
    reset.addEventListener("click",()=>{model.clear();active="A1";paint();});
    host.classList.add("sheet-workspace");host.append(title,help,form,toolbar,wrap,status,supported);paint();
  }
  function attach(parent,item) {
    if(item.subject!=="spreadsheet")return;
    const details=document.createElement("details");details.className="sheet-exercise";
    const summary=document.createElement("summary");summary.textContent="스프레드시트로 직접 연습하기";
    const host=document.createElement("div");details.append(summary,host);
    details.addEventListener("toggle",()=>{if(details.open&&!host.childElementCount)mount(host,item);});
    parent.append(details);
  }
  window.BWR_PRACTICE_SHEET={createModel,mount,attach};
})();
