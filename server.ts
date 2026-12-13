import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import {
  sanitizePortfolioForWorkflow,
  buildSkillSystemPrompt,
  buildFollowUpSuggestions,
  selectModelFallbackChain,
  createThinkTagFilter,
  formatModelDisplayName,
  getOpenRouterApiKeys,
  type ResponseStyle,
} from "./lib/askAiWorkflow";
import { getGeminiApiKeys, streamGeminiFallback } from "./lib/geminiClient";
import {
  buildContactAutoReplyEmail,
  shouldSkipAutoReply,
  waitForReplyWindow,
} from "./lib/contactAutoReply";
import {
  saveContactReplyToSupabase,
  mergeContactRepliesFromSupabase,
  deleteContactReplyFromSupabase,
} from "./lib/contactReplyStore";
import {
  ADMIN_SESSION_TTL_MS,
  revokeAdminJti,
  isAdminJtiRevoked,
} from "./lib/adminSessionStore";
import {
  createCaptchaChallenge,
  verifyCaptchaChallenge,
} from "./lib/adminCaptcha";

const SESSION_SECRET = (() => {
  const explicit = (process.env.ADMIN_SESSION_SECRET || "").trim();
  if (explicit.length >= 16) return explicit;
  const seed = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.ADMIN_PASSCODE || "").trim();
  if (seed && seed !== "placeholder") {
    return crypto.createHmac("sha256", seed).update("portfolio-admin-session-v1").digest("hex");
  }
  return crypto.randomBytes(32).toString("hex");
})();

// In-memory preview fallbacks when Supabase/SMTP secrets are not yet configured
let memoryClaimedAdminHash: string | null = null;
let memoryPortfolioContent: Record<string, any> | null = null;
let memoryVisitCount = 1000;
const memoryContacts: Array<{
  id: string;
  name: string;
  email: string;
  message: string;
  ai_reply_subject?: string;
  ai_reply_body?: string;
  ai_reply_source?: string;
  ai_replied_at?: string;
  created_at: string;
}> = [];

const modelCooldownUntil = new Map<string, number>();
const keyCooldownUntil = new Map<string, number>();

// Simple sliding-window in-memory rate limiter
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

function getSupabaseServerConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || "").trim();
  const isUrlValid =
    url.length > 0 && !url.includes("placeholder.supabase.co");
  return {
    url: isUrlValid ? url : "",
    serviceKey,
    anonKey,
    hasServiceRole: isUrlValid && serviceKey.length > 0 && serviceKey !== "placeholder",
    hasPublicRead: isUrlValid && (serviceKey.length > 0 || (anonKey.length > 0 && anonKey !== "placeholder")),
  };
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, stored: string): boolean {
  if (!stored || !stored.startsWith("scrypt:")) return false;
  const parts = stored.split(":");
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(passcode, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function timingSafeComparePlain(submitted: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(submitted, "utf8").digest();
  const b = crypto.createHash("sha256").update(expected, "utf8").digest();
  return crypto.timingSafeEqual(a, b);
}

function issueAdminSession(): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + ADMIN_SESSION_TTL_MS;
  const payload = {
    role: "admin",
    iat: now,
    exp: expiresAt,
    jti: crypto.randomUUID(),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sigB64 = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
  return { token: `${payloadB64}.${sigB64}`, expiresAt };
}

async function verifyAdminToken(
  authHeader?: string
): Promise<{ valid: boolean; jti?: string; exp?: number }> {
  if (!authHeader || typeof authHeader !== "string") return { valid: false };
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/);
  if (!match) return { valid: false };
  const token = match[1];
  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return { valid: false };

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
  const sigBuf = Buffer.from(sigB64, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (
      parsed?.role !== "admin" ||
      typeof parsed?.exp !== "number" ||
      parsed.exp <= Date.now() ||
      typeof parsed?.jti !== "string"
    ) {
      return { valid: false };
    }
    const revoked = await isAdminJtiRevoked(parsed.jti, getSupabaseServerConfig());
    if (revoked) {
      return { valid: false };
    }
    return { valid: true, jti: parsed.jti, exp: parsed.exp };
  } catch {
    return { valid: false };
  }
}

async function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const verification = await verifyAdminToken(req.headers.authorization);
  if (!verification.valid) {
    return res.status(401).json({ error: "Unauthorized: valid admin session required." });
  }
  (req as any).adminJti = verification.jti;
  (req as any).adminExp = verification.exp;
  next();
}

async function getStoredAdminHash(): Promise<string | null> {
  const cfg = getSupabaseServerConfig();
  if (cfg.hasServiceRole) {
    try {
      const response = await fetch(
        `${cfg.url}/rest/v1/admin_auth?id=eq.admin&select=password`,
        {
          headers: {
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
          },
        }
      );
      if (response.ok) {
        const rows = await response.json();
        const stored = rows?.[0]?.password;
        if (typeof stored === "string" && stored.startsWith("scrypt:")) {
          return stored;
        }
      }
    } catch (err) {
      console.error("Failed reading admin_auth from Supabase:", err);
    }
  }
  return memoryClaimedAdminHash;
}

