import type { VercelRequest, VercelResponse } from '@vercel/node';
import * as nodemailer from 'nodemailer';
import {
  buildContactAutoReplyEmail,
  shouldSkipAutoReply,
  waitForReplyWindow,
} from '../lib/contactAutoReply.js';
import { saveContactReplyToSupabase } from '../lib/contactReplyStore.js';

const rateBuckets = new Map<string, number[]>();
function isRateLimited(key: string, maxHits: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (hits.length >= maxHits) {
    rateBuckets.set(key, hits);
    return true;
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  return false;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderControls(str: string): string {
  return str.replace(/[\r\n\0]+/g, ' ').trim();
}

function isValidEmail(email: string): boolean {
  return (
    typeof email === 'string' &&
    email.length >= 3 &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    !/[\r\n]/.test(email)
  );
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const allowedOrigin = (process.env.APP_URL || '').trim();
  if (allowedOrigin && req.headers.origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const clientIp =
    (typeof req.headers?.['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : '') || 'unknown';
  if (isRateLimited(`contact:${clientIp}`, 5, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many messages sent. Please try again later.' });
  }

  try {
    const requestStartedAt = Date.now();
    const rawBody =
      typeof req.body === 'string'
        ? (() => {
            try {
              return JSON.parse(req.body);
            } catch {
              return {};
            }
          })()
        : req.body;
    const body = rawBody && typeof rawBody === 'object' ? rawBody : {};
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';

    if (!rawName || !rawEmail || !rawMessage) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    if (rawName.length > 100 || rawMessage.length > 5000 || !isValidEmail(rawEmail)) {
      return res.status(400).json({ error: 'Invalid contact form input.' });
    }

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
    const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    let insertedContactId: string | null = null;

    if (supabaseUrl && serviceKey && !supabaseUrl.includes('placeholder')) {
      const dbRes = await fetch(`${supabaseUrl}/rest/v1/contacts`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          name: rawName,
          email: rawEmail,
          message: rawMessage,
          created_at: new Date().toISOString(),
        }),
      });
      if (dbRes.ok) {
        const rows = await dbRes.json().catch(() => null);
        if (Array.isArray(rows) && rows[0]?.id) {
          insertedContactId = String(rows[0].id);
        }
      }
    }

    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').trim();
    const notificationRecipient = (process.env.NOTIFICATION_EMAIL || smtpUser).trim();

    if (!smtpUser || !smtpPass) {
      console.error('Missing SMTP credentials');
      return res.status(500).json({ error: 'Server email configuration is missing.' });
    }

    const createTransport = nodemailer.createTransport || (nodemailer as any).default?.createTransport;
    if (!createTransport) {
      return res.status(500).json({ error: 'Failed to initialize nodemailer transport.' });
    }

    const transporter = createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const safeSubjectName = stripHeaderControls(rawName).slice(0, 80);
    const safeEmail = stripHeaderControls(rawEmail);
    const htmlName = escapeHtml(rawName);
    const htmlEmail = escapeHtml(safeEmail);
    const htmlMessage = escapeHtml(rawMessage);
    const timestamp = new Date().toUTCString();

    const mailOptions = {
      from: `"Gowtham Portfolio" <${smtpUser}>`,
      to: notificationRecipient === smtpUser ? smtpUser : `${notificationRecipient}, ${smtpUser}`,
      replyTo: safeEmail,
      subject: `New Portfolio Message from ${safeSubjectName}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f8fafc; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
            .header { background: #0f172a; color: #ffffff; padding: 24px 30px; }
            .header h2 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
            .header p { margin: 4px 0 0 0; color: #94a3b8; font-size: 13px; }
            .body { padding: 30px; }
            .detail-row { margin-bottom: 20px; }
            .label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 6px; }
            .value { font-size: 15px; color: #0f172a; font-weight: 500; }
            .value a { color: #3b82f6; text-decoration: none; }
            .message-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-top: 8px; }
            .message-text { font-size: 15px; color: #334155; white-space: pre-wrap; line-height: 1.7; margin: 0; }
            .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 30px; font-size: 12px; color: #94a3b8; text-align: center; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>New Portfolio Inquiry</h2>
              <p>Received on ${escapeHtml(timestamp)}</p>
            </div>
            <div class="body">
              <div class="detail-row">
                <div class="label">Sender Name</div>
                <div class="value">${htmlName}</div>
              </div>
              <div class="detail-row">
                <div class="label">Email Address</div>
                <div class="value"><a href="mailto:${encodeURIComponent(safeEmail)}">${htmlEmail}</a></div>
              </div>
              <div class="detail-row" style="margin-top: 20px;">
                <div class="label">Message Content</div>
                <div class="message-box">
                  <p class="message-text">${htmlMessage}</p>
                </div>
              </div>
            </div>
            <div class="footer">
              This automated email was sent from your portfolio contact form.
            </div>
          </div>
        </body>
        </html>
      `,
      text: `Name: ${rawName}\nEmail: ${safeEmail}\nMessage: ${rawMessage}`,
    };

    const shouldReply = !shouldSkipAutoReply(safeEmail, smtpUser, notificationRecipient);
    const replyContentPromise = shouldReply
      ? buildContactAutoReplyEmail({
          name: rawName,
          email: safeEmail,
          message: rawMessage,
          replyToEmail: notificationRecipient || smtpUser,
        }).catch((err) => {
          console.error('Contact Reply Build Error:', err);
          return null;
        })
      : Promise.resolve(null);

    await transporter.sendMail(mailOptions);

    let autoReplied = false;
    if (shouldReply) {
      try {
        const replyContent = await replyContentPromise;
        if (replyContent) {
          await waitForReplyWindow(requestStartedAt);
          await transporter.sendMail({
            from: `"Gowtham S" <${smtpUser}>`,
            to: safeEmail,
            replyTo: stripHeaderControls(notificationRecipient || smtpUser),
            subject: replyContent.subject,
            html: replyContent.html,
            text: replyContent.text,
          });
          autoReplied = true;
          if (insertedContactId && supabaseUrl && serviceKey && !supabaseUrl.includes('placeholder')) {
            await saveContactReplyToSupabase(
              { url: supabaseUrl, serviceKey },
              insertedContactId,
              {
                ai_reply_subject: replyContent.subject,
                ai_reply_body: replyContent.body,
                ai_reply_source: replyContent.source,
                ai_replied_at: new Date().toISOString(),
              }
            ).catch((saveErr) => {
              console.error('Contact Reply DB Save Error:', saveErr);
            });
          }
        }
      } catch (autoReplyErr) {
        console.error('Contact Auto-Reply Error:', autoReplyErr);
      }
    }

    return res.status(200).json({
      success: true,
      autoReplied,
      message: 'Email sent successfully.',
    });
  } catch (err: any) {
    console.error('SMTP Delivery Error:', err);
    return res.status(500).json({ error: 'Failed to dispatch email.' });
  }
}