// "Test connection" card (course exercise "Set up n8n and run Hello World"): the page calls /api/n8n,
// the server calls the n8n workflow with a secret header, and the greeting comes back to the page.
(function init(){
  if(typeof render!=="function"||!document.getElementById("kpis"))return setTimeout(init,80);
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),$$=id=>document.getElementById(id);
  document.head.insertAdjacentHTML("beforeend",`<style>
.n8c{margin:12px 0 6px;border:1px solid rgba(255,255,255,.12);border-radius:18px;background:rgba(255,255,255,.02);padding:16px 20px;color:#ece8e2;font:14px/1.5 Inter,system-ui,sans-serif;max-width:980px}
.n8c .tag{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#a9a39b}
.n8c h3{margin:2px 0 0;font:600 18px/1.25 Fraunces,Georgia,serif;color:#fff}
.n8c .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.n8c input{font:inherit;color:#ece8e2;background:#0f1114;border:1px solid rgba(255,255,255,.16);border-radius:10px;padding:8px 10px;width:260px;max-width:100%}
.n8c input:focus-visible,.n8c button:focus-visible{outline:2px solid #f2a591;outline-offset:2px}
.n8c button{font:600 13.5px Inter,system-ui,sans-serif;border-radius:999px;padding:9px 16px;cursor:pointer;background:#f2a591;color:#1a1210;border:0}
.n8c button:disabled{opacity:.5;cursor:wait}
.n8c .out{margin-top:12px;border-left:3px solid #f2a591;padding:6px 0 6px 12px}
.n8c .out.err{border-color:#e07a62;color:#f2a591}
.n8c .muted{color:#a9a39b;font-size:12.5px}
</style>`);
  const card=document.createElement("section");card.className="n8c";card.id="n8Card";
  card.innerHTML=`<span class="tag">n8n · Hello World</span><h3>Test connection</h3>
  <p class="muted">Sends the project name to my n8n workflow through this app's server. The webhook URL and secret stay on the server.</p>
  <div class="row"><label for="n8P" class="muted">Project name</label><input id="n8P" value="Regional Revenue Overview" maxlength="80" autocomplete="off"><button type="button" id="n8Go">Test connection</button></div>
  <div id="n8Out" aria-live="polite"></div>`;
  function place(){const a=$$("sgCard")||$$("xBtn")||$$("kpis");if(a&&a.nextElementSibling!==card)a.insertAdjacentElement("afterend",card)}
  setInterval(place,700);place();
  const when=t=>new Date(t).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",second:"2-digit"});
  $$("n8Go").onclick=async()=>{const p=$$("n8P").value.trim(),o=$$("n8Out");if(!p){$$("n8P").focus();return}
    $$("n8Go").disabled=true;o.innerHTML=`<p class="out muted">Calling n8n…</p>`;
    try{const r=await fetch("/api/n8n",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({project:p})});
      const j=await r.json().catch(()=>({error:"Unexpected answer from the server."}));
      if(!r.ok||j.error)throw new Error(j.error||"Something went wrong.");
      o.innerHTML=`<div class="out"><b>${esc(j.message)}</b><br><span class="muted">Sent project “${esc(j.project)}” at ${esc(when(j.sentAt))} · answered in ${(j.ms/1000).toFixed(1)} s</span></div>`}
    catch(e){o.innerHTML=`<div class="out err">${esc(e.message)}</div>`}
    finally{$$("n8Go").disabled=false}};
})();
// "Record check" card (course exercises "Give your agent a reference file" and "Route a decision and read it back"):
// sends the selected order to the n8n agent (which reads /guide.md, routes ready / needs_info and saves the outcome in Supabase),
// then reads the saved row back from Supabase with a separate request (/api/results?id=...). Reopenable with ?result=<id>.
(function initCheck(){
  if(typeof render!=="function"||!document.getElementById("kpis"))return setTimeout(initCheck,80);
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),$$=id=>document.getElementById(id);
  const RG={M:"Midwest",N:"Northeast",S:"South",W:"West"},CH={O:"Online",P:"Partner",S:"Store"},DQ={u:"Unknown customer",d:"Order date unreadable"};
  document.head.insertAdjacentHTML("beforeend",`<style>
.rcc{margin:12px 0 6px;border:1px solid rgba(255,255,255,.12);border-radius:18px;background:rgba(255,255,255,.02);padding:16px 20px;color:#ece8e2;font:14px/1.5 Inter,system-ui,sans-serif;max-width:980px}
.rcc .tag{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#a9a39b}.rcc h3{margin:2px 0 0;font:600 18px/1.25 Fraunces,Georgia,serif;color:#fff}
.rcc .muted{color:#a9a39b;font-size:12.5px}.rcc .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.rcc input{font:inherit;color:#ece8e2;background:#0f1114;border:1px solid rgba(255,255,255,.16);border-radius:10px;padding:8px 10px;width:120px}
.rcc button{font:600 13.5px Inter,system-ui,sans-serif;border-radius:999px;padding:9px 16px;cursor:pointer;background:#f2a591;color:#1a1210;border:0}.rcc button:disabled{opacity:.5;cursor:wait}
.rcc button.sec{background:none;color:#ece8e2;border:1px solid rgba(255,255,255,.2)}
.rcc input:focus-visible,.rcc button:focus-visible,.rcc a:focus-visible{outline:2px solid #f2a591;outline-offset:2px}
.rcc .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-top:12px}
.rcc .box{border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:10px 12px;background:#0f1114}
.rcc .box h4{margin:0 0 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#a9a39b;font-weight:500}
.rcc dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0;font-size:13px}.rcc dt{color:#a9a39b}.rcc dd{margin:0;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.rcc .miss{color:#f2a591}.rcc .ok{color:#9fd3a8}.rcc .bad{color:#f2a591}.rcc .big{font-size:16px;font-weight:600}
.rcc table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}.rcc th,.rcc td{text-align:left;padding:6px 6px;border-top:1px solid rgba(255,255,255,.08);vertical-align:top}.rcc th{color:#a9a39b;font-weight:500}
.rcc td a{color:#ece8e2}.rcc tr.cur td{background:rgba(242,165,145,.08)}
@media(max-width:640px){.rcc .two{grid-template-columns:1fr}}
</style>`);
  const card=document.createElement("section");card.className="rcc";card.id="rcCard";
  card.innerHTML=`<span class="tag">n8n agent · reference file · Supabase</span><h3>Record check</h3>
  <p class="muted">The n8n agent reads my guide (guide.md) with its read tool, routes the selected order to <b>ready</b> (final record) or <b>needs_info</b> (draft with a question) and saves the outcome in Supabase. The saved row is then read back from Supabase with a separate request.</p>
  <div class="row"><label for="rcId" class="muted">Selected order</label><input id="rcId" value="O00008" maxlength="6" autocomplete="off"><button type="button" id="rcGo">Check &amp; save</button><a class="muted" href="guide.md" target="_blank" rel="noopener">Open guide.md</a></div>
  <div class="two"><div class="box"><h4>Selection sent to n8n</h4><dl id="rcRec"></dl></div>
  <div class="box" aria-live="polite"><h4>Saved result · read from Supabase</h4><div id="rcOut" class="muted">No result open. Run a check or open a saved result below.</div></div></div>
  <div class="box" style="margin-top:12px"><h4>Recent saved results (Supabase table agent_results)</h4><div id="rcList" class="muted">Loading…</div><div class="row" style="margin-top:6px"><button type="button" class="sec" id="rcRefresh">Reload list</button></div></div>`;
  function place(){const vd=$$("viewD"),g=vd&&!vd.hidden&&vd.querySelector(".dgrid");const a=g||$$("n8Card");if(a&&a.nextElementSibling!==card)a.insertAdjacentElement("afterend",card)}
  setInterval(place,700);place();
  let RAW=null;
  function data(){return new Promise(ok=>{if(window.DETAIL_RAW)return ok(window.DETAIL_RAW);const s=document.createElement("script");s.src="detail.js?v=4203b9be";s.onload=()=>ok(window.DETAIL_RAW);document.head.append(s)})}
  async function record(id){RAW=RAW||await data();const r=RAW.o.split("|").map(x=>x.split(",")).find(x=>x[0]===id);if(!r)return null;
    const cap=+r[7]||0,ref=+r[8]||0,canc=r[5]==="x";
    return{order_id:r[0],payment_date:`2026-${r[1].slice(0,2)}-${r[1].slice(2)}`,region:RG[r[2]]||"",channel:CH[r[3]]||"",customer_id:r[4]==="UNKNOWN"?"":r[4],
      order_status:canc?"Cancelled":"Completed",net_revenue:canc?"0.00":(cap-ref).toFixed(2),data_quality_flag:DQ[r[10]]||"none"}}
  async function show(){const id=$$("rcId").value.trim().toUpperCase(),rec=await record(id),d=$$("rcRec");
    d.innerHTML=rec?Object.entries(rec).map(([k,v])=>`<dt>${esc(k)}</dt><dd class="${v===""?"miss":""}">${v===""?"(empty)":esc(v)}</dd>`).join(""):`<dt>order_id</dt><dd class="miss">${esc(id)} not found</dd>`;return rec}
  function fromHash(){const m=location.hash.match(/[#&]o=([^&]+)/);if(m){const v=decodeURIComponent(m[1]);if(v!==$$("rcId").value){$$("rcId").value=v;show()}}}
  window.addEventListener("hashchange",fromHash);fromHash();show();$$("rcId").addEventListener("change",show);
  const when=t=>new Date(t).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",second:"2-digit"});
  let CUR=null;
  function setParam(id){const u=new URL(location.href);if(id)u.searchParams.set("result",id);else u.searchParams.delete("result");history.replaceState(null,"",u.pathname+u.search+u.hash)}
  async function openResult(id){const o=$$("rcOut");CUR=id;o.innerHTML="Reading the saved row from Supabase…";
    try{const r=await fetch("/api/results?id="+encodeURIComponent(id),{cache:"no-store"});const j=await r.json().catch(()=>({error:"Unexpected answer from the server."}));
      if(!r.ok||j.error)throw new Error(j.error||"Could not read the saved result.");const x=j.result,good=x.status==="ready";
      o.innerHTML=`<dl><dt>Saved ID</dt><dd>${esc(x.id)}</dd><dt>Order</dt><dd>${esc(x.source_record_id)}</dd><dt>Status</dt><dd class="big ${good?"ok":"bad"}">${esc(x.status)}</dd><dt>Saved as</dt><dd>${esc(x.kind==="final"?"final record":"draft")}</dd><dt>Rule</dt><dd><b>${esc(x.rule_id)}</b></dd><dt>Reason</dt><dd>${esc(x.reason)}</dd><dt>Question</dt><dd>${x.question?esc(x.question):'<span class="muted">none</span>'}</dd><dt>Guide read</dt><dd>${esc(x.guide_version||"–")}</dd><dt>Saved at</dt><dd>${esc(when(x.created_at))}</dd></dl><p class="muted" style="margin:8px 0 0">Read from Supabase by ID · reopen any time with ?result=${esc(x.id)}</p>`;
      setParam(x.id);list()}
    catch(e){o.innerHTML=`<span class="bad">${esc(e.message)}</span>`}}
  async function list(){const l=$$("rcList");
    try{const r=await fetch("/api/results",{cache:"no-store"});const j=await r.json();if(!r.ok||j.error)throw new Error(j.error||"Could not load saved results.");
      l.innerHTML=j.results.length?`<table><thead><tr><th>Saved at</th><th>Order</th><th>Status</th><th>Rule</th><th>Question</th><th>ID</th></tr></thead><tbody>${j.results.map(x=>`<tr class="${x.id===CUR?"cur":""}"><td>${esc(when(x.created_at))}</td><td>${esc(x.source_record_id)}</td><td class="${x.status==="ready"?"ok":"bad"}">${esc(x.status)}</td><td>${esc(x.rule_id)}</td><td>${esc(x.question||"–")}</td><td><a href="?result=${esc(x.id)}${esc(location.hash)}" data-id="${esc(x.id)}">${esc(x.id.slice(0,8))}…</a></td></tr>`).join("")}</tbody></table>`:"No saved results yet."}
    catch(e){l.innerHTML=`<span class="bad">${esc(e.message)}</span>`}}
  $$("rcList").addEventListener("click",e=>{const a=e.target.closest("a[data-id]");if(a){e.preventDefault();openResult(a.dataset.id)}});
  $$("rcRefresh").onclick=list;
  $$("rcGo").onclick=async()=>{const rec=await show(),o=$$("rcOut");if(!rec){o.textContent="Choose an existing order ID (O00001–O00600).";return}
    $$("rcGo").disabled=true;o.innerHTML="The agent is reading the guide, routing and saving…";
    try{const r=await fetch("/api/n8n",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"check",record:rec})});
      const j=await r.json().catch(()=>({error:"Unexpected answer from the server."}));if(!r.ok||j.error)throw new Error(j.error||"Something went wrong.");
      await openResult(j.id)}
    catch(e){o.innerHTML=`<span class="bad">${esc(e.message)}</span>`}finally{$$("rcGo").disabled=false}};
  const p=new URL(location.href).searchParams.get("result");list();if(p)openResult(p);
})();
