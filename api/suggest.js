// Vercel serverless function: /api/suggest  ("AI proposes, you approve")
// GET            -> checks the rule on the dashboard data; returns the open proposal (creating one with the AI if needed)
// GET ?log=1     -> decision record (who approved/rejected what and when) + actions that were carried out
// POST {fresh}   -> ask the AI for a new proposal for the current alert
// POST {save}    -> browser fallback: store the AI's choice (the server recomputes all numbers itself)
// POST {decide:{id,decision,by}} -> approve or reject; ONLY "approved" runs the action (inside the database function ai_decide)
// Keys (SUPABASE_KEY, optional GROQ_API_KEY) stay on the server.
const R={M:"Midwest",N:"Northeast",S:"South",W:"West"},C={O:"Online",P:"Partner",S:"Store"};
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep"],REG=["Midwest","Northeast","South","West"];
const SB_URL=process.env.SUPABASE_URL||"https://ltciaytxijmqiexooawc.supabase.co",SB_KEY=process.env.SUPABASE_KEY;
const LATEST=8; // August 2026 = latest complete month (September has only 27 of 30 days)
const ACTIONS={email:"Email the region manager",task:"Create a task for the Sales Ops team",issue:"Open a data issue for the data team"};
async function loadRows(host){
  const res=await fetch(`https://${host}/data.js`);if(!res.ok)throw new Error("data "+res.status);
  const txt=await res.text(),m=txt.match(/RAW=`([\s\S]*?)`/);if(!m)throw new Error("data format");
  const rows=m[1].replace(/\s*\|\s*/g,"|").split("|").filter(s=>s.trim()).map(s=>{const[k,...n]=s.trim().split(" ");const v=n.map(Number);
    return{m:+k[0],r:R[k[1]],c:C[k[2]],o:v[0],can:v[1],fu:v[2],cap:v[3],ref:v[4],nr:v[5],fl:v[6]}});
  if(rows.reduce((s,r)=>s+r.o,0)!==600)throw new Error("data check");return rows}
const f2=v=>Math.round(v*100)/100,usd=v=>"$"+f2(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
function check(rows,limit){
  const rule=`Net revenue of a region in the latest complete month (${MONTHS[LATEST-1]} 2026) is more than ${limit}% below the average of its previous three months (${MONTHS[LATEST-4]}–${MONTHS[LATEST-2]} 2026).`;
  const sum=(g,m,k)=>rows.filter(r=>r.r===g&&r.m===m).reduce((a,r)=>a+r[k],0);
  const checks=REG.map(g=>{const value=sum(g,LATEST,"nr"),prev=[LATEST-3,LATEST-2,LATEST-1].map(m=>sum(g,m,"nr")),baseline=prev.reduce((a,b)=>a+b,0)/3;
    const change=(value-baseline)/baseline*100;
    return{region:g,value:f2(value),prev:prev.map(f2),baseline:f2(baseline),change_pct:Math.round(change*10)/10,
      orders:sum(g,LATEST,"o"),completed:sum(g,LATEST,"fu"),cancelled:sum(g,LATEST,"can"),flagged:sum(g,LATEST,"fl"),
      prevCompleted:Math.round([LATEST-3,LATEST-2,LATEST-1].map(m=>sum(g,m,"fu")).reduce((a,b)=>a+b,0)/3*10)/10,triggered:change<-limit}});
  const hit=checks.filter(c=>c.triggered).sort((a,b)=>a.change_pct-b.change_pct)[0]||null;
  return{rule,limit,checks,hit}}
function evidence(h){return `${h.region} net revenue in ${MONTHS[LATEST-1]} 2026 was ${usd(h.value)}, ${Math.abs(h.change_pct)}% below its average of ${usd(h.baseline)} for ${MONTHS[LATEST-4]}–${MONTHS[LATEST-2]} (${h.prev.map(usd).join(", ")}). Completed orders: ${h.completed} vs an average of ${h.prevCompleted}; ${h.cancelled} cancelled of ${h.orders}; ${h.flagged} orders with a data-quality flag.`}
function prompt(c){const h=c.hit;return[{role:"system",content:`You are the AI suggestions assistant inside the Regional Revenue Overview, a sales dashboard for the Head of Sales Operations of a retailer (synthetic data, Jan–Sep 2026). An alert rule was met. Choose exactly ONE action from this list and write a short draft for it:
- "email": ${ACTIONS.email} (${h.region})
- "task": ${ACTIONS.task}
- "issue": ${ACTIONS.issue}
Use only the numbers you are given; never invent numbers. You only PROPOSE: a person must approve before anything is sent or created. Reply with JSON only, no other text: {"action":"email|task|issue","title":"subject line or task/issue title, max 12 words","draft":"the email, task or issue text, max 90 words, quoting the key numbers"}`},
  {role:"user",content:`Rule: ${c.rule}\nWhat happened: ${evidence(h)}`}]}
async function ai(messages){
  const parse=t=>{const m=String(t).match(/\{[\s\S]*\}/);if(!m)throw new Error("no json");const j=JSON.parse(m[0]);if(!ACTIONS[j.action]||!j.title||!j.draft)throw new Error("bad json");return j};
  if(process.env.GROQ_API_KEY){const r=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+process.env.GROQ_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:"openai/gpt-oss-20b",temperature:0.2,reasoning_effort:"low",messages})});
    const j=await r.json();return{...parse(j.choices[0].message.content),model:"openai/gpt-oss-20b via Groq"}}
  const end=Date.now()+30000;
  for(let i=0;i<3&&Date.now()<end;i++){if(i)await new Promise(r=>setTimeout(r,1500*i));
    try{const r=await fetch("https://text.pollinations.ai/openai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"openai",temperature:0.2,messages}),signal:AbortSignal.timeout(Math.max(3000,Math.min(15000,end-Date.now())))});
      const j=await r.json().catch(()=>({}));const t=j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
      if(r.ok&&t)return{...parse(t),model:(j.model||"openai")+" via Pollinations (free, no key)"}}catch(e){}}
  throw new Error("busy")}
