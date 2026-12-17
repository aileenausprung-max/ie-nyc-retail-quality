// Vercel serverless function: POST /api/explain  {a, b, ch, region}
// Calculates net revenue for the selected filters (and region) on the server and asks an AI model to explain it.
// Optional keys are read from environment variables (GROQ_API_KEY, GEMINI_API_KEY or OPENROUTER_API_KEY) and never sent to the browser;
// with no key set it uses a free public model via Pollinations (no account, no key).
const R={M:"Midwest",N:"Northeast",S:"South",W:"West"},C={O:"Online",P:"Partner",S:"Store"};
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],DIM=[31,28,31,30,31,30,31,31,30,31,30,31],LAST_M=9,LAST_D=27;
const QN={"1-3":"Q1","4-6":"Q2","7-9":"Q3","10-12":"Q4","1-9":"Jan–Sep"};
const INSTRUCTION="You explain dashboard figures to a business reader. Use only the figures provided and keep their units. In up to three sentences, describe what changed and suggest one possible reason, clearly labelled as a hypothesis. End with one thing the reader could check.";
const pname=(a,b)=>(QN[a+"-"+b]||(a===b?MONTHS[a-1]:MONTHS[a-1]+"–"+MONTHS[b-1]))+" 2026";
const days=(a,b)=>{let t=0,c=0;for(let m=a;m<=b;m++){t+=DIM[m-1];c+=m<LAST_M?DIM[m-1]:m===LAST_M?LAST_D:0}return{t,c}};
const usd=v=>(v<0?"-":"")+"$"+Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
function agg(rows){const t={o:0,can:0,fu:0,cap:0,ref:0,nr:0};rows.forEach(r=>{for(const k in t)t[k]+=r[k]});for(const k in t)t[k]=Math.round(t[k]*100)/100;return t}
async function loadRows(host){
  const res=await fetch(`https://${host}/data.js`);if(!res.ok)throw new Error("data "+res.status);
  const txt=await res.text(),m=txt.match(/RAW=`([\s\S]*?)`/);if(!m)throw new Error("data format");
  const rows=m[1].replace(/\s*\|\s*/g,"|").split("|").filter(s=>s.trim()).map(s=>{const[k,...n]=s.trim().split(" ");const v=n.map(Number);
    return{m:+k[0],r:R[k[1]],c:C[k[2]],o:v[0],can:v[1],fu:v[2],cap:v[3],ref:v[4],nr:v[5]}});
  if(rows.reduce((s,r)=>s+r.o,0)!==600)throw new Error("data check");
  return rows}
function figures(rows,a,b,ch,reg){
  const inCh=r=>ch==="All"||r.c===ch,inR=r=>!reg||r.r===reg,who=reg||"All regions",sg=v=>(v<0?"-":"+")+usd(Math.abs(v)),r2=v=>Math.round(v*100)/100;
  const pc=v=>v==null?"n/a":(v<0?"":"+")+v.toFixed(1)+"%",chs=ch==="All"?"all channels":ch+" channel";
  if(a>LAST_M)return{error:`There is no data for ${pname(a,b)} yet (the data ends on 27 Sep 2026).`};
  const note=()=>{if(b!==9)return[];let tt=0;for(let m=a;m<=b;m++)tt+=DIM[m-1];return[`Note: data ends 27 Sep 2026, so ${pname(a,b)} has ${tt-3} of ${tt} days of data.`]};
  let L=b-a+1,pa=a-L,pb=a-1,latest=false;
  if(pa<1&&reg){
    const cur=rows.filter(r=>r.m>=a&&r.m<=b&&inCh(r)),C=agg(cur.filter(r=>r.r===reg)),O=agg(cur.filter(r=>r.r!==reg)),n=3;
    if(!C.o)return{error:`${who} has no orders in ${pname(a,b)}.`};
    const avg=r2(O.nr/n),d=r2(C.nr-avg);
    const t=[`Metric: net revenue (captured payments minus refunds, USD), ${chs}, ${pname(a,b)}.`,
      `This value (${who}): ${usd(C.nr)} from ${C.fu} completed orders (${C.can} cancelled).`,
      `Comparison value (average of the other ${n} regions, same period): ${usd(avg)} from ${r2(O.fu/n)} completed orders on average (${r2(O.can/n)} cancelled).`,
      `Difference: ${sg(d)} (${pc(avg?d/avg*100:null)}).`,...note()];
    return{figures:t.join("\n"),who,period:pname(a,b),prevPeriod:"other regions",cur:C.nr,change:d}}
  if(pa<1){a=7;b=9;L=3;pa=4;pb=6;latest=true}
  const C=agg(rows.filter(r=>r.m>=a&&r.m<=b&&inCh(r)&&inR(r))),P=agg(rows.filter(r=>r.m>=pa&&r.m<=pb&&inCh(r)&&inR(r)));
  if(!C.o||!P.o)return{error:`${who} has no orders in one of the two periods, so there is nothing to compare.`};
  const d=r2(C.nr-P.nr);
  const t=[`Metric: net revenue (captured payments minus refunds, USD), ${who}, ${chs}.`+(latest?" Jan–Sep has no earlier period, so this compares the latest quarter with the one before.":""),
    `This value (${pname(a,b)}): ${usd(C.nr)} from ${C.fu} completed orders (${C.can} cancelled).`,
    `Previous value (${pname(pa,pb)}): ${usd(P.nr)} from ${P.fu} completed orders (${P.can} cancelled).`,
    `Change: ${sg(d)} (${pc(P.nr?d/P.nr*100:null)}).`,...note()];
  return{figures:t.join("\n"),who,period:pname(a,b),prevPeriod:pname(pa,pb),cur:C.nr,change:d}}
