import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import {
  mergeContactRepliesFromSupabase,
  deleteContactReplyFromSupabase,
} from '../lib/contactReplyStore.js';
import {
  ADMIN_SESSION_TTL_MS,
  revokeAdminJti,
  isAdminJtiRevoked,
} from '../lib/adminSessionStore.js';
import {
  createCaptchaChallenge,
  verifyCaptchaChallenge,
} from '../lib/adminCaptcha.js';

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const isUrlValid = url.length > 0 && !url.includes('placeholder.supabase.co');
  return {
    url: isUrlValid ? url : '',
    serviceKey,
    hasServiceRole: isUrlValid && serviceKey.length > 0 && serviceKey !== 'placeholder',
  };
}

function getSessionSecret(): string | null {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit.length >= 16) return explicit;

  const seed = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.ADMIN_PASSCODE || '').trim();
  if (!seed || seed === 'placeholder') return null;

  return crypto
    .createHmac('sha256', seed)
    .update('portfolio-admin-session-v1')
    .digest('hex');
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, stored: string): boolean {
  if (!stored || !stored.startsWith('scrypt:')) return false;
  const parts = stored.split(':');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(passcode, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function timingSafeComparePlain(submitted: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(submitted, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function issueAdminSession(): { token: string; expiresAt: number } | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const now = Date.now();
  const expiresAt = now + ADMIN_SESSION_TTL_MS;
  const payload = {
    role: 'admin',
    iat: now,
    exp: expiresAt,
    jti: crypto.randomUUID(),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
  return { token: `${payloadB64}.${sigB64}`, expiresAt };
}

async function verifyAdminToken(
  authHeader?: string
): Promise<{ valid: boolean; jti?: string; exp?: number }> {
  if (!authHeader || typeof authHeader !== 'string') return { valid: false };
  const secret = getSessionSecret();
  if (!secret) return { valid: false };

  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/);
  if (!match) return { valid: false };
  const token = match[1];
  const [payloadB64, sigB64] = token.split('.');
  if (!payloadB64 || !sigB64) return { valid: false };

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (
      parsed?.role !== 'admin' ||
      typeof parsed?.exp !== 'number' ||
      parsed.exp <= Date.now() ||
      typeof parsed?.jti !== 'string'
    ) {
      return { valid: false };
    }
    const revoked = await isAdminJtiRevoked(parsed.jti, getSupabaseConfig());
    if (revoked) {
      return { valid: false };
    }
    return { valid: true, jti: parsed.jti, exp: parsed.exp };
  } catch {
    return { valid: false };
  }
}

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

async function getStoredAdminHash(): Promise<string | null> {
  const cfg = getSupabaseConfig();
  if (!cfg.hasServiceRole) return null;
  try {
    const response = await fetch(`${cfg.url}/rest/v1/admin_auth?id=eq.admin&select=password`, {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
    });
    if (response.ok) {
      const rows = await response.json();
      const stored = rows?.[0]?.password;
      if (typeof stored === 'string' && stored.startsWith('scrypt:')) {
        return stored;
      }
    }
  } catch (err) {
    console.error('Failed reading admin_auth from Supabase:', err);
  }
  return null;
}

async function saveClaimedAdminHash(hash: string): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg.hasServiceRole) {
    throw new Error('Server is missing SUPABASE_SERVICE_ROLE_KEY in environment secrets.');
  }
  const response = await fetch(`${cfg.url}/rest/v1/admin_auth`, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      id: 'admin',
      password: hash,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    console.error(`Failed saving admin credentials (${response.status}):`, errText);
    throw new Error('Failed saving admin credentials.');
  }
}

function parseAdminRoute(req: VercelRequest): string {
  const rawRoute = req.query?.route;
  if (typeof rawRoute === 'string' && rawRoute.trim().length > 0) {
    return rawRoute.replace(/^\/+|\/+$/g, '');
  }
  if (Array.isArray(rawRoute) && rawRoute.length > 0) {
    return rawRoute.join('/').replace(/^\/+|\/+$/g, '');
  }
  try {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    return pathname.replace(/^\/api\/admin\/?/, '').replace(/^\/+|\/+$/g, '');
  } catch {
    return '';
  }
}