async function rpc(fn,args){if(!SB_KEY)throw new Error("SUPABASE_KEY is not set on the server");
  const r=await fetch(`${SB_URL}/rest/v1/rpc/${fn}`,{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},body:JSON.stringify(args||{})});
  const j=await r.json().catch(()=>null);if(!r.ok)throw new Error((j&&j.message)||("database "+r.status));return j}
async function store(c,choice){const h=c.hit;
  return rpc("ai_propose",{p_rule:c.rule,p_region:h.region,p_kpi:"Net revenue",p_period:`${MONTHS[LATEST-1]} 2026`,p_value:h.value,p_baseline:h.baseline,p_change_pct:h.change_pct,
    p_evidence:evidence(h),p_action:choice.action,p_title:String(choice.title).slice(0,200),p_draft:String(choice.draft).replace(/\*\*/g,"").slice(0,3000),p_model:String(choice.model||"").slice(0,120)})}
module.exports=async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  try{
    let body=req.method==="POST"?(req.body||{}):(req.query||{});if(typeof body==="string"){try{body=JSON.parse(body)}catch(e){body={}}}
    const limit=Math.min(90,Math.max(1,Number(body.limit)||15));
    if(body.log)return res.status(200).json(await rpc("ai_log"));
    if(body.decide){const d=body.decide;const p=await rpc("ai_decide",{p_id:Number(d.id),p_decision:d.decision==="approved"?"approved":"rejected",p_by:String(d.by||"").slice(0,80)});
      return res.status(200).json({proposal:p,log:await rpc("ai_log")})}
    const c=check(await loadRows(req.headers.host),limit);
    const out={rule:c.rule,limit,checks:c.checks,actions:ACTIONS,triggered:!!c.hit};
    if(!c.hit)return res.status(200).json(out);
    out.evidence=evidence(c.hit);
    if(body.save){const s=body.save;if(!ACTIONS[s.action])return res.status(400).json({error:"Unknown action."});
      out.proposal=await store(c,{action:s.action,title:s.title,draft:s.draft,model:s.model});return res.status(200).json(out)}
    const log=await rpc("ai_log");const mine=(log.proposals||[]).filter(p=>p.region===c.hit.region&&p.rule===c.rule);
    const open=mine.find(p=>p.status==="pending");
    if(open&&!body.fresh){out.proposal=open;return res.status(200).json(out)}
    if(mine.length&&!body.fresh){out.last=mine[0];return res.status(200).json(out)}
    if(body.prepare){out.messages=prompt(c);return res.status(200).json(out)}
    try{out.proposal=await store(c,await ai(prompt(c)))}catch(e){if(e.message!=="busy")throw e;out.busy=true;out.messages=prompt(c)}
    return res.status(200).json(out)}
  catch(e){return res.status(500).json({error:String(e.message||e)})}
};
