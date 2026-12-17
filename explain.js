// "Explain with AI" next to the Net revenue tile and next to each region in the ranking.
// Figures come from the same rows as the dashboard. Engine: Claude when hosted on claude.ai, otherwise the server route /api/explain (key stays on the server).
(function init(){
  if(typeof render!=="function"||typeof S==="undefined"||typeof ROWS==="undefined"||!ROWS.length||!document.getElementById("rank"))return setTimeout(init,80);
  const MO=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],QN={"1-3":"Q1","4-6":"Q2","7-9":"Q3","1-9":"Jan–Sep"};
  const pn=(a,b)=>(QN[a+"-"+b]||(a===b?MO[a-1]:MO[a-1]+"–"+MO[b-1]))+" 2026";
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const r2=v=>Math.round(v*100)/100,$$=id=>document.getElementById(id);
  const usd=v=>(v<0?"-":"")+"$"+Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const sg=v=>(v<0?"-":"+")+usd(Math.abs(v)),pc=(v,d=1)=>v==null?"n/a":(v<0?"":"+")+v.toFixed(d)+"%";
  document.head.insertAdjacentHTML("beforeend",`<style>
.rkw{display:flex;align-items:center;gap:8px}.rkw>.rk{flex:1;min-width:0}
.rkw .why{white-space:nowrap!important;line-height:1}.why{flex:none;font:600 12px/1 Inter,system-ui,sans-serif;color:#f2a591;background:rgba(224,122,98,.1);border:1px solid rgba(242,165,145,.45);border-radius:999px;padding:7px 10px;cursor:pointer;white-space:nowrap}
.why:hover,.why:focus-visible,.why[aria-expanded=true]{background:#f2a591;color:#1a1210}
.xbtn{margin-top:12px;font:inherit;font-size:13px;color:var(--ink);background:rgba(224,122,98,.12);border:1px solid rgba(242,165,145,.55);border-radius:999px;padding:8px 15px;cursor:pointer}
.xbtn:hover,.xbtn:focus-visible{background:rgba(224,122,98,.22)}
.ins{position:fixed;z-index:70;width:min(400px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#17191e;border:1px solid rgba(242,165,145,.45);border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.6);color:#ece8e2;font:14px/1.5 Inter,system-ui,sans-serif;padding:16px 18px 14px}
.ins[hidden]{display:none}
.ins .k{display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#f2a591}
.ins .k button{background:none;border:0;color:#a9a39b;font-size:20px;line-height:1;cursor:pointer;padding:2px 6px;border-radius:8px}
.ins .k button:hover,.ins .k button:focus-visible{color:#fff;background:rgba(255,255,255,.08)}
.ins .ans{margin:0;font-size:15px;line-height:1.55}.ins h3{margin:6px 0 8px;font:600 19px/1.25 Fraunces,Georgia,serif;color:#fff}
.ins .lb{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#a9a39b;margin:10px 0 4px}
.ins ul{margin:0;padding-left:18px}.ins li{margin:3px 0}
.ins .hy{background:rgba(242,165,145,.08);border-left:3px solid #f2a591;padding:7px 10px;border-radius:0 8px 8px 0}
.ins .ck{background:rgba(255,255,255,.04);border-left:3px solid #8a92a0;padding:7px 10px;border-radius:0 8px 8px 0}
.ins details{margin-top:12px;font-size:12px;color:#8f8a83}.ins details pre{white-space:pre-wrap;font:12px/1.5 Inter,system-ui,sans-serif;margin:6px 0 0}
.ins .ld{color:#a9a39b}.ins .ld::after{content:"…";animation:dd 1.2s steps(4) infinite}@keyframes dd{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"…"}}
@media(max-width:600px){.why .lg{display:none}.why{padding:7px 9px}.ins{left:0!important;right:0;bottom:0;top:auto!important;width:100vw;max-height:80vh;border-radius:18px 18px 0 0}}
@media(prefers-reduced-motion:reduce){.ins .ld::after{animation:none}}
</style>`);
  // ---------- figures (same rows and definitions as the dashboard) ----------
  const sum=rs=>{const t={o:0,can:0,fu:0,ref:0,nr:0};rs.forEach(r=>{for(const k in t)t[k]+=r[k]});for(const k in t)t[k]=r2(t[k]);t.aov=t.fu?t.nr/t.fu:null;t.cr=t.o?t.can/t.o*100:null;return t};
  const st=(x,lbl)=>`${lbl}: ${usd(x.nr)} net revenue from ${x.o} orders (${x.fu} completed, ${x.can} cancelled = ${x.cr==null?"n/a":x.cr.toFixed(1)+"%"}); average order ${x.aov==null?"n/a":usd(x.aov)}; refunds ${usd(x.ref)}`;
  function figs(reg){
    let a=S.a,b=S.b;const ch=S.ch,inCh=r=>ch==="All"||r.c===ch,inR=r=>!reg||r.r===reg,who=reg||"All regions",scope=`${who}, ${ch==="All"?"all channels":ch+" channel"}`;
    if(a>9)return{note:`There is no data for ${pn(a,b)} yet (the data ends on 27 Sep 2026).`,who,period:pn(a,b)};
    const days=(x,y)=>{const DM=[31,28,31,30,31,30,31,31,30];let t=0;for(let m=x;m<=y;m++)t+=DM[m-1];return t};
    const note=y=>y===9?[`Note: data ends 27 Sep 2026, so ${pn(a,b)} has ${days(a,b)-3} of ${days(a,b)} days of data.`]:[];
    let L=b-a+1,pa=a-L,pb=a-1,latest=false;
    if(pa<1&&reg){ // no earlier period: compare the region with the average of the other regions
      const cur=ROWS.filter(r=>r.m>=a&&r.m<=b&&inCh(r)),C=sum(cur.filter(r=>r.r===reg)),O=sum(cur.filter(r=>r.r!==reg)),n=REGIONS.length-1;
      if(!C.o)return{note:`${who} has no orders in ${pn(a,b)}.`,who,period:pn(a,b)};
      const avg=r2(O.nr/n),d=r2(C.nr-avg);
      const t=[`Metric: net revenue (captured payments minus refunds, USD), ${ch==="All"?"all channels":ch+" channel"}, ${pn(a,b)}.`,
        `This value (${who}): ${usd(C.nr)} from ${C.fu} completed orders (${C.can} cancelled).`,
        `Comparison value (average of the other ${n} regions, same period): ${usd(avg)} from ${r2(O.fu/n)} completed orders on average (${r2(O.can/n)} cancelled).`,
        `Difference: ${sg(d)} (${pc(avg?d/avg*100:null)}).`,...note(b)];
      return{text:t.join("\n"),who,period:pn(a,b),prev:"other regions",head:{nr:C.nr,d}}}
    if(pa<1){a=7;b=9;L=3;pa=4;pb=6;latest=true}  // total, no earlier period: latest quarter vs the one before
    const C=sum(ROWS.filter(r=>r.m>=a&&r.m<=b&&inCh(r)&&inR(r))),P=sum(ROWS.filter(r=>r.m>=pa&&r.m<=pb&&inCh(r)&&inR(r)));
    if(!C.o||!P.o)return{note:`${who} has no orders in one of the two periods, so there is nothing to compare.`,who,period:pn(a,b)};
    const d=r2(C.nr-P.nr);
    const t=[`Metric: net revenue (captured payments minus refunds, USD), ${scope}.`+(latest?" Jan–Sep has no earlier period, so this compares the latest quarter with the one before.":""),
      `This value (${pn(a,b)}): ${usd(C.nr)} from ${C.fu} completed orders (${C.can} cancelled).`,
      `Previous value (${pn(pa,pb)}): ${usd(P.nr)} from ${P.fu} completed orders (${P.can} cancelled).`,
      `Change: ${sg(d)} (${pc(P.nr?d/P.nr*100:null)}).`,...note(b)];
    return{text:t.join("\n"),who,period:pn(a,b),prev:pn(pa,pb),head:{nr:C.nr,d},a,b}}
  // ---------- AI ----------
  const INSTR="You explain dashboard figures to a business reader. Use only the figures provided and keep their units. In up to three sentences, describe what changed and suggest one possible reason, clearly labelled as a hypothesis. End with one thing the reader could check.";
  let eng=null;
  async function getEng(){if(eng)return eng;if(!(window.claude&&typeof window.claude.use==="function"))return null;try{eng=await window.claude.use("sample")}catch(e){eng=null}return eng}
  async function insight(f,reg){const e=await getEng();
    if(e){const r=await e(`${INSTR}\n\nFigures:\n${f.text}\n\nAnswer in plain text, no headings, no bullet points, no markdown.`);
      const t=(r&&r.text||"").replace(/\*\*/g,"").trim();if(!t)throw new Error("The AI returned an empty answer. Please try again.");return{text:t,engine:"Claude",sent:f.text}}
    const r=await fetch("/api/explain",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({a:S.a,b:S.b,ch:S.ch,region:reg||null})});
    const j=await r.json().catch(()=>({error:"Unexpected answer from the server."}));
    if(j.note)return{text:j.note,engine:"",sent:""};if(!r.ok||j.error)throw new Error(j.error||"Something went wrong. Please try again.");
    return{text:j.text,engine:j.model,sent:j.figures}}
  // ---------- UI ----------
  const card=document.createElement("div");card.className="ins";card.hidden=true;card.setAttribute("role","dialog");card.setAttribute("aria-label","Explain with AI");document.body.append(card);
  const xb=document.createElement("button");xb.type="button";xb.className="xbtn";xb.id="xBtn";xb.textContent="✦ Explain with AI";
  let openBy=null,cur=null,seq=0;
  function place(el){if(matchMedia("(max-width:600px)").matches){card.style.top="";card.style.left="";return}
    const r=el.getBoundingClientRect(),w=card.offsetWidth||400,h=card.offsetHeight||300;
    let left=r.right+10;if(left+w>innerWidth-12)left=Math.max(12,r.left-w-10);if(left<12)left=Math.min(innerWidth-w-12,Math.max(12,r.left));
    let top=Math.min(Math.max(12,r.top-20),innerHeight-h-12);if(left===Math.max(12,r.left))top=Math.min(r.bottom+8,innerHeight-h-12);
    card.style.left=left+"px";card.style.top=Math.max(12,top)+"px"}
  function close(focus){card.hidden=true;card.innerHTML="";if(openBy){openBy.setAttribute("aria-expanded","false");if(focus)openBy.focus()}openBy=null;cur=null;seq++}
  const top=(t)=>`<div class="k"><span>✦ Explain with AI · ${esc(t)}</span><button type="button" id="insX" aria-label="Close insight">×</button></div>`;
  async function show(el,reg){
    if(openBy===el&&!card.hidden){close(true);return}
    close(false);{const rr=el.getBoundingClientRect();if(rr.bottom>innerHeight-120||rr.top<80)el.scrollIntoView({block:"center"})}openBy=el;el.setAttribute("aria-expanded","true");const my=++seq,f=figs(reg);cur=`${reg}|${S.a}-${S.b}-${S.ch}`;
    card.hidden=false;
    if(f.note){card.innerHTML=top(`${f.who} · ${f.period}`)+`<p class="ans">${esc(f.note)}</p>`;place(el);return}
    card.innerHTML=top(`${f.who} · ${f.period} vs ${f.prev}`)+`<h3>${esc(f.who)}: ${esc(usd(f.head.nr))} (${esc(sg(f.head.d))})</h3><div class="ld">Asking the AI model</div>`;place(el);
    try{const o=await insight(f,reg);if(my!==seq)return;
      card.innerHTML=top(`${f.who} · ${f.period} vs ${f.prev}${o.engine?" · "+o.engine:""}`)+`<h3>${esc(f.who)}: ${esc(usd(f.head.nr))} (${esc(sg(f.head.d))})</h3><p class="ans">${esc(o.text)}</p>`+(o.sent?`<details><summary>Figures sent to the AI (same as the dashboard)</summary><pre>${esc(o.sent)}</pre></details>`:"");
      place(el)}
    catch(e){if(my!==seq)return;card.innerHTML=top(`${f.who} · ${f.period}`)+`<h3>The explanation could not be loaded.</h3><p class="ans">${esc(e&&e.code==="not_granted"?"Claude wasn't allowed to answer. Click the button again and choose Allow.":e&&e.code==="rate_limited"?"Too many requests in a short time. Wait a moment and try again.":(e&&e.message)||"Please try again.")}</p>`;place(el)}}
  card.addEventListener("click",e=>{if(e.target.closest("#insX"))close(true)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!card.hidden)close(true)});
  document.addEventListener("mousedown",e=>{if(!card.hidden&&!card.contains(e.target)&&!e.target.closest(".why,#xBtn"))close(false)});
  addEventListener("scroll",()=>{if(!card.hidden&&openBy&&!matchMedia("(max-width:600px)").matches)place(openBy)},{passive:true});
  xb.onclick=()=>show(xb,null);
  function sync(){
    const k=$$("kpis");if(k&&xb.previousElementSibling!==k)k.insertAdjacentElement("afterend",xb);
    document.querySelectorAll("#rank > .rk").forEach(rk=>{const w=document.createElement("div");w.className="rkw";rk.replaceWith(w);w.append(rk);
      const b=document.createElement("button");b.type="button";b.className="why";b.textContent="✦ Explain";b.title="Explain with AI";b.dataset.r=rk.dataset.r;b.setAttribute("aria-expanded","false");b.setAttribute("aria-label",`Explain ${rk.dataset.r}'s net revenue with AI`);
      b.onclick=e=>{e.stopPropagation();show(b,b.dataset.r)};w.append(b)});
    if(!card.hidden&&cur){const [r]=cur.split("|");if(cur!==`${r}|${S.a}-${S.b}-${S.ch}`||!document.body.contains(openBy))close(false)}}
  const orig=render;window.render=function(){const r=orig.apply(this,arguments);try{sync()}catch(e){}return r};
  sync();
})();

document.head.appendChild(Object.assign(document.createElement("script"),{src:"ask.js?v=1"}));
