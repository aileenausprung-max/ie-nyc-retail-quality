// ==== VIEW D · Order detail (Level 3): record explorer + order record
const DET_SRC="detail.js?v=4203b9be";
let DET=null,DLOAD=0,D_FOCUS=null;
document.head.appendChild(Object.assign(document.createElement("script"),{src:"explain.js?v=1"}));
document.head.insertAdjacentHTML("beforeend","<style>.dqm{display:none}@media(max-width:600px){.dtbl{min-width:0}.dtbl .c-cu,.dtbl .c-dq{display:none}.dtbl .dqm{display:block;font-size:11px;color:#f2a591;margin-top:2px}.dtbl th,.dtbl td{padding:9px 5px}}@media(max-width:360px){.dtbl{font-size:12px}.dtbl th,.dtbl td{padding:8px 3px}.dtbl .pill{padding:2px 6px}}@media(max-width:760px){:is(.atw,.tw) table tr>:first-child{position:sticky;left:0;z-index:1;background:#191b20;box-shadow:1px 0 0 #2b2e34}:is(.atw,.tw) table tr.sel>:first-child{background:linear-gradient(rgba(224,122,98,.1),rgba(224,122,98,.1)),#191b20}}</style>");
const CHL={S:"Store",O:"Online",P:"Partner"},SEGN={S:"SMB",E:"Enterprise",C:"Consumer"},CATN={H:"Home",E:"Electronics",W:"Wellness",O:"Office"};
const OFL={d:"Order date unreadable",u:"Unknown customer"},LFL={q:"Negative quantity",r:"Discount out of range",p:"Unknown product",d:"Duplicated line"};
const SORTS={date:"Payment date, oldest first",date_d:"Payment date, newest first",nr_d:"Net revenue, highest first",nr:"Net revenue, lowest first",id:"Order ID"};
const PER=10,SRCN={a:"Where is the change?",b:"Is it a decline?",c:"Who is ordering?"};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const r2=v=>Math.round(v*100)/100;
const money=v=>(v<-0.004?"−":"")+"$"+Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const dfmt=(m,d,y=2026)=>`${d} ${MN(m)} ${y}`;
const idh=s=>`<span class="id">${esc(s)}</span>`;
const PADN={O:5,C:4,P:3,L:6};
const normId=t=>{const x=t.trim().toUpperCase().match(/^([OCPL])0*(\d+)$/);return x&&x[2].length<=PADN[x[1]]?x[1]+x[2].padStart(PADN[x[1]],"0"):null};
function parseDet(d){
  const P=d.p.split(";").map((s,i)=>({id:"P"+String(i+1).padStart(3,"0"),cat:CATN[s[0]],price:+s.slice(1)}));
  const CU=d.c.split(";").map((s,i)=>({id:"C"+String(i+1).padStart(4,"0"),seg:SEGN[s[0]],home:R[s[1]],su:s.length>2?[+s.slice(2,4),+s.slice(4,6)]:null}));
  const US=d.u.split(";");let ui=0;
  const O=d.o.split("|").filter(Boolean).map(s=>{const f=s.split(","),cu=f[4]==="UNKNOWN"?null:CU[+f[4].slice(1)-1];
    if(f[4]!=="UNKNOWN"&&!cu)throw new Error("customer");
    return{id:f[0],m:+f[1].slice(0,2),day:+f[1].slice(2,4),md:+f[1],r:R[f[2]],c:CHL[f[3]],cu,ck:cu?cu.id:null,seg:cu?cu.seg:"Unknown",x:f[5]==="x",pay:f[6]==="C"?"Captured":"Pending",cap:+f[7],ref:+f[8],nr:r2(+f[7]-+f[8]),ret:f[9]==="1",fl:f[10]||"",lines:[],ls:0}});
  const byId=new Map(O.map(o=>[o.id,o]));
  const LS=d.l.split(";");
  LS.forEach((s,i)=>{const f=s.split("."),u=f[1][0]==="U",g=u?[f[0],f[1]+"."+f[2],...f.slice(3)]:f;
    const o=byId.get("O"+String(+g[0]).padStart(5,"0"));if(!o)throw new Error("orphan line");
    const pr=u?null:P[+g[1]-1];if(!u&&!pr)throw new Error("product");
    const q=+g[2],disc=g[3]==="n"?null:g[3]?+g[3]/100:0,price=u?+g[1].slice(1):pr.price;
    const ln={id:"L"+String(i+1).padStart(6,"0"),pid:u?null:pr.id,src:u?US[ui++]:null,cat:u?"Unknown":pr.cat,q,price,disc,amt:r2(q*price*(1-(disc||0))),fl:g[4]||""};
    o.lines.push(ln);o.ls=r2(o.ls+ln.amt)});
  const byCust=new Map();
  O.forEach(o=>{if(o.ck){if(!byCust.has(o.ck))byCust.set(o.ck,[]);byCust.get(o.ck).push(o)}
    const lf=[...new Set(o.lines.flatMap(l=>[...l.fl]))].map(k=>LFL[k]);
    o.mis=!o.x&&Math.abs(o.ls-o.cap)>.005;
    o.iss=[...[...o.fl].map(k=>OFL[k]),...lf,...(o.mis?["Line total ≠ payment"]:[])];
    o.ids=[o.id,o.ck||"",...o.lines.flatMap(l=>[l.id,l.pid||"",l.src||""])].filter(Boolean);
    o.sx=o.ids.join(" ")});
  const sNr=O.reduce((s,o)=>s+o.nr,0),sL=O.reduce((s,o)=>s+o.ls,0);
  if(O.length!==EXPECTED_ORDERS||byId.size!==O.length||LS.length!==1189||Math.abs(sNr-273341.98)>.01||Math.abs(sL-292387.40)>.01||O.some(o=>!o.r||!o.c||!o.lines.length))throw new Error("Detail check failed");
  return{O,byId,byCust,CU,P}}