async function saveClaimedAdminHash(hash: string): Promise<void> {
  memoryClaimedAdminHash = hash;
  const cfg = getSupabaseServerConfig();
  if (cfg.hasServiceRole) {
    const response = await fetch(`${cfg.url}/rest/v1/admin_auth`, {
      method: "POST",
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        id: "admin",
        password: hash,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error(`Failed saving admin credentials (${response.status}):`, errText);
      throw new Error("Failed saving admin credentials.");
    }
  }
}

function sanitizePortfolioContent(raw: unknown): Record<string, any> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const copy: Record<string, any> = {};
  for (const [k, v] of Object.entries(raw as Record<string, any>)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype" || k === "_adminPassword") {
      continue;
    }
    copy[k] = v;
  }
  return copy;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripHeaderControls(str: string): string {
  return str.replace(/[\r\n\0]+/g, " ").trim();
}

function isValidEmail(email: string): boolean {
  return (
    typeof email === "string" &&
    email.length >= 3 &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    !/[\r\n]/.test(email)
  );
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set("trust proxy", 1);

  // Defensive security headers (omitting X-Frame-Options for AI Studio iframe preview)
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // JSON Body Parser with bounded limit
  app.use(express.json({ limit: "8mb" }));

  // Health route
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Supabase Keep-Alive Route (to prevent free tier pausing)
  app.get("/api/ping-db", async (req, res) => {
    try {
      const cfg = getSupabaseServerConfig();
      const key = cfg.serviceKey || cfg.anonKey;
      if (!cfg.url || !key) {
        return res
          .status(500)
          .json({ status: "skipped", message: "Supabase credentials not found." });
      }

      const response = await fetch(`${cfg.url}/rest/v1/portfolio?select=id&limit=1`, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Supabase responded with status ${response.status}`);
      }

      res.json({ status: "success", message: "Supabase database pinged successfully." });
    } catch (error: any) {
      console.error("Database Ping Error:", error);
      res.status(500).json({ status: "error", message: "Failed to ping database." });
    }
  });

  // Internal Cron: Keep-alive ping every 48 hours
  setInterval(async () => {
    try {
      const cfg = getSupabaseServerConfig();
      const key = cfg.serviceKey || cfg.anonKey;
      if (cfg.url && key) {
        await fetch(`${cfg.url}/rest/v1/portfolio?select=id&limit=1`, {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
        });
      }
    } catch (e) {
      console.error("[Auto-Ping] Failed to ping Supabase", e);
    }
  }, 48 * 60 * 60 * 1000);

  // Web Visit Counter (server-side increment)
  app.post("/api/visit", async (req, res) => {
    const clientIp = req.ip || "unknown";
    if (isRateLimited(`visit:${clientIp}`, 30, 60 * 1000)) {
      return res.json({ visits: memoryVisitCount });
    }
    try {
      const cfg = getSupabaseServerConfig();
      if (!cfg.hasPublicRead) {
        memoryVisitCount += 1;
        return res.json({ visits: memoryVisitCount, persisted: false });
      }

      const readKey = cfg.serviceKey || cfg.anonKey;
      const response = await fetch(
        `${cfg.url}/rest/v1/portfolio?id=eq.999&select=content`,
        {
          headers: { apikey: readKey, Authorization: `Bearer ${readKey}` },
        }
      );

      let visits = memoryVisitCount + 1;
      let persisted = false;
      if (response.ok) {
        const data = await response.json();
        if (
          data &&
          data.length > 0 &&
          data[0].content &&
          typeof data[0].content.visits === "number"
        ) {
          visits = Math.max(data[0].content.visits + 1, memoryVisitCount + 1);
        } else {
          visits = memoryVisitCount + 1;
        }
        memoryVisitCount = visits;

        if (cfg.hasServiceRole) {
          const writeRes = await fetch(`${cfg.url}/rest/v1/portfolio`, {
            method: "POST",
            headers: {
              apikey: cfg.serviceKey,
              Authorization: `Bearer ${cfg.serviceKey}`,
              "Content-Type": "application/json",
              Prefer: "resolution=merge-duplicates,return=minimal",
            },
            body: JSON.stringify({
              id: 999,
              content: { visits },
              updated_at: new Date().toISOString(),
            }),
          });
          persisted = writeRes.ok;
        }
      } else {
        memoryVisitCount = visits;
      }

      res.json({ visits, persisted });
    } catch (error) {
      console.error("Visit Counter Error:", error);
      memoryVisitCount += 1;
      res.status(200).json({ visits: memoryVisitCount, persisted: false });
    }
  });

  app.get("/api/visit", async (req, res) => {
    try {
      const cfg = getSupabaseServerConfig();
      if (!cfg.hasPublicRead) {
        return res.json({ visits: memoryVisitCount });
      }
      const readKey = cfg.serviceKey || cfg.anonKey;
      const response = await fetch(
        `${cfg.url}/rest/v1/portfolio?id=eq.999&select=content`,
        {
          headers: { apikey: readKey, Authorization: `Bearer ${readKey}` },
        }
      );
      if (response.ok) {
        const data = await response.json();
        if (
          data &&
          data.length > 0 &&
          data[0].content &&
          typeof data[0].content.visits === "number"
        ) {
          return res.json({ visits: data[0].content.visits });
        }
      }
      res.json({ visits: memoryVisitCount });
    } catch {
      res.json({ visits: memoryVisitCount });
    }
  });

  // Public Portfolio Read (fallback / server-cached read)
  app.get("/api/portfolio", async (req, res) => {
    try {
      const cfg = getSupabaseServerConfig();
      if (cfg.hasPublicRead) {
        const readKey = cfg.serviceKey || cfg.anonKey;
        const response = await fetch(
          `${cfg.url}/rest/v1/portfolio?id=eq.1&select=content`,
          {
            headers: { apikey: readKey, Authorization: `Bearer ${readKey}` },
          }
        );
        if (response.ok) {
          const rows = await response.json();
          const sanitized = sanitizePortfolioContent(rows?.[0]?.content);
          if (sanitized) {
            return res.json({ content: sanitized });
          }
        }
      }
      if (memoryPortfolioContent) {
        return res.json({ content: memoryPortfolioContent });
      }
      return res.status(404).json({ error: "No portfolio content stored yet." });
    } catch (error: any) {
      console.error("Portfolio Read Error:", error);
      return res.status(500).json({ error: "Failed to read portfolio content." });
    }
  });

  // --- Admin Authentication & Claim Routes ---
  app.get("/api/admin/status", async (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || "").trim();
    if (envPasscode.length > 0) {
      return res.json({ configured: true, mode: "env" });
    }
    const storedHash = await getStoredAdminHash();
    if (storedHash) {
      return res.json({ configured: true, mode: "claimed" });
    }
    return res.json({ configured: false, mode: "unclaimed" });
  });

  app.get("/api/admin/captcha", (req, res) => {
    const clientIp = req.ip || "unknown";
    if (isRateLimited(`admin_captcha:${clientIp}`, 60, 60 * 1000)) {
      return res.status(429).json({ error: "Too many CAPTCHA requests. Please wait a moment." });
    }
    res.setHeader("Cache-Control", "no-store");
    return res.json(createCaptchaChallenge(SESSION_SECRET));
  });

  app.post("/api/admin/claim", async (req, res) => {
    const clientIp = req.ip || "unknown";
    if (isRateLimited(`admin_auth:${clientIp}`, 10, 15 * 60 * 1000)) {
      return res
        .status(429)
        .json({ error: "Too many attempts. Please wait 15 minutes." });
    }

    try {
      const envPasscode = (process.env.ADMIN_PASSCODE || "").trim();
      if (envPasscode.length > 0) {
        return res
          .status(403)
          .json({ error: "Admin passphrase is already configured via server secrets." });
      }

      const existingHash = await getStoredAdminHash();
      if (existingHash) {
        return res
          .status(403)
          .json({ error: "Admin passphrase has already been claimed." });
      }

      const captchaCheck = verifyCaptchaChallenge({
        secret: SESSION_SECRET,
        challengeToken: req.body?.captchaToken,
        answer: req.body?.captchaAnswer,
      });
      if (!captchaCheck.ok) {
        return res.status(400).json({ error: captchaCheck.error, captchaError: true });
      }

      const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : "";
      if (passcode.trim().length < 8 || passcode.length > 128) {
        return res
          .status(400)
          .json({ error: "Passphrase must be between 8 and 128 characters." });
      }

      const hash = hashPasscode(passcode);
      await saveClaimedAdminHash(hash);

      const session = issueAdminSession();
      return res.json({ token: session.token, expiresAt: session.expiresAt, mode: "claimed" });
    } catch (err: any) {
      console.error("Admin claim error:", err);
      return res
        .status(500)
        .json({ error: err?.message || "Failed to initialize admin passphrase." });
    }
  });

  app.post("/api/admin/login", async (req, res) => {
    const clientIp = req.ip || "unknown";
    if (isRateLimited(`admin_auth:${clientIp}`, 10, 15 * 60 * 1000)) {
      return res
        .status(429)
        .json({ error: "Too many login attempts. Please wait 15 minutes." });
    }

    const captchaCheck = verifyCaptchaChallenge({
      secret: SESSION_SECRET,
      challengeToken: req.body?.captchaToken,
      answer: req.body?.captchaAnswer,
    });
    if (!captchaCheck.ok) {
      return res.status(400).json({ error: captchaCheck.error, captchaError: true });
    }

    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : "";
    if (!passcode || passcode.length > 128) {
      return res.status(400).json({ error: "Please enter a valid passphrase." });
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || "").trim();
    if (envPasscode.length > 0) {
      if (!timingSafeComparePlain(passcode, envPasscode)) {
        return res.status(401).json({ error: "Invalid passphrase." });
      }
      const session = issueAdminSession();
      return res.json({ token: session.token, expiresAt: session.expiresAt, mode: "env" });
    }

    const storedHash = await getStoredAdminHash();
    if (!storedHash) {
      return res.status(403).json({
        error: "Admin passphrase not initialized yet.",
        unclaimed: true,
      });
    }

    if (!verifyPasscodeHash(passcode, storedHash)) {
      return res.status(401).json({ error: "Invalid passphrase." });
    }

    const session = issueAdminSession();
    return res.json({ token: session.token, expiresAt: session.expiresAt, mode: "claimed" });
  });

  app.post("/api/admin/logout", requireAdminAuth, async (req, res) => {
    await revokeAdminJti(
      (req as any).adminJti,
      (req as any).adminExp,
      getSupabaseServerConfig()
    );
    return res.json({ ok: true });
  });

  app.get("/api/admin/verify", requireAdminAuth, (req, res) => {
    return res.json({ authenticated: true, expiresAt: (req as any).adminExp });
  });

  // --- Protected Admin Portfolio Write Endpoints ---
  app.put("/api/admin/portfolio", requireAdminAuth, async (req, res) => {
    try {
      const sanitized = sanitizePortfolioContent(req.body?.content);
      if (!sanitized) {
        return res.status(400).json({ error: "Invalid portfolio payload." });
      }

      memoryPortfolioContent = sanitized;
      const cfg = getSupabaseServerConfig();

      if (cfg.url && !cfg.hasServiceRole) {
        return res.status(500).json({
          error:
            "Server is missing SUPABASE_SERVICE_ROLE_KEY. Configure it in Secrets to save changes to Supabase.",
        });
      }

      if (cfg.hasServiceRole) {
        const response = await fetch(`${cfg.url}/rest/v1/portfolio`, {
          method: "POST",
          headers: {
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates,return=minimal",
          },
          body: JSON.stringify({
            id: 1,
            content: sanitized,
            updated_at: new Date().toISOString(),
          }),
        });

        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          console.error(`Supabase portfolio write failed (${response.status}):`, errText);
          throw new Error("Failed to save portfolio.");
        }
      }

      return res.json({
        ok: true,
        persistedTo: cfg.hasServiceRole ? "supabase" : "memory",
      });
    } catch (error: any) {
      console.error("Admin Portfolio Update Error:", error);
      return res.status(500).json({ error: "Failed to save portfolio." });
    }
  });

  app.post("/api/admin/portfolio/reset", requireAdminAuth, async (req, res) => {
    try {
      const sanitized = sanitizePortfolioContent(req.body?.content);
      if (!sanitized) {
        return res.status(400).json({ error: "Invalid portfolio reset payload." });
      }

      memoryPortfolioContent = sanitized;
      const cfg = getSupabaseServerConfig();

      if (cfg.url && !cfg.hasServiceRole) {
        return res.status(500).json({
          error:
            "Server is missing SUPABASE_SERVICE_ROLE_KEY. Configure it in Secrets to reset Supabase data.",
        });
      }

      if (cfg.hasServiceRole) {
        const response = await fetch(`${cfg.url}/rest/v1/portfolio`, {
          method: "POST",
          headers: {
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates,return=minimal",
          },
          body: JSON.stringify({
            id: 1,
            content: sanitized,
            updated_at: new Date().toISOString(),
          }),
        });

        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          console.error(`Supabase portfolio reset failed (${response.status}):`, errText);
          throw new Error("Failed to reset portfolio.");
        }
      }

      return res.json({
        ok: true,
        persistedTo: cfg.hasServiceRole ? "supabase" : "memory",
      });
    } catch (error: any) {
      console.error("Admin Portfolio Reset Error:", error);
      return res.status(500).json({ error: "Failed to reset portfolio." });
    }
  });

  // --- Protected Admin Contacts Inbox Endpoints ---
  app.get("/api/admin/contacts", requireAdminAuth, async (req, res) => {
    try {
      const cfg = getSupabaseServerConfig();
      if (cfg.hasServiceRole) {
        const response = await fetch(
          `${cfg.url}/rest/v1/contacts?select=*&order=created_at.desc`,
          {
            headers: {
              apikey: cfg.serviceKey,
              Authorization: `Bearer ${cfg.serviceKey}`,
            },
          }
        );
        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          console.error(`Failed loading contacts (${response.status}):`, errText);
          throw new Error("Failed to load contacts.");
        }
        const records = await response.json();
        const merged = await mergeContactRepliesFromSupabase(
          cfg,
          Array.isArray(records) ? records : []
        );
        return res.json({ contacts: merged });
      }

      return res.json({ contacts: memoryContacts });
    } catch (error: any) {
      console.error("Admin Contacts Fetch Error:", error);
      return res.status(500).json({ error: "Failed to load contacts." });
    }
  });

  app.delete("/api/admin/contacts/:id", requireAdminAuth, async (req, res) => {
    const id = req.params.id;
    if (!id || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
      return res.status(400).json({ error: "Invalid contact ID." });
    }

    try {
      const cfg = getSupabaseServerConfig();
      if (cfg.hasServiceRole) {
        const response = await fetch(
          `${cfg.url}/rest/v1/contacts?id=eq.${encodeURIComponent(id)}`,
          {
            method: "DELETE",
            headers: {
              apikey: cfg.serviceKey,
              Authorization: `Bearer ${cfg.serviceKey}`,
              Prefer: "return=minimal",
            },
          }
        );
        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          console.error(`Failed deleting contact (${response.status}):`, errText);
          throw new Error("Failed to delete contact.");
        }
        await deleteContactReplyFromSupabase(cfg, id).catch(() => {});
      } else {
        const idx = memoryContacts.findIndex((c) => c.id === id);
        if (idx !== -1) memoryContacts.splice(idx, 1);
      }

      return res.json({ ok: true });
    } catch (error: any) {
      console.error("Admin Contact Delete Error:", error);
      return res.status(500).json({ error: "Failed to delete contact." });
    }
  });

  // Contact form submission: validates input, stores in DB via service_role, and sends HTML-escaped SMTP email
  app.post("/api/contact", async (req, res) => {
    const clientIp = req.ip || "unknown";
    if (isRateLimited(`contact:${clientIp}`, 5, 15 * 60 * 1000)) {
      return res
        .status(429)
        .json({ error: "Too many messages sent. Please try again later." });
    }

    try {
      const requestStartedAt = Date.now();
      const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
      const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim() : "";
      const rawMessage = typeof req.body?.message === "string" ? req.body.message.trim() : "";

      if (!rawName || !rawEmail || !rawMessage) {
        return res
          .status(400)
          .json({ error: "Name, email, and message are required." });
      }
      if (rawName.length > 100 || rawMessage.length > 5000 || !isValidEmail(rawEmail)) {
        return res.status(400).json({ error: "Invalid contact form input." });
      }

      const createdAt = new Date().toISOString();
      const cfg = getSupabaseServerConfig();
      let stored = false;
      let insertedContactId: string | null = null;
      let memoryContactEntry: (typeof memoryContacts)[number] | null = null;

      if (cfg.hasServiceRole) {
        try {
          const dbRes = await fetch(`${cfg.url}/rest/v1/contacts`, {
            method: "POST",
            headers: {
              apikey: cfg.serviceKey,
              Authorization: `Bearer ${cfg.serviceKey}`,
              "Content-Type": "application/json",
              Prefer: "return=representation",
            },
            body: JSON.stringify({
              name: rawName,
              email: rawEmail,
              message: rawMessage,
              created_at: createdAt,
            }),
          });
          stored = dbRes.ok;
          if (dbRes.ok) {
            const rows = await dbRes.json().catch(() => null);
            if (Array.isArray(rows) && rows[0]?.id) {
              insertedContactId = String(rows[0].id);
            }
          }
        } catch (dbErr) {
          console.error("Failed storing contact in Supabase:", dbErr);
        }
      } else {
        memoryContactEntry = {
          id: crypto.randomUUID(),
          name: rawName,
          email: rawEmail,
          message: rawMessage,
          created_at: createdAt,
        };
        memoryContacts.unshift(memoryContactEntry);
        stored = true;
      }

      const smtpUser = (process.env.SMTP_USER || "").trim();
      const smtpPass = (process.env.SMTP_PASS || "").trim();
      const notificationRecipient = (process.env.NOTIFICATION_EMAIL || smtpUser).trim();

      let emailed = false;
      let autoReplied = false;
      if (smtpUser && smtpPass) {
        const safeSubjectName = stripHeaderControls(rawName).slice(0, 80);
        const safeEmail = stripHeaderControls(rawEmail);
        const htmlName = escapeHtml(rawName);
        const htmlEmail = escapeHtml(safeEmail);
        const htmlMessage = escapeHtml(rawMessage);
        const timestamp = new Date().toUTCString();

        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });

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
                .container { max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
                .header { background: #0f172a; color: #ffffff; padding: 24px 30px; }
                .header h2 { margin: 0; font-size: 20px; font-weight: 600; }
                .header p { margin: 4px 0 0 0; color: #94a3b8; font-size: 13px; }
                .body { padding: 30px; }
                .detail-row { margin-bottom: 16px; }
                .label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 4px; }
                .value { font-size: 15px; color: #0f172a; font-weight: 500; }
                .value a { color: #ea580c; text-decoration: none; font-weight: 600; }
                .message-box { background: #f1f5f9; border-left: 4px solid #ea580c; border-radius: 4px; padding: 16px 20px; margin-top: 20px; }
                .message-text { font-size: 15px; color: #334155; white-space: pre-wrap; line-height: 1.6; margin: 0; }
                .action-button { display: inline-block; margin-top: 24px; background: #ea580c; color: #ffffff !important; text-decoration: none; font-size: 14px; font-weight: 600; padding: 10px 20px; border-radius: 6px; }
                .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 30px; font-size: 12px; color: #94a3b8; text-align: center; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h2>New Message from Portfolio</h2>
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
                    <div class="label">Message</div>
                    <div class="message-box">
                      <p class="message-text">${htmlMessage}</p>
                    </div>
                  </div>
                  <div style="text-align: center;">
                    <a href="mailto:${encodeURIComponent(safeEmail)}?subject=Re:%20Portfolio%20Inquiry" class="action-button">Reply to ${htmlName}</a>
                  </div>
                </div>
                <div class="footer">
                  This email was sent from the contact form on your portfolio website.
                </div>
              </div>
            </body>
            </html>
          `,
          text: `New Portfolio Message\n\nName: ${rawName}\nEmail: ${safeEmail}\nDate: ${timestamp}\n\nMessage:\n${rawMessage}\n\nReply directly to: ${safeEmail}`,
        };

        const shouldReply = !shouldSkipAutoReply(safeEmail, smtpUser, notificationRecipient);
        const replyContentPromise = shouldReply
          ? buildContactAutoReplyEmail({
              name: rawName,
              email: safeEmail,
              message: rawMessage,
              replyToEmail: notificationRecipient || smtpUser,
            }).catch((err) => {
              console.error("Contact Reply Build Error:", err);
              return null;
            })
          : Promise.resolve(null);

        await transporter.sendMail(mailOptions);
        emailed = true;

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
              const replyRecord = {
                ai_reply_subject: replyContent.subject,
                ai_reply_body: replyContent.body,
                ai_reply_source: replyContent.source,
                ai_replied_at: new Date().toISOString(),
              };
              if (cfg.hasServiceRole && insertedContactId) {
                await saveContactReplyToSupabase(cfg, insertedContactId, replyRecord).catch(
                  (saveErr) => console.error("Contact Reply DB Save Error:", saveErr)
                );
              } else if (memoryContactEntry) {
                Object.assign(memoryContactEntry, replyRecord);
              }
            }
          } catch (autoReplyErr) {
            console.error("Contact Auto-Reply Error:", autoReplyErr);
          }
        }
      }

      if (!stored && !emailed) {
        return res
          .status(500)
          .json({ error: "Contact delivery is not configured on the server." });
      }

      return res.json({
        success: true,
        stored,
        emailed,
        autoReplied,
        message: "Inquiry received successfully.",
      });
    } catch (err: any) {
      console.error("Contact Delivery Error:", err);
      return res
        .status(500)
        .json({ error: "Failed to process contact submission." });
    }
  });

  // Portfolio-Only AskAI Chat Agent powered by OpenRouter Free Models (SSE streaming)
  app.post("/api/ask-ai", async (req, res) => {
    const clientIp = req.ip || "unknown";
    if (isRateLimited(`askai:${clientIp}`, 25, 60 * 1000)) {
      return res
        .status(429)
        .json({ error: "Too many questions right now. Please wait a moment and try again." });
    }

    const openRouterKeys = getOpenRouterApiKeys();
    const geminiKeys = getGeminiApiKeys();
    if (openRouterKeys.length === 0 && geminiKeys.length === 0) {
      return res.status(503).json({
        error: "AskAI is not configured yet. Add an AI API key in server Secrets.",
      });
    }

    try {
      const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const cleanMessages = rawMessages
        .filter(
          (m: any) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string" &&
            m.content.trim().length > 0
        )
        .slice(-10)
        .map((m: any) => ({
          role: m.role as "user" | "assistant",
          content: m.content.trim().slice(0, 2000),
        }));

      if (cleanMessages.length === 0 || cleanMessages[cleanMessages.length - 1].role !== "user") {
        return res.status(400).json({ error: "Please enter a valid question." });
      }

      // Resolve authoritative portfolio content from Supabase / server memory / safe client snapshot
      let sourceRaw: any = null;
      const cfg = getSupabaseServerConfig();
      if (cfg.hasPublicRead) {
        try {
          const readKey = cfg.serviceKey || cfg.anonKey;
          const dbRes = await fetch(
            `${cfg.url}/rest/v1/portfolio?id=eq.1&select=content`,
            { headers: { apikey: readKey, Authorization: `Bearer ${readKey}` } }
          );
          if (dbRes.ok) {
            const rows = await dbRes.json();
            sourceRaw = sanitizePortfolioContent(rows?.[0]?.content);
          }
        } catch (dbErr) {
          console.error("AskAI Supabase read error:", dbErr);
        }
      }
      if (!sourceRaw && memoryPortfolioContent) {
        sourceRaw = memoryPortfolioContent;
      }
      if (!sourceRaw) {
        sourceRaw = sanitizePortfolioContent(req.body?.portfolioSnapshot);
      }

      const rawExcluded = Array.isArray(req.body?.excludedSuggestions)
        ? req.body.excludedSuggestions
        : [];
      const excludedSuggestions: string[] = rawExcluded
        .filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
        .slice(-80)
        .map((s: string) => s.trim().slice(0, 200));

      const rawStyle = req.body?.responseStyle;
      const responseStyle: ResponseStyle =
        rawStyle === "recruiter" || rawStyle === "technical" ? rawStyle : "conversational";

      const workflowPortfolio = sanitizePortfolioForWorkflow(sourceRaw);
      const { systemPrompt, analysis } = buildSkillSystemPrompt(
        workflowPortfolio,
        cleanMessages,
        responseStyle
      );
      const suggestions = buildFollowUpSuggestions(
        workflowPortfolio,
        analysis,
        cleanMessages,
        excludedSuggestions
      );

      const configuredModel = (process.env.OPENROUTER_MODEL || "").trim();
      const hasImages = rawMessages.some(
        (m: any) =>
          Array.isArray(m?.content) &&
          m.content.some((part: any) => part?.type === "image_url" || part?.type === "image")
      );
      const hasStructuredFormat =
        Boolean(req.body?.structured) || req.body?.responseFormat === "json";

      const { models: plannedModels } = selectModelFallbackChain({
        configuredModel,
        cleanMessages,
        analysis,
        responseStyle,
        hasImages,
        hasStructuredFormat,
      });

      const nowMs = Date.now();
      const healthyModels = plannedModels.filter(
        (m) => m === "openrouter/free" || (modelCooldownUntil.get(m) || 0) <= nowMs
      );
      const cooledModels = plannedModels.filter(
        (m) => m !== "openrouter/free" && (modelCooldownUntil.get(m) || 0) > nowMs
      );
      const candidateModels = openRouterKeys.length > 0 ? [...healthyModels, ...cooledModels] : [];

      const healthyKeys = openRouterKeys.filter((k) => (keyCooldownUntil.get(k) || 0) <= nowMs);
      const cooledKeys = openRouterKeys.filter((k) => (keyCooldownUntil.get(k) || 0) > nowMs);
      const orderedKeys = [...healthyKeys, ...cooledKeys];

      let clientDisconnected = false;
      let activeAttemptCtrl: AbortController | null = null;
      res.on("close", () => {
        if (!res.writableEnded) {
          clientDisconnected = true;
          activeAttemptCtrl?.abort();
        }
      });

      let sseStarted = false;
      const ensureSseHeaders = () => {
        if (!sseStarted) {
          sseStarted = true;
          res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
          res.setHeader("Cache-Control", "no-cache, no-transform");
          res.setHeader("Connection", "keep-alive");
        }
      };

      let lastErrorStatus = 500;
      let lastErrorMsg = "OpenRouter request failed.";
      let lastOpenRouterStatus: number | null = null;
      let lastGeminiStatus: number | null = null;
      let completedStream = false;

      for (const activeOpenRouterKey of orderedKeys) {
        if (clientDisconnected || completedStream) break;

        for (const targetModel of candidateModels) {
          if (clientDisconnected) break;

          const maxAttemptsForModel = targetModel === "openrouter/free" ? 2 : 1;
          for (let modelAttempt = 0; modelAttempt < maxAttemptsForModel; modelAttempt++) {
            if (clientDisconnected) break;
            if (modelAttempt > 0) {
              await new Promise((r) => setTimeout(r, 250));
            }

        const attemptCtrl = new AbortController();
        activeAttemptCtrl = attemptCtrl;
        const timeoutMs = targetModel === "openrouter/free" ? 20000 : 12000;
        const attemptTimeout = setTimeout(() => attemptCtrl.abort(), timeoutMs);

        try {
          const attempt = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            signal: attemptCtrl.signal,
            headers: {
              Authorization: `Bearer ${activeOpenRouterKey}`,
              "Content-Type": "application/json",
              "HTTP-Referer": (process.env.APP_URL || "https://gowthamsecs.vercel.app").trim(),
              "X-Title": "Gowtham.sec Portfolio AskAI",
            },
            body: JSON.stringify({
              model: targetModel,
              stream: true,
              temperature: 0.55,
              max_tokens: 650,
              messages: [{ role: "system", content: systemPrompt }, ...cleanMessages],
            }),
          });

          if (!attempt.ok || !attempt.body) {
            lastErrorStatus = attempt.status;
            const errJson = await attempt.json().catch(() => null);
            lastErrorMsg = errJson?.error?.message || `OpenRouter error (${attempt.status})`;

            if (attempt.status === 401 || attempt.status === 403) {
              keyCooldownUntil.set(activeOpenRouterKey, Date.now() + 10 * 60_000);
              modelAttempt = maxAttemptsForModel;
              break;
            }
            if (attempt.status === 429 && targetModel !== "openrouter/free") {
              modelCooldownUntil.set(targetModel, Date.now() + 45_000);
            }
            continue;
          }

          // Clear cooldowns on successful connection
          keyCooldownUntil.delete(activeOpenRouterKey);
          modelCooldownUntil.delete(targetModel);

          const reader = attempt.body.getReader();
          const decoder = new TextDecoder();
          const filterThink = createThinkTagFilter();
          let buffer = "";
          let emittedAnyToken = false;
          let streamErroredBeforeTokens = false;
          let resolvedModelId = targetModel;

          while (true) {
            if (clientDisconnected) break;
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith("data:")) continue;
              const payload = trimmed.slice(5).trim();
              if (payload === "[DONE]") continue;
              try {
                const parsed = JSON.parse(payload);
                if (typeof parsed?.model === "string" && parsed.model.trim()) {
                  resolvedModelId = parsed.model.trim();
                }
                if (parsed?.error) {
                  lastErrorStatus = Number(parsed.error.code) || 429;
                  lastErrorMsg = parsed.error.message || "Upstream stream error";
                  if (lastErrorStatus === 429 && targetModel !== "openrouter/free") {
                    modelCooldownUntil.set(targetModel, Date.now() + 45_000);
                  }
                  if (!emittedAnyToken) {
                    streamErroredBeforeTokens = true;
                  }
                  break;
                }
                const rawDelta =
                  parsed?.choices?.[0]?.delta?.content ??
                  parsed?.choices?.[0]?.message?.content;
                const delta =
                  typeof rawDelta === "string"
                    ? rawDelta
                    : Array.isArray(rawDelta)
                      ? rawDelta
                          .map((part: any) => (typeof part?.text === "string" ? part.text : ""))
                          .join("")
                      : "";
                if (delta.length > 0) {
                  const cleanDelta = filterThink(delta, false);
                  if (cleanDelta.length > 0) {
                    ensureSseHeaders();
                    if (!emittedAnyToken) {
                      clearTimeout(attemptTimeout);
                      res.write(
                        `data: ${JSON.stringify({ model: formatModelDisplayName(resolvedModelId) })}\n\n`
                      );
                    }
                    res.write(`data: ${JSON.stringify({ token: cleanDelta })}\n\n`);
                    emittedAnyToken = true;
                  }
                }
              } catch {
                // Ignore partial SSE keepalive lines
              }
            }

            if (streamErroredBeforeTokens) {
              await reader.cancel().catch(() => {});
              break;
            }
          }

          if (clientDisconnected) break;
          if (streamErroredBeforeTokens || !emittedAnyToken) {
            continue;
          }

          const trailing = filterThink("", true);
          if (trailing.length > 0) {
            ensureSseHeaders();
            res.write(`data: ${JSON.stringify({ token: trailing })}\n\n`);
          }

          const usedModelName = formatModelDisplayName(resolvedModelId);
          ensureSseHeaders();
          res.write(`data: ${JSON.stringify({ done: true, model: usedModelName, suggestions })}\n\n`);
          completedStream = true;
          return res.end();
        } catch (fetchErr: any) {
          lastErrorStatus = fetchErr?.name === "AbortError" ? 504 : 502;
          lastErrorMsg = fetchErr?.message || "Upstream fetch error";
          if (clientDisconnected) break;
          continue;
        } finally {
          clearTimeout(attemptTimeout);
          if (activeAttemptCtrl === attemptCtrl) {
            activeAttemptCtrl = null;
          }
        }
          }
          if (lastErrorStatus === 401 || lastErrorStatus === 403) {
            break;
          }
        }
      }

      if (clientDisconnected) {
        return res.end();
      }

      if (openRouterKeys.length > 0 && !completedStream) {
        lastOpenRouterStatus = lastErrorStatus;
      }

      if (!completedStream && geminiKeys.length > 0 && !clientDisconnected) {
        for (const activeGeminiKey of geminiKeys) {
          if (clientDisconnected || completedStream) break;
          const geminiCtrl = new AbortController();
          activeAttemptCtrl = geminiCtrl;
          const geminiTimeout = setTimeout(() => geminiCtrl.abort(), 20000);
          try {
            const geminiResult = await streamGeminiFallback({
              apiKey: activeGeminiKey,
              systemPrompt,
              cleanMessages,
              signal: geminiCtrl.signal,
              onStart: (geminiModel) => {
                ensureSseHeaders();
                res.write(
                  `data: ${JSON.stringify({ model: formatModelDisplayName(geminiModel) })}\n\n`
                );
              },
              onToken: (token) => {
                ensureSseHeaders();
                res.write(`data: ${JSON.stringify({ token })}\n\n`);
              },
            });
            if (geminiResult.ok && !clientDisconnected) {
              const usedModelName = formatModelDisplayName(geminiResult.model);
              ensureSseHeaders();
              res.write(
                `data: ${JSON.stringify({ done: true, model: usedModelName, suggestions })}\n\n`
              );
              completedStream = true;
              return res.end();
            }
            if (geminiResult.status) {
              lastGeminiStatus = geminiResult.status;
              lastErrorStatus = geminiResult.status;
            }
            if (geminiResult.errorMessage) lastErrorMsg = geminiResult.errorMessage;
          } finally {
            clearTimeout(geminiTimeout);
            if (activeAttemptCtrl === geminiCtrl) {
              activeAttemptCtrl = null;
            }
          }
        }
      }

      if (clientDisconnected) {
        return res.end();
      }

      if (!completedStream) {
        const diagnostics = {
          openRouterKeys: openRouterKeys.length,
          geminiKeys: geminiKeys.length,
          openRouterStatus: lastOpenRouterStatus,
          geminiStatus: lastGeminiStatus,
        };
        console.error("AskAI all fallback models failed:", diagnostics, lastErrorMsg);
        if (lastErrorStatus === 401 || lastErrorStatus === 403) {
          return res.status(503).json({
            error: "AskAI service credentials need attention. Please contact the site owner.",
          });
        }
        if (lastErrorStatus === 429) {
          return res.status(429).json({
            error: "All AI models are currently rate-limited. Please try again in a few moments.",
          });
        }
        return res.status(503).json({
          error: "All AI models are temporarily busy right now. Please try again shortly.",
        });
      }
    } catch (err: any) {
      if (err?.name === "AbortError") {
        if (!res.headersSent) {
          return res.status(504).json({ error: "Request timed out. Please try again." });
        }
        return res.end();
      }
      console.error("AskAI Error:", err);
      if (!res.headersSent) {
        return res.status(500).json({ error: "Unable to get a response right now. Please try again." });
      }
      res.write(`data: ${JSON.stringify({ error: "Stream interrupted. Please try again." })}\n\n`);
      return res.end();
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