function parseJsonBody(req: VercelRequest): any {
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body && typeof req.body === 'object' ? req.body : {};
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const allowedOrigin = (process.env.APP_URL || '').trim();
  if (allowedOrigin && req.headers.origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const route = parseAdminRoute(req);
  const method = (req.method || 'GET').toUpperCase();

  // GET /api/admin/status
  if (method === 'GET' && route === 'status') {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      return res.status(200).json({ configured: true, mode: 'env' });
    }
    const storedHash = await getStoredAdminHash();
    if (storedHash) {
      return res.status(200).json({ configured: true, mode: 'claimed' });
    }
    return res.status(200).json({ configured: false, mode: 'unclaimed' });
  }

  // GET /api/admin/captcha
  if (method === 'GET' && route === 'captcha') {
    const secret = getSessionSecret();
    if (!secret) {
      return res.status(500).json({ error: 'Server session secret is not configured.' });
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(createCaptchaChallenge(secret));
  }

  // POST /api/admin/claim
  if (method === 'POST' && route === 'claim') {
    try {
      const secret = getSessionSecret();
      if (!secret) {
        return res.status(500).json({ error: 'Server session secret is not configured.' });
      }
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      if (envPasscode.length > 0) {
        return res.status(403).json({ error: 'Admin passphrase is already configured via server secrets.' });
      }
      const cfg = getSupabaseConfig();
      if (!cfg.hasServiceRole) {
        return res.status(500).json({
          error: 'Server is missing SUPABASE_SERVICE_ROLE_KEY (or ADMIN_PASSCODE) in environment variables.',
        });
      }
      const existingHash = await getStoredAdminHash();
      if (existingHash) {
        return res.status(403).json({ error: 'Admin passphrase has already been claimed.' });
      }
      const body = parseJsonBody(req);
      const captchaCheck = verifyCaptchaChallenge({
        secret,
        challengeToken: body?.captchaToken,
        answer: body?.captchaAnswer,
      });
      if (!captchaCheck.ok) {
        return res.status(400).json({ error: captchaCheck.error, captchaError: true });
      }
      const passcode = typeof body?.passcode === 'string' ? body.passcode : '';
      if (passcode.trim().length < 8 || passcode.length > 128) {
        return res.status(400).json({ error: 'Passphrase must be between 8 and 128 characters.' });
      }
      const hash = hashPasscode(passcode);
      await saveClaimedAdminHash(hash);
      const session = issueAdminSession();
      if (!session) {
        return res.status(500).json({ error: 'Server session secret is not configured.' });
      }
      return res.status(200).json({ token: session.token, expiresAt: session.expiresAt, mode: 'claimed' });
    } catch (err: any) {
      console.error('Admin claim error:', err);
      return res.status(500).json({ error: 'Failed to initialize admin passphrase.' });
    }
  }

  // POST /api/admin/login
  if (method === 'POST' && route === 'login') {
    const secret = getSessionSecret();
    if (!secret) {
      return res.status(500).json({ error: 'Server session secret is not configured.' });
    }
    const body = parseJsonBody(req);
    const captchaCheck = verifyCaptchaChallenge({
      secret,
      challengeToken: body?.captchaToken,
      answer: body?.captchaAnswer,
    });
    if (!captchaCheck.ok) {
      return res.status(400).json({ error: captchaCheck.error, captchaError: true });
    }

    const passcode = typeof body?.passcode === 'string' ? body.passcode : '';
    if (!passcode || passcode.length > 128) {
      return res.status(400).json({ error: 'Please enter a valid passphrase.' });
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      if (!timingSafeComparePlain(passcode, envPasscode)) {
        return res.status(401).json({ error: 'Invalid passphrase.' });
      }
      const session = issueAdminSession();
      if (!session) {
        return res.status(500).json({ error: 'Server session secret is not configured.' });
      }
      return res.status(200).json({ token: session.token, expiresAt: session.expiresAt, mode: 'env' });
    }

    const storedHash = await getStoredAdminHash();
    if (!storedHash) {
      return res.status(403).json({
        error: 'Admin passphrase not initialized yet.',
        unclaimed: true,
      });
    }
    if (!verifyPasscodeHash(passcode, storedHash)) {
      return res.status(401).json({ error: 'Invalid passphrase.' });
    }
    const session = issueAdminSession();
    if (!session) {
      return res.status(500).json({ error: 'Server session secret is not configured.' });
    }
    return res.status(200).json({ token: session.token, expiresAt: session.expiresAt, mode: 'claimed' });
  }

  // Protected admin routes below require valid Bearer token
  const authCheck = await verifyAdminToken(req.headers.authorization);
  if (!authCheck.valid) {
    return res.status(401).json({ error: 'Unauthorized: valid admin session required.' });
  }

  if (method === 'POST' && route === 'logout') {
    await revokeAdminJti(authCheck.jti, authCheck.exp, getSupabaseConfig());
    return res.status(200).json({ ok: true });
  }

  if (method === 'GET' && route === 'verify') {
    return res.status(200).json({ authenticated: true, expiresAt: authCheck.exp });
  }

  if ((method === 'PUT' && route === 'portfolio') || (method === 'POST' && route === 'portfolio/reset')) {
    try {
      const body = parseJsonBody(req);
      const sanitized = sanitizePortfolioContent(body?.content);
      if (!sanitized) {
        return res.status(400).json({ error: 'Invalid portfolio payload.' });
      }
      const cfg = getSupabaseConfig();
      if (!cfg.hasServiceRole) {
        return res.status(500).json({
          error: 'Server is missing SUPABASE_SERVICE_ROLE_KEY in environment variables.',
        });
      }
      const response = await fetch(`${cfg.url}/rest/v1/portfolio`, {
        method: 'POST',
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          id: 1,
          content: sanitized,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        console.error(`Supabase portfolio write failed (${response.status}):`, errText);
        throw new Error('Failed to save portfolio.');
      }
      return res.status(200).json({ ok: true, persistedTo: 'supabase' });
    } catch (error: any) {
      console.error('Admin Portfolio Write Error:', error);
      return res.status(500).json({ error: 'Failed to save portfolio.' });
    }
  }

  if (method === 'GET' && route === 'contacts') {
    try {
      const cfg = getSupabaseConfig();
      if (!cfg.hasServiceRole) {
        return res.status(500).json({
          error: 'Server is missing SUPABASE_SERVICE_ROLE_KEY in environment variables.',
        });
      }
      const response = await fetch(`${cfg.url}/rest/v1/contacts?select=*&order=created_at.desc`, {
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
        },
      });
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        console.error(`Failed loading contacts (${response.status}):`, errText);
        throw new Error('Failed to load contacts.');
      }
      const records = await response.json();
      const merged = await mergeContactRepliesFromSupabase(
        cfg,
        Array.isArray(records) ? records : []
      );
      return res.status(200).json({ contacts: merged });
    } catch (error: any) {
      console.error('Admin Contacts Fetch Error:', error);
      return res.status(500).json({ error: 'Failed to load contacts.' });
    }
  }

  if (method === 'DELETE' && route.startsWith('contacts/')) {
    const id = decodeURIComponent(route.slice('contacts/'.length));
    if (!id || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
      return res.status(400).json({ error: 'Invalid contact ID.' });
    }
    try {
      const cfg = getSupabaseConfig();
      if (!cfg.hasServiceRole) {
        return res.status(500).json({
          error: 'Server is missing SUPABASE_SERVICE_ROLE_KEY in environment variables.',
        });
      }
      const response = await fetch(`${cfg.url}/rest/v1/contacts?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
          Prefer: 'return=minimal',
        },
      });
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        console.error(`Failed deleting contact (${response.status}):`, errText);
        throw new Error('Failed to delete contact.');
      }
      await deleteContactReplyFromSupabase(cfg, id).catch(() => {});
      return res.status(200).json({ ok: true });
    } catch (error: any) {
      console.error('Admin Contact Delete Error:', error);
      return res.status(500).json({ error: 'Failed to delete contact.' });
    }
  }

  return res.status(404).json({ error: 'Admin endpoint not found.' });
}
