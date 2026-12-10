import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const allowedOrigin = (process.env.APP_URL || '').trim();
  if (allowedOrigin && req.headers.origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const readKey = serviceKey || anonKey;

  if (!supabaseUrl || !readKey || supabaseUrl.includes('placeholder.supabase.co')) {
    return res.status(200).json({ visits: 1000, persisted: false });
  }

  try {
    const readRes = await fetch(`${supabaseUrl}/rest/v1/portfolio?id=eq.999&select=content`, {
      headers: {
        apikey: readKey,
        Authorization: `Bearer ${readKey}`,
      },
    });

    let currentVisits = 1000;
    if (readRes.ok) {
      const rows = await readRes.json();
      if (Array.isArray(rows) && rows.length > 0 && typeof rows[0]?.content?.visits === 'number') {
        currentVisits = rows[0].content.visits;
      }
    }

    if (req.method === 'GET') {
      return res.status(200).json({ visits: currentVisits });
    }

    const nextVisits = currentVisits + 1;
    let persisted = false;

    if (serviceKey && serviceKey !== 'placeholder') {
      const writeRes = await fetch(`${supabaseUrl}/rest/v1/portfolio`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          id: 999,
          content: { visits: nextVisits },
          updated_at: new Date().toISOString(),
        }),
      });
      persisted = writeRes.ok;
    }

    return res.status(200).json({
      visits: persisted ? nextVisits : currentVisits,
      persisted,
    });
  } catch (err) {
    console.error('Visit API error:', err);
    return res.status(200).json({ visits: 1000, persisted: false });
  }
}