function dLoad(){
  if(DLOAD===1||DLOAD===2)return;DLOAD=1;
  const sim=(location.hash.match(/sim=(\w+)/)||[])[1];
  const fail=()=>{DLOAD=3;if(S.view==="d")render()};
  const ok=()=>{try{DET=parseDet(window.DETAIL_RAW);DLOAD=2}catch(e){DET=null;DLOAD=3}if(S.view==="d")render()};
  setTimeout(()=>{
    if(sim==="derror"){fail();return}
    if(window.DETAIL_RAW){ok();return}
    const s=document.createElement("script");s.src=DET_SRC;s.onload=ok;s.onerror=()=>{s.remove();fail()};document.head.appendChild(s)},sim==="dslow"?2500:0)}
function dSel(reg){
  const fr=S.from;let a=S.a,b=S.b,mm=null,cS=null,sS=null;
  if(fr==="b"&&S.m>=1&&S.m<=LAST_M){a=b=mm=S.m}
  if(fr==="a"&&S.sel){if(S.split==="segment"&&SEGS.includes(S.sel))sS=S.sel;else if(S.split==="channel"&&CHANNELS.includes(S.sel)&&(S.ch==="All"||S.ch===S.sel))cS=S.sel}
  const ch=S.ch,done=fr==="c";
  const base=o=>o.r===reg&&o.m>=a&&o.m<=b&&(ch==="All"||o.c===ch)&&(!cS||o.c===cS)&&(!sS||o.seg===sS);
  return{fr,a,b,mm,cS,sS,ch,done,reg,f:o=>base(o)&&(!done||!o.x),rf:r=>r.r===reg&&r.m>=a&&r.m<=b&&(ch==="All"||r.c===ch)&&(!cS||r.c===cS)&&(!sS||r.s===sS)}}
