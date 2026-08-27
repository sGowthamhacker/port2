export default async function handler(req, res) {
  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return res.status(500).json({ status: "skipped", message: "Supabase credentials not found." });
    }

    const response = await fetch(`${supabaseUrl}/rest/v1/portfolio?select=id&limit=1`, {
      headers: {
        "apikey": supabaseKey,
        "Authorization": `Bearer ${supabaseKey}`
      }
    });

    if (!response.ok) {
      throw new Error(`Supabase responded with status ${response.status}`);
    }

    res.status(200).json({ status: "success", message: "Supabase database pinged successfully." });
  } catch (error: any) {
    console.error("Database Ping Error:", error);
    res.status(500).json({ status: "error", message: error?.message || String(error) });
  }
}
