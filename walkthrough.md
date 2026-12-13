# Security Summary

**Reviewed Areas**: Backend APIs (`server.ts`, `api/*`, `lib/*`), Client Views (`src/*`), Database Schema & RLS (`supabase-schema.sql`), Build & Environment Config
**Issues Resolved**: 14

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Leftover Credential & API Hint Scripts | `fix_smtp_env.cjs`, `fix_supabase_env.cjs`, `openapi.json` | 1 | Deleted scratch files had contained a plaintext Gmail App Password, a hardcoded Supabase anon token, and internal `service_role` notes. | High | Needs Follow-Up | Deleted `fix_smtp_env.cjs`, `fix_supabase_env.cjs`, and `openapi.json` from the repository; **revoke and regenerate the Gmail App Password** for `securityresearchers.in@gmail.com` in Google Account settings. |
| Public Key-Count & Status Diagnostics | `api/ask-ai.ts`, `server.ts` | 428, 1370 | Unauthenticated `POST /api/ask-ai` failure responses included a `diagnostics` payload revealing configured API key counts (`openRouterKeys`, `geminiKeys`) and upstream status codes. | Medium | Fixed | Removed `diagnostics` from all public HTTP responses (`429`, `503`) while keeping detailed logging strictly in server logs (`console.error`). |
| Raw Database Error Disclosure | `api/admin.ts`, `server.ts` | 186, 238, 325 | Admin endpoints and `/api/ping-db` forwarded raw Supabase HTTP error bodies (`errText`) and exception strings directly to clients on failure. | Medium | Fixed | Logged detailed database status codes and bodies strictly on the server and returned generic error messages to callers. |
| Unvalidated Certificate & Avatar Image URLs | `src/panels/ToolPanels.tsx`, `src/panels/MiscPanels.tsx` | 798, 704, 894 | Certificate thumbnail badges and blog author avatars rendered `imageUrl` and `avatarUrl` without URL scheme validation. | Medium | Fixed | Enforced `getSafeMediaUrl` before rendering certificate thumbnails or blog author avatars, rejecting unsafe schemes such as `javascript:` or non-image `data:` payloads. |
| Unencoded `mailto:` Email Links | `src/panels/AdminPanel.tsx`, `src/panels/CorePanels.tsx` | 1820, 1908, 248, 1685 | Contact inbox `mailto:` reply links and profile email links interpolated email strings without URI encoding. | Low | Fixed | Wrapped dynamic email values with `encodeURIComponent(...)` inside `mailto:` `href` attributes to prevent query-parameter injection. |
| Hardcoded Admin Passphrase | `src/panels/AdminPanel.tsx` | — | A fallback admin passphrase literal (`gowthamsech1`) was previously embedded directly in client-side code. | High | Fixed | Removed all hardcoded passphrases; login verifies server-side against `ADMIN_PASSCODE` or a one-time server-claimed scrypt hash. |
| Client-Side Auth & Plaintext DB Secrets | `src/panels/AdminPanel.tsx`, `supabase-schema.sql` | — | The browser previously queried `admin_auth` directly using the anon key and seeded plaintext passwords. | High | Fixed | Removed client access to `admin_auth`, moved credential checks server-side using `scrypt`, and removed all public policies on `admin_auth`. |
| Unauthenticated Portfolio Writes & Resets | `src/context/DataContext.tsx`, `supabase-schema.sql` | 37 | Visitors could previously overwrite or wipe row `id=1` via permissive `portfolio` RLS. | High | Fixed | Restricted `portfolio` RLS to `SELECT` only (`id IN (1, 999)`) and routed updates/resets through Bearer-authenticated backend routes. |
| Exposed Contact PII & Unauthenticated Deletes | `src/panels/AdminPanel.tsx`, `supabase-schema.sql` | 41 | Visitor contact submissions were previously readable and deletable via the Supabase anon key. | High | Fixed | Locked `contacts` RLS to deny all public access; contact submissions go through `POST /api/contact` and inbox reads/deletes require an authenticated admin session. |
| Unauthenticated Visit Counter Tampering | `src/components/Layout.tsx` | — | The browser previously patched `portfolio` row `999` directly with the public anon key. | Medium | Fixed | Replaced direct browser writes with `POST /api/visit`, which increments the counter server-side with rate limiting. |
| Unsafe HTML Rendering in Experience Details | `src/panels/MiscPanels.tsx` | — | Experience detail text previously used `dangerouslySetInnerHTML`, allowing injected markup to execute. | High | Fixed | Replaced with `ReactMarkdown` (without `rehype-raw`), rendering text safely without executing raw HTML tags. |
| Unsafe URL & Media URI Handling | `src/utils/url.ts`, `src/components/DocumentViewer.tsx` | 1, 16 | Project iframes, resume viewers, Google Drive embeds, and social links accepted unvalidated URLs. | Medium | Fixed | Added `getSafeHttpUrl`, `getSafeMediaUrl`, and `getSafeGoogleDrivePreviewUrl` to allow only `http:`/`https:` links and safe `image/*` or `application/pdf` base64 URIs. |
| HTML & Header Injection in Email Alerts | `server.ts`, `api/contact.ts` | 773, 50 | Unescaped visitor `name`, `email`, and `message` values were interpolated directly into notification email HTML and headers. | Medium | Fixed | Enforced strict email/length validation, CR/LF control character stripping on headers, HTML entity escaping in templates, and IP rate limiting. |
| Wildcard CORS & Outdated Runtime Packages | `api/contact.ts`, `package.json` | 6 | `api/contact` allowed wildcard CORS, and runtime packages had known advisories. | High | Fixed | Scoped CORS to configured `APP_URL`, upgraded runtime `express`, `vite`, and `nodemailer` (remaining `npm audit` items are strictly in Vercel CLI/build `devDependencies`). |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & Key Boundaries | `.env.example`, `.gitignore`, `server.ts` | Private keys (`SUPABASE_SERVICE_ROLE_KEY`, `SMTP_PASS`, `OPENROUTER_API_KEYS`, `GEMINI_API_KEY`, `ADMIN_PASSCODE`, `ADMIN_SESSION_SECRET`) have no `VITE_` prefix, `.env*` is gitignored, and zero secret values remain in repository files. |
| Admin Authentication, CAPTCHA & Sessions | `lib/adminSessionStore.ts`, `lib/adminCaptcha.ts`, `api/admin.ts`, `server.ts` | Login and initial setup require solving an HMAC-signed SVG CAPTCHA challenge (5-min TTL, single-use replay protection). Verified sessions last 30 minutes (`ADMIN_SESSION_TTL_MS`), re-prompt automatically upon expiry, and revoke server-side on Lock Panel via `POST /api/admin/logout`. |
| Locked Research Writeup Privacy | `lib/askAiWorkflow.ts` | `sanitizePortfolioForWorkflow` strips `summary` details whenever a finding has `locked !== false`, ensuring AskAI never reveals private writeups before public unlock. |
| Database Access Control & Private Rows | `supabase-schema.sql`, `lib/adminSessionStore.ts`, `lib/contactReplyStore.ts` | Public `SELECT` on `portfolio` is strictly scoped to `id IN (1, 999)`, keeping private rows (`997` revoked session tokens, `998` AI reply history) and tables (`contacts`, `admin_auth`) inaccessible to the browser anon key. |
| Safe Rendering & URLs | `src/utils/url.ts`, `src/panels/*.tsx` | `ReactMarkdown` runs without `rehype-raw`, dynamic `href`/`src` links pass `getSafeHttpUrl`/`getSafeMediaUrl`, and `mailto:` targets use `encodeURIComponent`. |