function dChips(reg,pn,pr,low){
  const sl=dSel(reg),per=sl.mm?`${MN(sl.mm)} 2026`:(pn===pr.replace(" 2026","")?pr:pn+" · "+pr);
  const base=S.a===1&&S.b===9&&S.ch==="All"&&!S.sel&&!S.m&&!S.q&&S.st==="All"&&!S.o&&(!S.ar||S.ar===low);
  return`<span>Showing</span><span class="chip${sl.mm?" vf":""}"><b>${per}</b>${sl.mm?" (selected month)":""}</span><span class="chip">${S.ch==="All"?"All channels":S.ch+" channel"}</span>${reg?`<span class="chip">Region: ${reg}</span>`:""}`+
    (sl.cS?`<span class="chip vf">Channel: ${sl.cS} (selected row)</span>`:"")+
    (sl.sS?`<span class="chip vf">Customer segment: ${gName(sl.sS)} (selected row)</span>`:"")+
    (sl.done?`<span class="chip vf">Completed orders only</span>`:"")+
    `<button type="button" class="reset" id="reset"${base?" disabled":""}>${base?"Default view":"Reset filters"}</button>`}
function dWhere(o,sl){const w=[];if(o.r!==sl.reg)w.push(o.r);if(o.m<sl.a||o.m>sl.b)w.push(dfmt(o.m,o.day));if(sl.ch!=="All"&&o.c!==sl.ch||sl.cS&&o.c!==sl.cS)w.push(o.c+" channel");if(sl.sS&&o.seg!==sl.sS)w.push(gName(o.seg)+" customer");if(sl.done&&o.x)w.push("cancelled");return w.length?w.join(", "):"different filters"}
function dMatch(o,toks){return toks.every(t=>{const n=normId(t);return n?o.ids.includes(n):o.sx.includes(t.toUpperCase())})}
function dWire(id,fr,reg){const box=$(id),d=box.querySelector(".detail");
  if(d){const n=+((d.textContent.match(/Open these (\d+) orders/)||[])[1]||0);
    d.innerHTML=n?`<a class="golink opn" href="${hashOf("d",reg,fr)}" data-go="d">Open these ${n} orders →</a>`:""}
  const h=box.querySelector("p.hint");if(h&&!d)h.textContent=h.textContent.replace("to prepare its order list for the detail layer (Level 3).","to open its order records.")}
