import type { VercelRequest, VercelResponse } from '@vercel/node';

function sanitizePortfolioContent(raw: unknown): Record<string, any> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const copy: Record<string, any> = {};
  for (const [k, v] of Object.entries(raw as Record<string, any>)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype' || k === '_adminPassword') {
      continue;
    }
    copy[k] = v;
  }
  return copy;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const readKey = serviceKey || anonKey;

  if (!supabaseUrl || !readKey || supabaseUrl.includes('placeholder.supabase.co')) {
    return res.status(404).json({ error: 'No portfolio content stored yet.' });
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/portfolio?id=eq.1&select=content`, {
      headers: {
        apikey: readKey,
        Authorization: `Bearer ${readKey}`,
      },
    });

    if (response.ok) {
      const rows = await response.json();
      const sanitized = sanitizePortfolioContent(rows?.[0]?.content);
      if (sanitized) {
        return res.status(200).json({ content: sanitized });
      }
    }

    return res.status(404).json({ error: 'No portfolio content stored yet.' });
  } catch (err) {
    console.error('Portfolio Read Error:', err);
    return res.status(500).json({ error: 'Failed to read portfolio content.' });
  }
}
