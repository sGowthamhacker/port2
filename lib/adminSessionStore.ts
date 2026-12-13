export const ADMIN_SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000;

export interface SessionSupabaseConfig {
  url: string;
  serviceKey: string;
  hasServiceRole: boolean;
}

interface RevokedJtiEntry {
  jti: string;
  exp: number;
}

const PRIVATE_REVOKED_SESSIONS_ROW_ID = 997;
const MAX_REVOKED_JTIS = 250;
const memoryRevokedJtis = new Set<string>();

function sanitizeRevokedEntries(raw: unknown, now = Date.now()): RevokedJtiEntry[] {
  if (!Array.isArray(raw)) return [];
  const deduped = new Map<string, RevokedJtiEntry>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const jti = typeof (item as any).jti === 'string' ? (item as any).jti.trim() : '';
    const exp = typeof (item as any).exp === 'number' ? (item as any).exp : 0;
    if (!jti || exp <= now) continue;
    deduped.set(jti, { jti, exp });
  }
  return Array.from(deduped.values()).slice(-MAX_REVOKED_JTIS);
}

async function readRevokedEntriesFromSupabase(
  cfg: SessionSupabaseConfig
): Promise<RevokedJtiEntry[] | null> {
  if (!cfg.hasServiceRole || !cfg.url || !cfg.serviceKey) return null;
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/portfolio?id=eq.${PRIVATE_REVOKED_SESSIONS_ROW_ID}&select=content`,
      {
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json().catch(() => null);
    const content = rows?.[0]?.content;
    if (content && typeof content === 'object') {
      return sanitizeRevokedEntries(content.revokedJtis);
    }
    return [];
  } catch {
    return null;
  }
}

export async function revokeAdminJti(
  jti: string | undefined,
  exp: number | undefined,
  cfg: SessionSupabaseConfig
): Promise<void> {
  if (!jti || typeof jti !== 'string') return;
  memoryRevokedJtis.add(jti);

  if (!cfg.hasServiceRole || !cfg.url || !cfg.serviceKey) return;

  try {
    const existing = (await readRevokedEntriesFromSupabase(cfg)) || [];
    const safeExp =
      typeof exp === 'number' && Number.isFinite(exp)
        ? exp
        : Date.now() + ADMIN_SESSION_TTL_MS;
    const updated = sanitizeRevokedEntries([...existing, { jti, exp: safeExp }]);

    await fetch(`${cfg.url}/rest/v1/portfolio`, {
      method: 'POST',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        id: PRIVATE_REVOKED_SESSIONS_ROW_ID,
        content: { revokedJtis: updated },
        updated_at: new Date().toISOString(),
      }),
    });
  } catch {
    // Keep in-memory revocation active even if remote persistence fails
  }
}

export async function isAdminJtiRevoked(
  jti: string | undefined,
  cfg: SessionSupabaseConfig
): Promise<boolean> {
  if (!jti || typeof jti !== 'string') return true;
  if (memoryRevokedJtis.has(jti)) return true;

  const entries = await readRevokedEntriesFromSupabase(cfg);
  if (!entries || entries.length === 0) return false;

  const found = entries.some((entry) => entry.jti === jti);
  if (found) {
    memoryRevokedJtis.add(jti);
  }
  return found;
}