function renderD(c){
  const{pn}=c,reg=c.focus;
  $("back").hidden=true;
  $("dReg").innerHTML=REGIONS.map(g=>`<button type="button" data-v="${g}" aria-pressed="${g===reg}" class="${g===reg?"on":""}">${g}</button>`).join("");
  $("dReg").querySelectorAll("button").forEach(x=>x.onclick=()=>{S.ar=x.dataset.v;S.pg=1;render()});
  const src=S.from?SRCN[S.from]:"Overview";
  $("dNote").innerHTML=`<b>Inherited from ${S.from?`“${src}”`:"the overview"}:</b> period, channel and region${S.from==="a"&&S.sel?", plus the selected row":""}${S.from==="b"&&S.m?", plus the selected month":""}${S.from==="c"?" (completed orders only, as that view counts them)":""}. <b>This view only:</b> search, status, sorting and the open order. They narrow the list but never change the totals or the other screens.`;
  const bk=S.from||"o";
  ["dBack","dBack2"].forEach(i=>{$(i).textContent=`← Back to ${S.from?src:"overview"}`;$(i).href=hashOf(bk);$(i).dataset.go=bk});
  if(DLOAD!==2){
    if(DLOAD===0)dLoad();
    const err=DLOAD===3;
    $("dBody").hidden=true;$("dState").hidden=false;$("dSk").hidden=err;$("dRetry").hidden=!err;$("dState").setAttribute("aria-busy",String(!err));
    $("dStateT").textContent=err?"The order records couldn't be loaded":"Loading order records…";
    $("dStateP").textContent=err?"No orders are listed, so nothing here can be mistaken for real results. The figures on the other screens are not affected. Please try again.":"Fetching the 600 orders, their lines and customers.";
    $("headline").innerHTML=err?"Order records unavailable.":"Loading order records…";$("insight").textContent="";
    return}
  $("dState").hidden=true;$("dBody").hidden=false;
  const sl=dSel(reg),recs=DET.O.filter(sl.f);
  const n=recs.length,can=recs.filter(o=>o.x).length,done=n-can,nr=r2(recs.reduce((s,o)=>s+o.nr,0)),cust=new Set(recs.filter(o=>o.ck).map(o=>o.ck)),unk=recs.filter(o=>!o.ck).length;
  const E=agg(ROWS.filter(sl.rf)),En=E.o?E.nr:0;
  // headline
  const what=sl.cS?` · ${sl.cS}`:sl.sS?` · ${gName(sl.sS)}`:"";
  const per=sl.mm?`${MN(sl.mm)} 2026`:pn;
  $("headline").innerHTML=sl.done?`The <em>${n} completed orders</em> behind ${reg}’s customer count in ${per}.`:`The <em>${n} orders</em> behind ${reg}${what} · ${per}.`;
  $("insight").innerHTML=n?`${sl.done?`${cust.size} customers${unk?` and ${unk} orders without a known customer`:""}`:`${done} completed · ${can} cancelled`} · <b>${money(nr)}</b> net revenue.`:"There are no orders in this selection.";
  // summary + reconciliation
  $("dSumT").textContent=`Records in this selection`;
  $("dSumH").textContent=`${reg} · ${sl.mm?`${MN(sl.mm)} 2026`:c.pr} · ${sl.ch==="All"?"all channels":sl.ch+" channel"}${what}${sl.done?" · completed only":""}`;
  $("dSum").innerHTML=`<div class="sbox"><div class="l">Orders</div><div class="v">${n}</div><div class="d">${sl.done?"completed only":`${done} completed · ${can} cancelled`}</div></div>
    <div class="sbox"><div class="l">Net revenue</div><div class="v">${usd(nr)}</div><div class="d">${money(nr)} exactly</div></div>
    <div class="sbox"><div class="l">Avg order value</div><div class="v">${done?usd(nr/done):"–"}</div><div class="d">÷ ${done} completed orders</div></div>
    <div class="sbox"><div class="l">Customers</div><div class="v">${cust.size}</div><div class="d">${unk?`+ ${unk} order${unk>1?"s":""} with unknown customer`:"all customers known"}</div></div>`;
  let ok,rc;
  if(sl.done){const o=ordRows().filter(r=>r.r===reg&&r.m>=sl.a&&r.m<=sl.b&&(sl.ch==="All"||r.c===sl.ch)&&!r.x),ks=new Set(o.filter(r=>r.k>0).map(r=>r.k));
    ok=done===o.length&&cust.size===ks.size&&can===0;
    rc=`${ok?"✓":"⚠"} Check: these records give ${done} completed orders from ${cust.size} customers${ok?`, the same as “Who is ordering?” (${o.length} orders, ${ks.size} customers).`:`, but “Who is ordering?” shows ${o.length} orders and ${ks.size} customers.`}`}
  else{ok=n===E.o&&can===E.can&&Math.abs(nr-En)<.005;
    const tgt=S.from==="a"&&S.sel?`the “${gName(S.sel)}” row in “Where is the change?”`:S.from==="b"&&S.m?`${MN(S.m)} in “Is it a decline?”`:S.from?`${reg} in “${src}”`:`${reg} on the overview`;
    rc=`${ok?"✓":"⚠"} Check: these records add up to ${n} orders (${can} cancelled) and ${money(nr)} net revenue${ok?`, the same as ${tgt}.`:`, but ${tgt} shows ${E.o} orders (${E.can} cancelled) and ${money(En)}.`}`}
  $("dRecon").textContent=rc;$("dRecon").classList.toggle("bad",!ok);
  // list controls
  if(document.activeElement!==$("dQ"))$("dQ").value=S.q;
  document.querySelectorAll("#dSt button").forEach(x=>{const on=x.dataset.v===S.st;x.classList.toggle("on",on);x.setAttribute("aria-pressed",String(on))});
  $("dStCtl").hidden=sl.done;
  $("dSort").value=S.sort;
  const toks=S.q.trim().split(/\s+/).filter(Boolean);
  let L=recs.filter(o=>(S.st==="All"||(S.st==="Cancelled")===o.x)&&(!toks.length||dMatch(o,toks)));
  const cmpF={date:(p,q)=>p.md-q.md,date_d:(p,q)=>q.md-p.md,nr_d:(p,q)=>q.nr-p.nr,nr:(p,q)=>p.nr-q.nr,id:()=>0}[S.sort];
  L.sort((p,q)=>cmpF(p,q)||(p.id<q.id?-1:1));
  const m=L.length,pages=Math.max(1,Math.ceil(m/PER));if(S.pg>pages)S.pg=pages;
  const s0=(S.pg-1)*PER,page=L.slice(s0,s0+PER),filt=toks.length||S.st!=="All";
  $("dCount").innerHTML=!n?"No orders in this selection.":!m?`0 of ${n} orders match.`:filt?`<b>${m}</b> of ${n} orders match${toks.length?` “${esc(S.q.trim())}”`:""}${S.st!=="All"?` · ${S.st.toLowerCase()} only`:""} · showing ${s0+1}–${s0+page.length}`:`Showing <b>${s0+1}–${s0+page.length}</b> of ${n} orders`;
  $("dTw").hidden=!m;$("dNo").hidden=!!m;
  if(m){
    $("dTbl").innerHTML=`<caption class="sr">Orders in this selection, page ${S.pg} of ${pages}</caption><thead><tr><th scope="col">Order ID</th><th scope="col">Payment date</th><th scope="col" class="l c-cu">Customer</th><th scope="col" class="l">Status</th><th scope="col">Net revenue</th><th scope="col" class="c-dq">Data quality</th></tr></thead><tbody>`+
      page.map(o=>`<tr data-o="${o.id}" class="${S.o===o.id?"sel":""}"><th scope="row"><button type="button" class="ob" aria-pressed="${S.o===o.id}" aria-label="Open order ${o.id}">${idh(o.id)}</button>${o.iss.length?`<span class="dqm" title="${esc(o.iss.join(", "))}">⚠ ${o.iss.length}</span>`:""}</th><td>${dfmt(o.m,o.day)}<small>${o.c}</small></td><td class="l c-cu">${o.ck?`${idh(o.ck)}<small>${o.seg}</small>`:`<span class="mut">Unknown</span><small>not in customer list</small>`}</td><td class="l"><span class="pill${o.x?" x":""}">${o.x?"Cancelled":"Completed"}</span></td><td>${money(o.nr)}</td><td class="c-dq">${o.iss.length?`<span class="iss" title="${esc(o.iss.join(", "))}">⚠ ${o.iss.length} issue${o.iss.length>1?"s":""}</span><small>${esc(o.iss[0])}${o.iss.length>1?" …":""}</small>`:`<span class="okc">No issues</span>`}</td></tr>`).join("")+`</tbody>`;
    $("dTbl").querySelectorAll("tbody tr").forEach(tr=>tr.onclick=e=>dOpen(tr.dataset.o,e.target.closest("button")?"btn":"row"));
    $("dPg").hidden=pages<2;
    $("dPg").innerHTML=`<button type="button" id="dPrev"${S.pg<=1?" disabled":""}>‹ Previous</button><span>Page ${S.pg} of ${pages}</span><button type="button" id="dNext"${S.pg>=pages?" disabled":""}>Next ›</button>`;
    $("dPrev").onclick=()=>{S.pg--;D_FOCUS={sel:"#dPrev:not(:disabled),#dNext"};render()};
    $("dNext").onclick=()=>{S.pg++;D_FOCUS={sel:"#dNext:not(:disabled),#dPrev"};render()};
  }else{
    $("dPg").hidden=true;
    const nid=toks.length===1?normId(toks[0]):null,hit=nid&&DET.byId.get(nid),cu=nid&&nid[0]==="C"?DET.byCust.get(nid):null,anyAll=toks.length&&DET.O.some(o=>dMatch(o,toks));
    let extra;
    if(!n)extra=`Pick another region or go back and choose a different row or month.`;
    else if(hit)extra=`${idh(hit.id)} exists, but it is outside this selection (${esc(dWhere(hit,sl))}). <button type="button" class="lnk" id="dOpenX">Open ${hit.id} anyway</button>`;
    else if(cu)extra=`Customer ${idh(nid)} has no ${S.st!=="All"?S.st.toLowerCase()+" ":""}orders in this selection (${cu.length} order${cu.length>1?"s":""} in Jan–Sep 2026 overall).`;
    else if(nid||toks.length&&!anyAll)extra=`No order, customer, product or line with “${esc(S.q.trim())}” exists in the data. Order IDs run from O00001 to O00600, customer IDs from C0001 to C0150.`;
    else if(toks.length)extra=`It matches orders outside this selection only. Search by order ID (O00580), customer ID (C0140), product ID (P029) or line ID (L001146).`;
    else extra=`There are no ${S.st.toLowerCase()} orders in this selection.`;
    $("dNo").innerHTML=`<div class="dno"><h3>${n?`No orders match${toks.length?` “${esc(S.q.trim())}”`:""}${S.st!=="All"?` with status ${S.st}`:""}`:"No orders in this selection"}</h3><p>${extra}</p>${n?`<button type="button" class="back" id="dClr">${toks.length?"Clear search":"Show all statuses"}</button>`:""}</div>`;
    if($("dClr"))$("dClr").onclick=()=>{S.q="";S.st="All";S.pg=1;$("dQ").value="";D_FOCUS={sel:"#dQ"};render()};
    if($("dOpenX"))$("dOpenX").onclick=()=>dOpen(hit.id,"x");
  }
  // record panel
  $("dPanel").innerHTML=dPanel(sl,recs);
  if($("dClose"))$("dClose").onclick=()=>{const id=S.o;S.o=null;D_FOCUS={sel:`tr[data-o="${id}"] .ob`,alt:"#dQ"};render()};
  if($("dCustQ"))$("dCustQ").onclick=()=>{S.q=$("dCustQ").dataset.c;S.st="All";S.pg=1;$("dQ").value=S.q;D_FOCUS={sel:"#dCount",scroll:"#dList"};render()};
  if(D_FOCUS){const f=D_FOCUS;D_FOCUS=null;
    if(f.scroll)$(f.scroll.slice(1)).scrollIntoView({block:"start"});
    const el=[...f.sel.split(","),...(f.alt?[f.alt]:[])].map(s=>document.querySelector(s)).find(Boolean);
    if(el){if(el.id==="dCount")el.setAttribute("tabindex","-1");el.focus({preventScroll:!f.panel})}}
}
function dOpen(id,how){
  S.o=S.o===id&&how!=="x"?null:id;
  const narrow=matchMedia("(max-width:1020px)").matches;
  D_FOCUS=S.o&&(narrow||how==="x")?{sel:"#dPanel",panel:true}:{sel:`tr[data-o="${id}"] .ob`};
  render();
  if(S.o&&(narrow||how==="x"))$("dPanel").scrollIntoView({block:"start"})}
