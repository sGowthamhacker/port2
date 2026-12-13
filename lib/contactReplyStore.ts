export interface ContactReplyRecord {
  ai_reply_subject: string;
  ai_reply_body: string;
  ai_reply_source: string;
  ai_replied_at: string;
}

export interface SupabaseConfig {
  url: string;
  serviceKey: string;
}

const PRIVATE_REPLIES_ROW_ID = 998;
const MAX_SIDECAR_REPLIES = 500;

async function readSidecarReplies(cfg: SupabaseConfig): Promise<Record<string, ContactReplyRecord>> {
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/portfolio?id=eq.${PRIVATE_REPLIES_ROW_ID}&select=content`,
      {
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
        },
      }
    );
    if (!res.ok) return {};
    const rows = await res.json().catch(() => null);
    const content = rows?.[0]?.content;
    if (content && typeof content === 'object' && content.replies && typeof content.replies === 'object') {
      return content.replies as Record<string, ContactReplyRecord>;
    }
  } catch {
    // Ignore sidecar read failures cleanly
  }
  return {};
}

async function writeSidecarReplies(
  cfg: SupabaseConfig,
  replies: Record<string, ContactReplyRecord>
): Promise<boolean> {
  try {
    const entries = Object.entries(replies);
    const trimmed =
      entries.length > MAX_SIDECAR_REPLIES
        ? Object.fromEntries(
            entries
              .sort((a, b) =>
                String(b[1]?.ai_replied_at || '').localeCompare(String(a[1]?.ai_replied_at || ''))
              )
              .slice(0, MAX_SIDECAR_REPLIES)
          )
        : replies;

    const res = await fetch(`${cfg.url}/rest/v1/portfolio`, {
      method: 'POST',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        id: PRIVATE_REPLIES_ROW_ID,
        content: { replies: trimmed },
        updated_at: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveContactReplyToSupabase(
  cfg: SupabaseConfig,
  contactId: string | null | undefined,
  reply: ContactReplyRecord
): Promise<void> {
  if (!contactId) return;

  // 1. Try native columns on `contacts` first
  try {
    const patchRes = await fetch(
      `${cfg.url}/rest/v1/contacts?id=eq.${encodeURIComponent(contactId)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          ai_reply_subject: reply.ai_reply_subject,
          ai_reply_body: reply.ai_reply_body,
          ai_reply_source: reply.ai_reply_source,
          ai_replied_at: reply.ai_replied_at,
        }),
      }
    );
    if (patchRes.ok) {
      return;
    }
  } catch {
    // Fall through to private sidecar persistence if columns aren't migrated yet
  }

  // 2. Fallback: persist inside service-role-only row id=998 on `portfolio`
  const existing = await readSidecarReplies(cfg);
  existing[contactId] = reply;
  await writeSidecarReplies(cfg, existing);
}

export async function mergeContactRepliesFromSupabase(
  cfg: SupabaseConfig,
  contacts: any[]
): Promise<any[]> {
  if (!Array.isArray(contacts) || contacts.length === 0) return [];
  const needsFallbackLookup = contacts.some(
    (c) => c?.id && typeof c.ai_reply_body !== 'string'
  );
  if (!needsFallbackLookup) return contacts;

  const sidecar = await readSidecarReplies(cfg);
  if (Object.keys(sidecar).length === 0) return contacts;

  return contacts.map((c) => {
    if (!c?.id || typeof c.ai_reply_body === 'string') return c;
    const saved = sidecar[String(c.id)];
    if (!saved) return c;
    return {
      ...c,
      ai_reply_subject: c.ai_reply_subject || saved.ai_reply_subject,
      ai_reply_body: saved.ai_reply_body,
      ai_reply_source: c.ai_reply_source || saved.ai_reply_source,
      ai_replied_at: c.ai_replied_at || saved.ai_replied_at,
    };
  });
}

export async function deleteContactReplyFromSupabase(
  cfg: SupabaseConfig,
  contactId: string
): Promise<void> {
  if (!contactId) return;
  const sidecar = await readSidecarReplies(cfg);
  if (sidecar[contactId]) {
    delete sidecar[contactId];
    await writeSidecarReplies(cfg, sidecar);
  }
}
