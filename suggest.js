// "AI suggestions" card (course exercise "AI proposes, you approve"): the server checks a rule on every load,
// the AI proposes ONE action (email / task / data issue) with a draft, and nothing runs until a person clicks Approve.
(function init(){
  if(typeof render!=="function"||!document.getElementById("kpis"))return setTimeout(init,80);
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),$$=id=>document.getElementById(id);
  const when=t=>t?new Date(t).toLocaleString("en-US",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"}):"";
  const ICON={email:"✉",task:"☑",issue:"⚑"},LABEL={email:"Email the region manager",task:"Create a task for the Sales Ops team",issue:"Open a data issue"};
  document.head.insertAdjacentHTML("beforeend",`<style>
.sgc{margin:18px 0 6px;border:1px solid rgba(242,165,145,.45);border-radius:18px;background:linear-gradient(180deg,rgba(224,122,98,.09),rgba(255,255,255,.02));padding:18px 20px;color:#ece8e2;font:14px/1.5 Inter,system-ui,sans-serif;max-width:980px}
.sgc h3{margin:0;font:600 19px/1.25 Fraunces,Georgia,serif;color:#fff}
.sgc .top{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap}
.sgc .tag{display:inline-block;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#f2a591;margin-bottom:4px}
.sgc .muted{color:#a9a39b;font-size:12.5px}
.sgc .grid{display:grid;grid-template-columns:150px 1fr;gap:6px 14px;margin:12px 0}
.sgc .grid dt{color:#a9a39b;font-size:12.5px;padding-top:2px}.sgc .grid dd{margin:0}
.sgc .draft{white-space:pre-line;background:#0f1114;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px 12px}
.sgc .act{display:inline-flex;gap:6px;align-items:center;font-weight:600}
.sgc .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.sgc input{font:inherit;color:#ece8e2;background:#0f1114;border:1px solid rgba(255,255,255,.16);border-radius:10px;padding:8px 10px;width:190px}
.sgc input.num{width:64px}
.sgc button{font:600 13.5px Inter,system-ui,sans-serif;border-radius:999px;padding:9px 16px;cursor:pointer;border:1px solid rgba(255,255,255,.18);background:none;color:#ece8e2}
.sgc button.ok{background:#f2a591;color:#1a1210;border-color:#f2a591}
.sgc button:hover,.sgc button:focus-visible{border-color:#f2a591;color:#fff}.sgc button.ok:hover{color:#1a1210;background:#f6b8a7}
.sgc button:disabled{opacity:.5;cursor:wait}
.sgc .done{border-left:3px solid #f2a591;padding:6px 0 6px 12px;margin-top:10px}
.sglog{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px}
.sglog[hidden]{display:none}
.sglog .box{background:#15171c;border:1px solid rgba(255,255,255,.12);border-radius:18px;width:min(980px,100%);max-height:88vh;overflow:auto;padding:18px 20px;color:#ece8e2;font:13.5px/1.45 Inter,system-ui,sans-serif}
.sglog h3{margin:0 0 4px;font:600 20px Fraunces,Georgia,serif;color:#fff}.sglog h4{margin:18px 0 6px;font-size:14px;color:#f2a591}
.sglog table{width:100%;border-collapse:collapse}.sglog th,.sglog td{text-align:left;vertical-align:top;padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.08)}
.sglog th{color:#a9a39b;font-weight:500;font-size:12px}.sglog td.b{white-space:pre-line;max-width:380px}
.sglog .st{font-weight:600}.sglog .st.approved{color:#9fd3a8}.sglog .st.rejected{color:#f2a591}
.sglog .x{float:right;background:none;border:0;color:#a9a39b;font-size:24px;cursor:pointer}
.dots2::after{content:"…"}
@media(max-width:640px){.sgc .grid{grid-template-columns:1fr}}
</style>`);
  const card=document.createElement("section");card.className="sgc";card.setAttribute("aria-live","polite");card.id="sgCard";
  const logm=document.createElement("div");logm.className="sglog";logm.hidden=true;logm.setAttribute("role","dialog");logm.setAttribute("aria-label","Action log");
  document.body.append(logm);
  let LIMIT=15,STATE=null;
  const name=()=>{try{return localStorage.getItem("sg-name")||""}catch(e){return""}};
  function place(){const a=$$("xBtn")||$$("kpis");if(a&&a.nextElementSibling!==card)a.insertAdjacentElement("afterend",card)}
  setInterval(place,600);place();
  async function api(body){const r=await fetch("/api/suggest",{method:body?"POST":"GET",headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
    const j=await r.json().catch(()=>({error:"Unexpected answer from the server."}));if(!r.ok||j.error)throw new Error(j.error||"Something went wrong.");return j}
  async function browserAI(messages){ // fallback when the server's free AI quota is busy: same prompt, answer stored by the server
    for(let i=0;i<3;i++){if(i)await new Promise(r=>setTimeout(r,8000));
      try{const r=await fetch("https://text.pollinations.ai/openai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"openai",temperature:0.2,messages})});
        const j=await r.json();const t=j.choices[0].message.content,m=t.match(/\{[\s\S]*\}/);const c=JSON.parse(m[0]);if(LABEL[c.action]&&c.title&&c.draft)return{...c,model:(j.model||"openai")+" via Pollinations (free, no key)"}}catch(e){}}
    throw new Error("The free AI model is busy right now. Wait about 20 seconds and click “Check again”.")}
  const head=s=>`<div class="top"><div><span class="tag">✦ AI suggestions</span><h3>${s}</h3></div><button type="button" id="sgLog">Action log</button></div>`;
  const ruleLine=s=>`<p class="muted">Rule checked on every load: ${esc(s.rule)}</p>`;
  const limitRow=()=>`<div class="row muted"><label for="sgLim">Alert limit</label><input class="num" id="sgLim" type="number" min="1" max="90" value="${LIMIT}">%<button type="button" id="sgRe">Check again</button></div>`;
  function draw(s,msg){STATE=s;let h="";
    if(!s.triggered){h=head("No region needs attention right now")+ruleLine(s)+`<p class="muted">${s.checks.map(c=>`${esc(c.region)} ${c.change_pct>0?"+":""}${c.change_pct}%`).join(" · ")}</p>`+limitRow()}
    else if(s.proposal&&s.proposal.status==="pending"){const p=s.proposal;
      h=head(`${esc(p.region)} needs attention: the AI proposes an action`)+ruleLine(s)+
      `<dl class="grid"><dt>What happened</dt><dd>${esc(p.evidence)}</dd>
       <dt>Proposed action</dt><dd><span class="act">${ICON[p.action]} ${esc(LABEL[p.action])}</span></dd>
       <dt>${p.action==="email"?"Subject":"Title"}</dt><dd>${esc(p.title)}</dd>
       <dt>Draft</dt><dd><div class="draft">${esc(p.draft)}</div><span class="muted">Proposal #${p.id} · ${esc(p.model)} · nothing is sent until you approve</span></dd></dl>
       <div class="row"><label for="sgBy" class="muted">Approved / rejected by</label><input id="sgBy" placeholder="Your name" value="${esc(name())}" autocomplete="name">
       <button type="button" class="ok" id="sgOk">Approve</button><button type="button" id="sgNo">Reject</button></div>`}
    else{const l=s.last;h=head(`${esc(s.checks.find(c=>c.triggered).region)} needs attention`)+ruleLine(s)+`<p>${esc(s.evidence)}</p>`+
      (l?`<p class="done">Last proposal #${l.id} (${ICON[l.action]} ${esc(LABEL[l.action])}) was <b>${esc(l.status)}</b> by ${esc(l.decided_by)} on ${esc(when(l.decided_at))}.${l.status==="approved"?" The action is in the Action log.":" Nothing was sent."}</p>`:"")+
      `<div class="row"><button type="button" class="ok" id="sgNew">Ask AI for a new proposal</button></div>`+limitRow()}
    if(msg)h+=`<p class="done">${msg}</p>`;
    card.innerHTML=h;
    $$("sgLog").onclick=openLog;
    if($$("sgRe"))$$("sgRe").onclick=()=>{LIMIT=Math.min(90,Math.max(1,+$$("sgLim").value||15));load()};
    if($$("sgNew"))$$("sgNew").onclick=()=>load(true);
    if($$("sgOk"))$$("sgOk").onclick=()=>decide("approved");
    if($$("sgNo"))$$("sgNo").onclick=()=>decide("rejected")}
  function wait(t){card.innerHTML=head(t)+`<p class="muted"><span class="dots2">Working</span></p>`;$$("sgLog").onclick=openLog}
  async function load(fresh){wait(fresh?"Asking the AI for a proposal":"Checking the rule");
    try{let s=await api({limit:LIMIT,fresh:!!fresh});
      if(s.busy&&s.messages){wait("The AI is busy, trying from your browser");const c=await browserAI(s.messages);s=await api({limit:LIMIT,save:c})}
      draw(s)}
    catch(e){card.innerHTML=head("AI suggestions are not available")+`<p class="muted">${esc(e.message)}</p><div class="row"><button type="button" id="sgRe2">Check again</button></div>`;$$("sgLog").onclick=openLog;$$("sgRe2").onclick=()=>load()}}
  async function decide(d){const by=$$("sgBy").value.trim();if(!by){$$("sgBy").focus();$$("sgBy").placeholder="Type your name first";return}
    try{localStorage.setItem("sg-name",by)}catch(e){}
    $$("sgOk").disabled=$$("sgNo").disabled=true;
    try{const r=await api({decide:{id:STATE.proposal.id,decision:d,by}});const p=r.proposal;
      const msg=d==="approved"?`✓ Approved by ${esc(p.decided_by)} on ${esc(when(p.decided_at))}. ${ICON[p.action]} ${esc(LABEL[p.action])}: done, see the Action log.`:`✕ Rejected by ${esc(p.decided_by)} on ${esc(when(p.decided_at))}. Nothing was sent or created.`;
      const s={...STATE,proposal:null,last:p};draw(s,msg)}
    catch(e){$$("sgOk").disabled=$$("sgNo").disabled=false;alertLine(e.message)}}
  function alertLine(t){card.insertAdjacentHTML("beforeend",`<p class="done">${esc(t)}</p>`)}
  async function openLog(){logm.hidden=false;logm.innerHTML=`<div class="box"><button class="x" aria-label="Close" id="sgX">×</button><h3>Action log</h3><p class="muted">Loading…</p></div>`;$$("sgX").onclick=closeLog;
    try{const l=await api({log:true});
      logm.innerHTML=`<div class="box"><button class="x" aria-label="Close" id="sgX">×</button><h3>Action log</h3><p class="muted">Every AI proposal with who approved or rejected it and when, and every action that was carried out. Stored in the app's database (Supabase).</p>
      <h4>Actions carried out (only after approval)</h4>${l.outbox.length?`<table><thead><tr><th>When</th><th>Action</th><th>To</th><th>Subject / title</th><th>Text</th><th>Approved by</th></tr></thead><tbody>${l.outbox.map(o=>`<tr><td>${esc(when(o.created_at))}</td><td>${ICON[o.action]} ${esc(LABEL[o.action])}</td><td>${esc(o.recipient)}</td><td>${esc(o.title)}</td><td class="b">${esc(o.body)}</td><td>${esc(o.approved_by)}</td></tr>`).join("")}</tbody></table>`:`<p class="muted">Nothing yet.</p>`}
      <h4>Decision record</h4>${l.proposals.length?`<table><thead><tr><th>#</th><th>Proposed</th><th>Region</th><th>Action</th><th>Status</th><th>Decided by</th><th>Decided at</th></tr></thead><tbody>${l.proposals.map(p=>`<tr><td>${p.id}</td><td>${esc(when(p.created_at))}</td><td>${esc(p.region)}</td><td>${ICON[p.action]} ${esc(LABEL[p.action])}</td><td class="st ${esc(p.status)}">${esc(p.status)}</td><td>${esc(p.decided_by||"–")}</td><td>${esc(when(p.decided_at)||"–")}</td></tr>`).join("")}</tbody></table>`:`<p class="muted">Nothing yet.</p>`}</div>`;
      $$("sgX").onclick=closeLog}
    catch(e){logm.querySelector(".muted").textContent=e.message}}
  function closeLog(){logm.hidden=true;if($$("sgLog"))$$("sgLog").focus()}
  logm.addEventListener("click",e=>{if(e.target===logm)closeLog()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!logm.hidden)closeLog()});
  load();
})();
