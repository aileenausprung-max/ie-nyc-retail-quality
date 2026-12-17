// Vercel serverless function: POST /api/ask  {question, history:[{role,content}...]}
// Builds a small KPI table from the dashboard data on the server and sends it, with the context, the instructions
// and the last three messages, to an AI model. Optional keys (GROQ_API_KEY, GEMINI_API_KEY) stay on the server;
// with no key set it uses a free public model via Pollinations (no account, no key).
const R={M:"Midwest",N:"Northeast",S:"South",W:"West"},C={O:"Online",P:"Partner",S:"Store"};
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep"],REG=["Midwest","Northeast","South","West"];
const CONTEXT=`You are the "Ask your data" assistant of the Regional Revenue Overview, a dashboard for the Head of Sales Operations of a retailer who must decide which ONE region (Midwest, Northeast, South or West) gets the Q4 operations review first. The data are 600 synthetic orders from 1 Jan to 27 Sep 2026 (September has only 27 of 30 days of data), sold through three channels (Online, Partner, Store).
KPIs you can answer about:
1. Net revenue (USD): captured payments minus refunds, dated by payment date.
2. Orders: all orders placed, including cancelled ones.
3. Completed orders: orders that were not cancelled.
4. Cancellation rate (%): cancelled orders ÷ orders.
5. Refund rate (%): refunds ÷ captured payments.
6. Average order value (USD): net revenue ÷ completed orders.
7. Data-quality exposure (%): share of orders with a data-quality flag (unknown customer or unreadable order date).`;
const INSTRUCTIONS=`Answer only questions about these KPIs, using only the numbers in the tables you are given. Never invent, estimate or forecast numbers, and never do your own arithmetic when the table already has the value. Rates and averages are never added up across months or regions; use the period rows. If a question is about anything else (for example the weather, future sales, other companies or general knowledge), or asks for a forecast, reply exactly: "I can only answer questions about net revenue, orders, cancellation rate, refund rate, average order value and data-quality exposure for Jan–Sep 2026." Use the previous messages to understand follow-ups such as "and in Q2?". Answer in at most two sentences, keep the units (USD, %, orders) and name the period and region you used.`;
async function loadRows(host){
  const res=await fetch(`https://${host}/data.js`);if(!res.ok)throw new Error("data "+res.status);
  const txt=await res.text(),m=txt.match(/RAW=`([\s\S]*?)`/);if(!m)throw new Error("data format");
  const rows=m[1].replace(/\s*\|\s*/g,"|").split("|").filter(s=>s.trim()).map(s=>{const[k,...n]=s.trim().split(" ");const v=n.map(Number);
    return{m:+k[0],r:R[k[1]],c:C[k[2]],o:v[0],can:v[1],fu:v[2],cap:v[3],ref:v[4],nr:v[5],fl:v[6]}});
  if(rows.reduce((s,r)=>s+r.o,0)!==600)throw new Error("data check");
  return rows}
const f2=v=>(Math.round(v*100)/100).toFixed(2),p1=v=>v==null?"n/a":(v*100).toFixed(1),p2=v=>v==null?"n/a":(v*100).toFixed(2);
function kpi(rs){const t={o:0,can:0,fu:0,cap:0,ref:0,nr:0,fl:0};rs.forEach(r=>{for(const k in t)t[k]+=r[k]});
  return[f2(t.nr),t.o,t.fu,t.can,p1(t.o?t.can/t.o:null),p2(t.cap?t.ref/t.cap:null),t.fu?f2(t.nr/t.fu):"n/a",p1(t.o?t.fl/t.o:null)].join(" | ")}
