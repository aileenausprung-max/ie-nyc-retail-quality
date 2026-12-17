// "Ask AI" chat (the course's "Ask your data" exercise): sends the question and the last three messages to /api/ask (server builds the KPI table and calls the AI; no key in the browser).
(function init(){
  if(typeof render!=="function"||!document.getElementById("kpis"))return setTimeout(init,80);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),$$=id=>document.getElementById(id);
  document.head.insertAdjacentHTML("beforeend",`<style>
.askfab{position:fixed;right:22px;bottom:22px;z-index:60;display:flex;align-items:center;gap:8px;font:600 14px/1 Inter,system-ui,sans-serif;color:#1a1210;background:#f2a591;border:0;border-radius:999px;padding:14px 20px;box-shadow:0 12px 32px rgba(0,0,0,.45);cursor:pointer}
.askfab:hover,.askfab:focus-visible{background:#f6b8a7}.askfab[hidden]{display:none}
.askp{position:fixed;right:18px;bottom:18px;z-index:61;width:min(440px,calc(100vw - 24px));height:min(660px,calc(100vh - 36px));display:flex;flex-direction:column;background:#15171c;border:1px solid rgba(255,255,255,.12);border-radius:20px;box-shadow:0 24px 60px rgba(0,0,0,.55);color:#ece8e2;font:14px/1.5 Inter,system-ui,sans-serif;overflow:hidden}
.askp[hidden]{display:none}
.askh{padding:14px 16px 10px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.askh h2{margin:0;font:600 20px/1.2 Fraunces,Georgia,serif;color:#fff}.askh p{margin:3px 0 0;font-size:12px;color:#a9a39b}
.askh .btns{display:flex;gap:6px;align-items:center}
.asknew{font:12px Inter,system-ui,sans-serif;color:#a9a39b;background:none;border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:5px 10px;cursor:pointer}
.askx{background:none;border:0;color:#a9a39b;font-size:22px;line-height:1;cursor:pointer;padding:2px 6px;border-radius:8px}
.asknew:hover,.asknew:focus-visible,.askx:hover,.askx:focus-visible{color:#fff;border-color:#f2a591}
.asklog{flex:1;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.msg{max-width:90%;padding:9px 12px;border-radius:14px;white-space:pre-line}
.msg.u{align-self:flex-end;background:#3a2a26;border:1px solid rgba(242,165,145,.35)}
.msg.a{align-self:flex-start;background:#1e2127;border:1px solid rgba(255,255,255,.08)}
.msg.a small{display:block;margin-top:5px;font-size:11px;color:#8f8a83}
.msg.err{border-color:rgba(242,165,145,.7)}
.hello{color:#a9a39b;font-size:13px}.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.chip2{font:inherit;font-size:12.5px;color:#ece8e2;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:6px 11px;cursor:pointer;text-align:left}
.chip2:hover,.chip2:focus-visible{border-color:#f2a591;color:#fff}
.askf{display:flex;gap:8px;padding:10px 12px 12px;border-top:1px solid rgba(255,255,255,.08)}
.askf textarea{flex:1;resize:none;height:44px;font:15px/1.4 Inter,system-ui,sans-serif;color:#ece8e2;background:#0f1114;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:11px 12px}
.askf textarea:focus{outline:2px solid #f2a591;outline-offset:1px}
.askf button{font:600 14px Inter,system-ui,sans-serif;color:#1a1210;background:#f2a591;border:0;border-radius:12px;padding:0 16px;cursor:pointer}
.askf button:disabled{opacity:.5;cursor:wait}
.dots::after{content:"…";animation:dd2 1.2s steps(4) infinite}@keyframes dd2{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"…"}}
@media(max-width:600px){.askp{right:0;bottom:0;width:100vw;height:100dvh;border-radius:0}.askfab{right:14px;bottom:14px}}
@media(prefers-reduced-motion:reduce){.dots::after{animation:none}}
</style>`);
  const SUGG=["What was net revenue in Q3 2026?","Which region had the lowest net revenue in Q3?","And in Q2?","What was the cancellation rate in September?","Will sales go up next year?","What's the weather tomorrow in New York?"];
  const fab=document.createElement("button");fab.type="button";fab.className="askfab";fab.innerHTML='<span aria-hidden="true">✦</span> Ask AI';
  const pnl=document.createElement("section");pnl.className="askp";pnl.hidden=true;pnl.setAttribute("role","dialog");pnl.setAttribute("aria-label","Ask AI");
  pnl.innerHTML='<div class="askh"><div><h2>Ask AI</h2><p>Answers about net revenue, orders, cancellation, refunds, average order value and data quality, Jan–Sep 2026.</p></div><div class="btns"><button type="button" class="asknew" id="askNew">New chat</button><button type="button" class="askx" id="askX" aria-label="Close">×</button></div></div><div class="asklog" id="askLog" aria-live="polite"></div><form class="askf" id="askF"><textarea id="askQ" rows="1" placeholder="Ask about your KPIs…" aria-label="Your question"></textarea><button type="submit" id="askGo">Ask</button></form>';
  document.body.append(fab,pnl);
  let HIST=[],busy=false;const KEY="askai-chat-v1";
  const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(HIST))}catch(e){}};
  try{const h=JSON.parse(sessionStorage.getItem(KEY)||"[]");if(Array.isArray(h))HIST=h.filter(m=>m&&typeof m.content==="string")}catch(e){}
  function hello(){$$("askLog").innerHTML=`<div class="hello">Try a question, then a follow-up such as “And in Q2?”.</div><div class="chips">${SUGG.map(c=>`<button type="button" class="chip2">${esc(c)}</button>`).join("")}</div>`}
  function add(cls,html){const d=document.createElement("div");d.className="msg "+cls;d.innerHTML=html;$$("askLog").append(d);$$("askLog").scrollTop=1e9;return d}
  function redraw(){$$("askLog").innerHTML="";HIST.forEach(m=>add(m.role==="user"?"u":"a",esc(m.content)+(m.model?`<small>${esc(m.model)}</small>`:"")))}
  async function call(q,hist){const c=new AbortController(),t=setTimeout(()=>c.abort(),50000);
    try{const r=await fetch("/api/ask",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:q,history:hist}),signal:c.signal});
      const j=await r.json().catch(()=>({error:"Unexpected answer from the server."}));
      if(!r.ok||j.error)throw new Error(j.error||"Something went wrong.");return j}
    catch(e){throw new Error(e&&e.name==="AbortError"?"The AI took too long to answer.":(e&&e.message)||"Something went wrong.")}
    finally{clearTimeout(t)}}
  async function direct(q,hist){ // fallback: the server prepares context+instructions+table+history, the browser asks the free model (no key)
    const p=await fetch("/api/ask",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:q,history:hist,prepare:true})});
    const pj=await p.json();if(!p.ok||!pj.messages)throw new Error("Could not prepare the question.");
    const c=new AbortController(),t=setTimeout(()=>c.abort(),40000);
    try{const r=await fetch("https://text.pollinations.ai/openai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"openai",temperature:0.1,messages:pj.messages}),signal:c.signal});
      const j=await r.json().catch(()=>({}));const a=j&&j.choices&&j.choices[0]&&j.choices[0].message&&(j.choices[0].message.content||"").trim();
      if(!r.ok||!a)throw new Error("busy");return{answer:a.replace(/\*\*/g,""),model:(j.model||"openai")+" via Pollinations (free, no key)"}}
    finally{clearTimeout(t)}}
  async function ask(q){q=q.trim();if(busy||!q)return;busy=true;$$("askGo").disabled=true;
    if(!HIST.length)$$("askLog").innerHTML="";
    add("u",esc(q));const a=add("a",'<span class="dots">Looking at the data</span>');
    const hist=HIST.map(m=>({role:m.role,content:m.content})).slice(-3);
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    try{let j=null,last;
      const tries=[()=>call(q,hist),()=>direct(q,hist),async()=>{a.innerHTML='<span class="dots">The free AI is busy, waiting a moment</span>';await wait(12000);return direct(q,hist)},()=>call(q,hist)];
      for(const t of tries){try{j=await t();break}catch(e){last=e;a.innerHTML='<span class="dots">The free AI is busy, trying again</span>'}}
      if(!j)throw last;
      a.innerHTML=esc(j.answer)+`<small>${esc(j.model||"")}</small>`;
      HIST.push({role:"user",content:q},{role:"assistant",content:j.answer,model:j.model||""});save()}
    catch(e){a.classList.add("err");a.textContent="The free AI model is busy right now. Wait about 20 seconds and ask again; your conversation is kept."}
    finally{busy=false;$$("askGo").disabled=false;$$("askLog").scrollTop=1e9;$$("askQ").focus()}}
  function open(){pnl.hidden=false;fab.hidden=true;if(!HIST.length)hello();else redraw();$$("askQ").focus()}
  function close(){pnl.hidden=true;fab.hidden=false;fab.focus()}
  fab.onclick=open;$$("askX").onclick=close;$$("askNew").onclick=()=>{if(busy)return;HIST=[];save();hello();$$("askQ").focus()};
  pnl.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
  $$("askLog").addEventListener("click",e=>{const c=e.target.closest(".chip2");if(c)ask(c.textContent)});
  $$("askF").addEventListener("submit",e=>{e.preventDefault();const t=$$("askQ"),q=t.value;t.value="";ask(q)});
  $$("askQ").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$$("askF").requestSubmit()}});
})();
document.head.appendChild(Object.assign(document.createElement("script"),{src:"suggest.js?v=1"}));
document.head.appendChild(Object.assign(document.createElement("script"),{src:"n8n.js?v=1"}));
