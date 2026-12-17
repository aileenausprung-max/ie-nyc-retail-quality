// Vercel serverless function: GET /api/dq?region=<Midwest|Northeast|South|West>
// Returns the data-quality summary from Supabase (function public.dq_dashboard, which reads the GOLD/SILVER views).
// The Supabase key stays on the server (environment variable SUPABASE_KEY); the browser never sees it.
const SB_URL = process.env.SUPABASE_URL || "https://ltciaytxijmqiexooawc.supabase.co";
const SB_KEY = process.env.SUPABASE_KEY;
const REGIONS = ["Midwest", "Northeast", "South", "West"];

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!SB_KEY) return res.status(500).json({ error: "SUPABASE_KEY is not set on the server." });
  const region = String((req.query && req.query.region) || "");
  if (region && !REGIONS.includes(region)) return res.status(400).json({ error: "Unknown region." });
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/dq_dashboard`, {
      method: "POST",
      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_region: region || null })
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.message) || "database " + r.status);
    return res.status(200).json(j);
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
};