function tables(rows){
  const H="net_revenue_usd | orders | completed | cancelled | cancellation_rate_% | refund_rate_% | avg_order_value_usd | dq_exposure_%";
  const P=[["Q1 2026 (Jan–Mar)",1,3],["Q2 2026 (Apr–Jun)",4,6],["Q3 2026 (Jul–Sep, 89 of 92 days)",7,9],["Jan–Sep 2026",1,9]];
  const nr=rs=>rs.reduce((a,r)=>a+r.nr,0);
  const rank=[`TABLE 0 – regions ranked by net revenue, LOWEST FIRST (use this table for "lowest/highest region" questions)`];
  P.forEach(([n,a,b])=>rank.push(`${n}: `+REG.map(g=>[g,nr(rows.filter(r=>r.m>=a&&r.m<=b&&r.r===g))]).sort((x,y)=>x[1]-y[1]).map(([g,v],i)=>`${i+1}. ${g} $${f2(v)}`).join(", ")));
  MONTHS.forEach((mn,i)=>rank.push(`${mn} 2026: `+REG.map(g=>[g,nr(rows.filter(r=>r.m===i+1&&r.r===g))]).sort((x,y)=>x[1]-y[1]).map(([g,v],k)=>`${k+1}. ${g} $${f2(v)}`).join(", ")));
  const out=[rank.join("\n"),`\nTABLE 1 – by month, all regions and channels\nmonth | ${H}`];
  MONTHS.forEach((mn,i)=>out.push(`${mn} 2026${i===8?" (27 of 30 days)":""} | ${kpi(rows.filter(r=>r.m===i+1))}`));
  out.push(`\nTABLE 2 – by period and region (all channels)\nperiod | region | ${H}`);
  P.forEach(([n,a,b])=>{out.push(`${n} | All regions | ${kpi(rows.filter(r=>r.m>=a&&r.m<=b))}`);REG.forEach(g=>out.push(`${n} | ${g} | ${kpi(rows.filter(r=>r.m>=a&&r.m<=b&&r.r===g))}`))});
  out.push(`\nTABLE 3 – by month and region (all channels)\nmonth | region | ${H}`);
  MONTHS.forEach((mn,i)=>REG.forEach(g=>out.push(`${mn} 2026 | ${g} | ${kpi(rows.filter(r=>r.m===i+1&&r.r===g))}`)));
  out.push(`\nTABLE 4 – by period and channel (all regions)\nperiod | channel | ${H}`);
  P.forEach(([n,a,b])=>["Online","Partner","Store"].forEach(c=>out.push(`${n} | ${c} | ${kpi(rows.filter(r=>r.m>=a&&r.m<=b&&r.c===c))}`)));
  return out.join("\n")}
async function callAI(messages){
  const oa=async(url,key,model,extra)=>{const r=await fetch(url,{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},
      body:JSON.stringify({model,temperature:0.1,max_completion_tokens:700,...extra,messages})});
    const j=await r.json().catch(()=>({}));const t=j&&j.choices&&j.choices[0]&&j.choices[0].message&&(j.choices[0].message.content||"").trim();
    if(!r.ok||!t)throw new Error(`status ${r.status}`);return{text:t,model:j.model||model}};
  if(process.env.GROQ_API_KEY)return oa("https://api.groq.com/openai/v1/chat/completions",process.env.GROQ_API_KEY,"openai/gpt-oss-20b",{reasoning_effort:"low"});
  if(process.env.GEMINI_API_KEY)return oa("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",process.env.GEMINI_API_KEY,"gemini-2.5-flash",{reasoning_effort:"none"});
  const end=Date.now()+40000;
  for(let i=0;i<4&&Date.now()<end;i++){
    if(i)await new Promise(r=>setTimeout(r,1500*i));
    try{const r=await fetch("https://text.pollinations.ai/openai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"openai",temperature:0.1,messages}),signal:AbortSignal.timeout(Math.max(3000,Math.min(18000,end-Date.now())))});
      const j=await r.json().catch(()=>({}));const t=j&&j.choices&&j.choices[0]&&j.choices[0].message&&(j.choices[0].message.content||"").trim();
      if(r.ok&&t)return{text:t,model:(j.model||"openai")+" via Pollinations (free, no key)"}}catch(e){}}
  throw new Error("the free AI model is busy right now")}
module.exports=async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST"&&req.method!=="GET")return res.status(405).json({error:"Use POST."});
  let body=req.method==="GET"?(req.query||{}):(req.body||{});if(typeof body==="string"){try{body=JSON.parse(body)}catch(e){body={}}}
  const q=String(body.question||body.q||"").trim().slice(0,500);
  let hist=body.history;if(typeof hist==="string"){try{hist=JSON.parse(hist)}catch(e){hist=[]}}
  hist=(Array.isArray(hist)?hist:[]).filter(m=>m&&(m.role==="user"||m.role==="assistant")&&typeof m.content==="string").slice(-3).map(m=>({role:m.role,content:m.content.slice(0,800)}));
  if(!q)return res.status(400).json({error:"Please type a question."});
  let tbl;try{tbl=tables(await loadRows(req.headers.host))}catch(e){return res.status(500).json({error:"The dashboard data could not be loaded on the server."})}
  const messages=[{role:"system",content:`${CONTEXT}\n\nINSTRUCTIONS:\n${INSTRUCTIONS}\n\nDATA (the only numbers you may use):\n${tbl}`},...hist,{role:"user",content:q}];
  if(body.prepare)return res.status(200).json({messages});  // browser fallback: same context, instructions, table and last three messages
  try{const out=await callAI(messages);return res.status(200).json({answer:out.text.replace(/\*\*/g,""),model:out.model,sent_history:hist.length})}
  catch(e){return res.status(502).json({error:`The AI service did not answer (${e.message}). Please try again.`})}
};