async function callAI(fig){
  const user=`Figures:\n${fig}\n\nAnswer in plain text, no headings, no bullet points, no markdown.`;
  const oa=async(url,key,model,extra)=>{const r=await fetch(url,{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},
      body:JSON.stringify({model,temperature:0.2,max_completion_tokens:700,...extra,messages:[{role:"system",content:INSTRUCTION},{role:"user",content:user}]})});
    const j=await r.json().catch(()=>({}));const t=j&&j.choices&&j.choices[0]&&j.choices[0].message&&(j.choices[0].message.content||"").trim();
    if(!r.ok||!t)throw new Error(`status ${r.status} ${String(j&&j.error&&(j.error.message||j.error.type||j.error)||"").slice(0,160)}`);return{text:t,model:j.model||model}};
  if(process.env.GROQ_API_KEY)return oa("https://api.groq.com/openai/v1/chat/completions",process.env.GROQ_API_KEY,"openai/gpt-oss-20b",{reasoning_effort:"low"});
  if(process.env.GEMINI_API_KEY){const model="gemini-2.5-flash";
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:"POST",headers:{"x-goog-api-key":process.env.GEMINI_API_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({systemInstruction:{parts:[{text:INSTRUCTION}]},contents:[{role:"user",parts:[{text:user}]}],generationConfig:{temperature:0.2,maxOutputTokens:600,thinkingConfig:{thinkingBudget:0}}})});
    const j=await r.json().catch(()=>({}));const t=j&&j.candidates&&j.candidates[0]&&j.candidates[0].content&&(j.candidates[0].content.parts||[]).map(p=>p.text||"").join("").trim();
    if(!r.ok||!t)throw new Error(`status ${r.status}`);return{text:t,model}}
  if(process.env.OPENROUTER_API_KEY)return oa("https://openrouter.ai/api/v1/chat/completions",process.env.OPENROUTER_API_KEY,"openai/gpt-oss-20b:free",{});
  const errs=[];
  // Free public model via Pollinations (no account, no key). It is sometimes busy, so retry a few times.
  for(let i=0;i<4;i++){
    if(i)await new Promise(r=>setTimeout(r,1500*i));
    try{const r=await fetch("https://text.pollinations.ai/openai",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"openai",temperature:0.2,messages:[{role:"system",content:INSTRUCTION},{role:"user",content:user}]})});
      const j=await r.json().catch(()=>({}));const t=j&&j.choices&&j.choices[0]&&j.choices[0].message&&(j.choices[0].message.content||"").trim();
      if(r.ok&&t)return{text:t,model:(j.model||"openai")+" via Pollinations (free, no key)"};errs.push("free model "+r.status)}catch(e){errs.push("free model "+e.message)}}
  throw new Error("the free AI model is busy right now")}
module.exports=async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  let body=req.method==="GET"?(req.query||{}):(req.body||{});if(typeof body==="string"){try{body=JSON.parse(body)}catch(e){body={}}}
  if(req.method!=="POST"&&req.method!=="GET")return res.status(405).json({error:"Use POST."});
  const a=+body.a,b=+body.b,ch=String(body.ch||"All"),reg=body.region?String(body.region):null;
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b>12||a>b||!["All","Online","Partner","Store"].includes(ch)||(reg&&!Object.values(R).includes(reg)))return res.status(400).json({error:"Invalid filters."});
  let fig;
  try{fig=figures(await loadRows(req.headers.host),a,b,ch,reg)}catch(e){return res.status(500).json({error:"The dashboard data could not be loaded on the server."})}
  if(fig.error)return res.status(200).json({note:fig.error});
  try{const out=await callAI(fig.figures);
    return res.status(200).json({text:out.text.replace(/\*\*/g,""),model:out.model,figures:fig.figures,who:fig.who,period:fig.period,prevPeriod:fig.prevPeriod,cur:fig.cur,change:fig.change})}
  catch(e){return res.status(502).json({error:`The AI service did not answer (${e.message}). Please try again.`,figures:fig.figures})}
};