---

## PoC Verification

### 1. AskAI Key-Inventory & Upstream Diagnostic Leakage
#### Summary
| Field | Value |
|---|---|
| Issue Type | Information Exposure Through Error Response |
| Impact | Medium |
| Affected File | `api/ask-ai.ts:427`, `server.ts:1369` |
| Test Scenario | Trigger all AskAI fallback providers to fail (e.g., upstream 429 or missing/invalid provider credentials) via `POST /api/ask-ai` |

#### How It Was Fixed
Removed the `diagnostics` object (`openRouterKeys`, `geminiKeys`, `openRouterStatus`, `geminiStatus`) from all `429` and `503` JSON responses returned to visitors, logging it solely on the server via `console.error`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Caller sends `POST /api/ask-ai` when upstream models are rate-limited or misconfigured | Fallback loop finishes with `completedStream === false` |
| 2 | Server calls `console.error("AskAI all fallback models failed:", diagnostics, lastErrorMsg)` | Full key counts and status codes remain in private server logs |
| 3 | Response builder sends only `{ error: "All AI models are temporarily busy right now. Please try again shortly." }` (`api/ask-ai.ts:437`, `server.ts:1384`) | **No key counts or internal statuses exposed** |

#### Conclusion
**Fix Verified** - Visitors receive clean retry messaging with zero disclosure of server API key inventory.

---

### 2. Raw Database Error Leakage on Admin & Ping Endpoints
#### Summary
| Field | Value |
|---|---|
| Issue Type | Internal Error Message Exposure |
| Impact | Medium |
| Affected File | `api/admin.ts:187`, `api/admin.ts:402`, `server.ts:325`, `server.ts:648` |
| Test Scenario | Force a database write/read failure on `PUT /api/admin/portfolio`, `GET /api/admin/contacts`, or `GET /api/ping-db` |