function dPanel(sl,recs){
  const id=S.o;
  if(!id)return`<h2>Order record</h2><p class="hint">Select an order to see its lines, payment and customer.</p>`;
  const close=`<button type="button" class="back" id="dClose" style="margin-top:0" aria-label="Close order record">Close</button>`;
  const o=DET.byId.get(id);
  if(!o)return`<div class="ch"><div><h2>Order not found</h2><p class="hint">Requested ID: ${esc(id)}</p></div>${close}</div><p class="dout">There is no order with this ID in the data, so nothing is shown. Order IDs run from O00001 to O00600. Check the ID or search the list.</p>`;
  const inSet=recs.includes(o),cu=o.cu;
  const lines=o.lines.map(l=>`<tr><td>${idh(l.id)}</td><td>${l.pid?idh(l.pid):`<span class="mut">Unknown</span>`}<small>${l.pid?l.cat:"source ID "+esc(l.src)}</small></td><td>${l.q}</td><td>${money(l.price)}${l.disc?`<small>−${Math.round(l.disc*100)}% discount</small>`:""}</td><td>${money(l.amt)}${l.fl?`<small class="iss">${[...l.fl].map(k=>LFL[k]).join(", ")}</small>`:""}</td></tr>`).join("");
  let chk;
  if(o.x)chk=o.ref?`Cancelled before payment. A refund of ${money(o.ref)} was recorded, which lowers net revenue by ${money(o.ref)}.`:`Cancelled before payment, so it is not counted in net revenue.`;
  else chk=o.mis?`⚠ The lines add up to ${money(o.ls)}, but the captured payment is ${money(o.cap)} (difference ${money(Math.abs(o.ls-o.cap))}). Net revenue uses the payment; the line records have a data-quality issue.`:`✓ The lines add up to ${money(o.ls)}, the same as the captured payment.`;
  const all=cu?DET.byCust.get(cu.id):[],cdone=all.filter(x=>!x.x).length;
  return`<div class="ch"><div><p class="dk">Order record</p><h2 class="oid">${idh(o.id)}</h2><p class="hint">${dfmt(o.m,o.day)} · ${o.r} · ${o.c}</p></div>${close}</div>
  ${inSet?"":`<p class="dout">This order is not in the current selection (${esc(dWhere(o,sl))}). It is shown because it was opened by its ID.</p>`}
  <p class="dst"><span class="pill${o.x?" x":""}">${o.x?"Cancelled":"Completed"}</span> <span>Payment ${o.pay.toLowerCase()}</span>${o.ret?` <span>· Returned items</span>`:""}</p>
  <dl class="kv"><dt>Payment date</dt><dd>${dfmt(o.m,o.day)}</dd><dt>Captured</dt><dd>${money(o.cap)}</dd><dt>Refunded</dt><dd>${o.ref?"−"+money(o.ref):money(0)}</dd><dt class="t">Net revenue</dt><dd class="t">${money(o.nr)}</dd></dl>
  <h3>Order lines (${o.lines.length})</h3>
  <div class="ltw"><table class="ltbl"><thead><tr><th scope="col">Line</th><th scope="col">Product</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Amount</th></tr></thead><tbody>${lines}</tbody><tfoot><tr><th scope="row" colspan="4">Line total</th><td>${money(o.ls)}</td></tr></tfoot></table></div>
  <p class="recon${o.mis?" bad":""}">${chk}</p>
  ${o.iss.length?`<h3>Data quality</h3><ul class="dfl">${o.iss.map(t=>`<li>${t}</li>`).join("")}</ul>`:""}
  <h3>Customer</h3>
  ${cu?`<dl class="kv"><dt>Customer ID</dt><dd>${idh(cu.id)}</dd><dt>Segment</dt><dd>${cu.seg}</dd><dt>Home region</dt><dd>${cu.home}</dd><dt>Customer since</dt><dd>${cu.su?dfmt(cu.su[0],cu.su[1],2025):`<span class="mut">Not recorded</span>`}</dd><dt>Orders Jan–Sep 2026</dt><dd>${all.length} (${cdone} completed)</dd></dl>
  ${cu.home!==o.r?`<p class="dhelp">Booked in ${o.r}, but the customer’s home region is ${cu.home}.</p>`:""}
  <button type="button" class="back" id="dCustQ" data-c="${cu.id}">List this customer’s orders in the selection</button>`:`<p class="dhelp">Unknown customer: the customer ID on this order is not in the customer list, so no customer details exist.</p>`}`}
