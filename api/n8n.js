// Vercel serverless function: POST /api/n8n
//   {project}                 -> n8n "Hello World" webhook, returns {message}
//   {mode:"check", record:{}} -> n8n "Order record check" agent: reads /guide.md with its tool, routes ready / needs_info,
//                                saves the outcome in Supabase (agent_results) and returns the saved row ID. The app then reads
//                                that row separately through /api/results?id=...
// URLs and the header secret come only from server-side environment variables:
//   N8N_WEBHOOK_URL, N8N_CHECK_URL, N8N_WEBHOOK_SECRET, optional N8N_HEADER_NAME (default "X-Webhook-Secret")
const FIELDS=["order_id","payment_date","region","channel","customer_id","order_status","net_revenue","data_quality_flag"];
async function callN8n(url,payload){
  const secret=process.env.N8N_WEBHOOK_SECRET,header=process.env.N8N_HEADER_NAME||"X-Webhook-Secret";
  const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json",[header]:secret},body:JSON.stringify(payload),signal:AbortSignal.timeout(45000)});
  const txt=await r.text();let j=null;try{j=JSON.parse(txt)}catch(e){}
  if(r.status===401||r.status===403)throw new Error(`n8n refused the request (${r.status}): the header secret does not match the workflow's Header Auth credential.`);
  if(r.status===404)throw new Error("n8n returned 404: the workflow is not published, or the URL is the test URL instead of the production URL.");
  if(r.status===422&&j&&j.error)throw new Error("Not saved: "+j.error);
  if(!r.ok)throw new Error(`n8n returned ${r.status}.`);
  return Array.isArray(j)?j[0]:j}
module.exports=async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST")return res.status(405).json({error:"Use POST."});
  let body=req.body||{};if(typeof body==="string"){try{body=JSON.parse(body)}catch(e){body={}}}
  if(!process.env.N8N_WEBHOOK_SECRET)return res.status(500).json({error:"n8n is not connected yet: N8N_WEBHOOK_SECRET is missing on the server."});
  const sentAt=new Date().toISOString(),t0=Date.now();
  try{
    if(body.mode==="check"){
      const url=process.env.N8N_CHECK_URL;if(!url)return res.status(500).json({error:"N8N_CHECK_URL is missing on the server."});
      const src=body.record||{},record={};FIELDS.forEach(k=>{record[k]=src[k]==null?"":String(src[k]).slice(0,60)});
      if(!/^O\d{5}$/.test(record.order_id))return res.status(400).json({error:"Select an order first."});
      const j=await callN8n(url,{record,sentAt});
      if(!j||!/^[0-9a-f-]{36}$/.test(String(j.id||"")))return res.status(502).json({error:"n8n answered, but without a saved row ID."});
      return res.status(200).json({id:j.id,status:j.status,kind:j.kind,order_id:record.order_id,sentAt,ms:Date.now()-t0});
    }
    const project=String(body.project||"").trim().slice(0,80);
    if(!project)return res.status(400).json({error:"Type a project name first."});
    const url=process.env.N8N_WEBHOOK_URL;if(!url)return res.status(500).json({error:"N8N_WEBHOOK_URL is missing on the server."});
    const j=await callN8n(url,{project,sentAt});
    const message=j&&j.message;if(!message)return res.status(502).json({error:"n8n answered, but without a field named message."});
    return res.status(200).json({message:String(message).trim(),project,sentAt,ms:Date.now()-t0});
  }catch(e){
    return res.status(e&&e.name==="TimeoutError"?504:502).json({error:e&&e.name==="TimeoutError"?"n8n did not answer in time.":(e&&e.message)||"Could not reach n8n."});
  }
};