#### How It Was Fixed
Logged PostgREST status codes and response bodies via `console.error` on the server and returned static generic failure strings (`"Failed to save portfolio."`, `"Failed to load contacts."`, `"Failed to delete contact."`, `"Failed to ping database."`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Supabase REST returns non-2xx response (e.g., `400`/`500` with PostgREST schema error text) | Server logs `errText` internally via `console.error` |
| 2 | Handler throws static error string instead of interpolating `errText` | `catch` block returns fixed HTTP `500` JSON error (`api/admin.ts:403`, `server.ts:649`) |
| 3 | Client receives generic message without table names, column details, or upstream payloads | **Blocked Safely** |

#### Conclusion
**Fix Verified** - Database schema and internal PostgREST error payloads cannot leak in HTTP responses.

---

### 3. Unvalidated Certificate & Avatar Media URLs + `mailto:` Links
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Dynamic Media Source & Unencoded Link |
| Impact | Medium |
| Affected File | `src/panels/ToolPanels.tsx:798`, `src/panels/MiscPanels.tsx:703`, `src/panels/AdminPanel.tsx:1820` |
| Test Scenario | Supply `c.imageUrl = "javascript:alert(1)"`, `avatarUrl = "data:text/html,<script>..."`, or special query characters in `current.email` |

#### How It Was Fixed
Routed `c.imageUrl` in `ToolPanels.tsx` and `dashboardInfo.avatarUrl` in `MiscPanels.tsx` through `getSafeMediaUrl(...)`, and wrapped dynamic `mailto:` values in `encodeURIComponent(...)`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `c.imageUrl` or `avatarUrl` receives a non-HTTP/non-image-base64 URI | `getSafeMediaUrl` checks scheme against `https:`/`http:`/`/assets/...`/`data:image/(png|jpeg|jpg|gif|webp);base64,` |
| 2 | Validation returns `null`; thumbnail button / `<img>` is skipped and fallback initial renders | **Blocked Safely** |
| 3 | `mailto:` links encode `email` via `encodeURIComponent(email)` (`AdminPanel.tsx:1820`, `CorePanels.tsx:248`) | Extra `?subject=` / `&cc=` injection prevented |

#### Conclusion
**Fix Verified** - Unsafe media URIs are suppressed before DOM insertion and email links are properly encoded.

---

### 4. Hardcoded Passphrase & Client-Side Admin Bypass
#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Authentication & Client-Side Gate |
| Impact | High |
| Affected File | `src/panels/AdminPanel.tsx`, `api/admin.ts:355`, `server.ts` |
| Test Scenario | Attempt `PUT /api/admin/portfolio` without Bearer token or replay a locked session token after Lock Panel or 30-minute expiry |

#### How It Was Fixed
All authentication uses CAPTCHA-protected server endpoints, scrypt passphrase hashing, and 30-minute HMAC Bearer tokens with server-side JTI revocation persisted in Supabase row `997`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Attacker sends `PUT /api/admin/portfolio` with missing, expired (>30 min), or locked token | `verifyAdminToken` checks HMAC-SHA256 signature, `exp > Date.now()`, and `isJtiRevoked(jti)` |
| 2 | Missing/invalid/revoked token fails verification | Middleware returns HTTP `401 Unauthorized` before accessing portfolio or inbox data |
| 3 | Protected mutation or contact read does not execute | **Blocked Safely** |

#### Conclusion
**Fix Verified** - Locked, expired, or forged tokens cannot bypass admin controls or read visitor messages.

---

### 5. Unauthenticated Contact PII Read & Deletion
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Access Control on PII Table |
| Impact | High |
| Affected File | `supabase-schema.sql:41`, `api/admin.ts:407`, `server.ts:703` |
| Test Scenario | Call `GET /api/admin/contacts` or `DELETE /api/admin/contacts/<id>` without a valid admin token, or query `contacts` with the Supabase anon key |

#### How It Was Fixed
Removed all public RLS policies on `contacts` and moved inbox reads and deletions behind server-side admin verification using `SUPABASE_SERVICE_ROLE_KEY`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated caller requests `GET /api/admin/contacts` | `verifyAdminToken` rejects the request with HTTP `401` |
| 2 | Direct Supabase REST request with public `anon` key hits `contacts` RLS | Zero permissive policies exist for `anon` role (`supabase-schema.sql`) |
| 3 | Request returns empty / permission denied | **Blocked Safely** |

#### Conclusion
**Fix Verified** - Visitor contact PII cannot be accessed or deleted without a verified server-side admin session.
