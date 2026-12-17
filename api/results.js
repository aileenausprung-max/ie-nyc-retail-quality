// Vercel serverless function: GET /api/results?id=<uuid>  -> one saved agent result from Supabase
//                             GET /api/results            -> the most recent saved results
// Reads through the database functions get_agent_result / list_agent_results (the table itself is closed to the browser key).
const SB_URL=process.env.SUPABASE_URL||"https://ltciaytxijmqiexooawc.supabase.co",SB_KEY=process.env.SUPABASE_KEY;
async function rpc(fn,args){const r=await fetch(`${SB_URL}/rest/v1/rpc/${fn}`,{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},body:JSON.stringify(args)});
  const j=await r.json().catch(()=>null);if(!r.ok)throw new Error((j&&j.message)||("database "+r.status));return j}
module.exports=async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  if(!SB_KEY)return res.status(500).json({error:"SUPABASE_KEY is not set on the server."});
  try{
    const id=String((req.query&&req.query.id)||"");
    if(id){if(!/^[0-9a-f-]{36}$/i.test(id))return res.status(400).json({error:"That is not a valid result ID."});
      const row=await rpc("get_agent_result",{p_id:id});if(!row||!row.id)return res.status(404).json({error:"No saved result with this ID."});
      return res.status(200).json({result:row})}
    const rows=await rpc("list_agent_results",{p_limit:8});return res.status(200).json({results:rows||[]})}
  catch(e){return res.status(500).json({error:String(e.message||e)})}
};
