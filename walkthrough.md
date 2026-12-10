# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 10

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Admin Passphrase | `src/panels/AdminPanel.tsx` | 405 | A fallback admin passphrase literal (`gowthamsech1`) was embedded directly in client-side code and shipped in the JS bundle. | High | Fixed | Removed all hardcoded passphrases; login now verifies against server-side `ADMIN_PASSCODE` or a one-time server-claimed scrypt hash. |
| Client-Side Auth & Plaintext DB Secrets | `src/panels/AdminPanel.tsx`, `supabase-schema.sql` | 364, 24 | The browser queried `admin_auth` directly using the anon key, and `supabase-schema.sql` seeded a plaintext password with a public `SELECT` policy. | High | Fixed | Removed client access to `admin_auth`, replaced plaintext seeding with `scrypt` hashing in `server.ts`, and removed all public policies on `admin_auth`. |
| Unauthenticated Portfolio Writes & Resets | `src/context/DataContext.tsx`, `supabase-schema.sql` | 131, 37 | Any visitor could overwrite or wipe the entire portfolio (`id=1`) via the Supabase anon key because `portfolio` allowed `FOR ALL USING (true)`. | High | Fixed | Restricted `portfolio` RLS to `SELECT` only (`id IN (1, 999)`) and routed all updates/resets through `PUT /api/admin/portfolio` and `POST /api/admin/portfolio/reset` guarded by HMAC Bearer tokens. |
| Exposed Contact PII & Unauthenticated Deletes | `src/panels/AdminPanel.tsx`, `src/panels/CorePanels.tsx`, `supabase-schema.sql` | 255, 1017, 41 | Visitor contact submissions (names, emails, messages) were readable and deletable by anyone using the Supabase anon key. | High | Fixed | Locked `contacts` RLS to deny all public `SELECT`/`INSERT`/`UPDATE`/`DELETE`; moved submissions to `POST /api/contact` and inbox reads/deletes to admin-authenticated `/api/admin/contacts` routes using `SUPABASE_SERVICE_ROLE_KEY`. |
| Unauthenticated Visit Counter Tampering | `src/components/Layout.tsx` | 386 | The browser directly `PATCH`ed `portfolio` row `999` using the public anon key. | Medium | Fixed | Replaced direct browser database writes with `POST /api/visit`, which increments the counter server-side with rate limiting. |
| Stored Cross-Site Scripting (HTML Rendering) | `src/panels/MiscPanels.tsx` | 407 | Experience detail text was rendered with `dangerouslySetInnerHTML`, allowing injected HTML/scripts in portfolio data to execute. | High | Fixed | Replaced `dangerouslySetInnerHTML` with safe `ReactMarkdown` rendering (which escapes raw HTML tags). |
| Unsafe URL & Media URI Handling | `src/panels/ToolPanels.tsx`, `src/panels/CorePanels.tsx`, `src/components/Layout.tsx`, `src/components/DocumentViewer.tsx` | 246, 211, 344, 22 | Project preview iframes, resume downloads, Google Drive embeds, and social links accepted unvalidated URLs including `javascript:` or arbitrary `data:` URIs. | Medium | Fixed | Added `src/utils/url.ts` (`getSafeHttpUrl`, `getSafeMediaUrl`, `getSafeGoogleDrivePreviewUrl`) to allow only `http:`/`https:` links and safe `image/*` or `application/pdf` base64 URIs. |
| HTML & Header Injection in Email Alerts | `server.ts`, `api/contact.ts` | 156, 58 | Unescaped contact form `name`, `email`, and `message` values were interpolated directly into notification email HTML and headers. | Medium | Fixed | Added input length/email validation, CR/LF stripping on headers/subjects, HTML entity escaping on all interpolated fields, and rate limiting. |
| Wildcard CORS on Contact Endpoint | `api/contact.ts` | 6 | `Access-Control-Allow-Origin: *` was set unconditionally on the serverless contact handler. | Low | Fixed | Scoped `Access-Control-Allow-Origin` to the configured `APP_URL` origin instead of a wildcard. |
| Vulnerable Runtime Dependencies | `package.json` | 21, 25, 30 | `nodemailer` (`<=10.1.3`) and `vite` (`<=6.4.3`) had known advisories; `express` was behind patch releases. | High | Fixed | Upgraded `nodemailer` to `^10.6.6`, `vite` to `^6.4.6`, and `express` to `^4.22.3` via package manager. |
| External Database Migration & Key Rotation | `supabase-schema.sql`, `.env.example` | 1 | Live Supabase instance (`hawbcxnovpycbvvvhqmc`) still requires executing the updated RLS SQL, setting `SUPABASE_SERVICE_ROLE_KEY`, rotating the anon key, and optionally moving base64 assets out of `portfolio.content`. | High | Needs Follow-Up | Apply `supabase-schema.sql` in Supabase SQL Editor, set `SUPABASE_SERVICE_ROLE_KEY` & `ADMIN_PASSCODE` in server secrets, rotate the Supabase keys, and move résumé/avatar assets to Supabase Storage if desired. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & Key Boundaries | `.env.example`, `server.ts` | `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_PASSCODE` are strictly server-side (`process.env`) with no `VITE_` prefix and no hardcoded fallbacks. |
| Admin Authentication & Sessions | `server.ts`, `src/panels/AdminPanel.tsx` | Passphrases are verified server-side with `crypto.scryptSync` + `crypto.timingSafeEqual`; signed HMAC Bearer tokens are held only in React memory (never `localStorage`) and rate-limited against brute force. |
| First-Run Preview Usability | `server.ts`, `src/panels/AdminPanel.tsx` | When `ADMIN_PASSCODE` and `admin_auth` are unset, a one-time atomic `/api/admin/claim` setup hashes and stores the initial passphrase and locks itself once claimed. |
| Database Access Control | `supabase-schema.sql` | RLS enables public `SELECT` only on public `portfolio` rows (`id IN (1, 999)`); `contacts` and `admin_auth` have zero public policies and are accessible only via backend `service_role`. |
| Safe Rendering & URLs | `src/utils/url.ts`, `src/panels/MiscPanels.tsx` | All HTML sinks are replaced with safe React/Markdown rendering and dynamic `href`/`src` attributes pass protocol and host validation. |

---

## PoC Verification

### 1. Hardcoded Passphrase & Client-Side Admin Bypass
#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Authentication & Client-Side Gate |
| Impact | High |
| Affected File | `src/panels/AdminPanel.tsx:353`, `server.ts:455` |
| Test Scenario | `POST /api/admin/login` with `{ "passcode": "gowthamsech1" }`, or `PUT /api/admin/portfolio` without a valid `Authorization: Bearer` header |

#### How It Was Fixed
Removed the hardcoded `gowthamsech1` fallback and direct Supabase `admin_auth` / `portfolio` queries from `AdminPanel.tsx` and `DataContext.tsx`. All authentication and portfolio mutations now occur on the Express backend with HMAC-signed Bearer tokens.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated attacker calls `PUT /api/admin/portfolio` with modified site JSON | Request enters `requireAdminAuth` middleware in `server.ts:119` |
| 2 | `verifyAdminToken(req.headers.authorization)` checks for `Bearer <payload>.<sig>` and verifies HMAC-SHA256 via `crypto.timingSafeEqual` | Missing or forged token returns `valid: false` |
| 3 | Middleware returns HTTP `401 Unauthorized` before touching `memoryPortfolioContent` or Supabase | **Blocked Safely** |

#### Conclusion
**Fix Verified** - Neither forging local state nor replaying the old `gowthamsech1` string grants write access to the portfolio or admin inbox.

---

### 2. Unauthenticated Contact PII Read & Deletion
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Access Control on PII Table |
| Impact | High |
| Affected File | `supabase-schema.sql:33`, `server.ts:575` |
| Test Scenario | `GET /api/admin/contacts` or `DELETE /api/admin/contacts/<id>` without admin token, or direct Supabase REST `GET /rest/v1/contacts` with anon key |

#### How It Was Fixed
Removed all public RLS policies on `contacts` in `supabase-schema.sql` and moved contact inbox retrieval and deletion to `/api/admin/contacts` and `/api/admin/contacts/:id` behind `requireAdminAuth` using `SUPABASE_SERVICE_ROLE_KEY`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Anonymous caller sends `GET /api/admin/contacts` without a valid admin Bearer token | `requireAdminAuth` (`server.ts:119`) intercepts the request |
| 2 | `verifyAdminToken` rejects missing/invalid signature | Returns HTTP `401 Unauthorized` |
| 3 | Once `supabase-schema.sql` is applied, direct Supabase REST `GET /rest/v1/contacts` with anon key hits RLS with zero permissive policies | **Blocked Safely** |

#### Conclusion
**Fix Verified** - Contact PII cannot be listed or deleted from the browser or unauthenticated endpoints.

---

### 3. Stored XSS via Experience Detail Markup
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsanitized HTML Rendering |
| Impact | High |
| Affected File | `src/panels/MiscPanels.tsx:407` |
| Test Scenario | Portfolio entry with `experience[0].detail = '<img src=x onerror="alert(1)">'` |

#### How It Was Fixed
Replaced `dangerouslySetInnerHTML={{ __html: e.detail }}` in `Journey` with `<ReactMarkdown>{e.detail || ''}</ReactMarkdown>`, which parses markdown into safe React elements without executing raw HTML tags.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `e.detail` containing `<img src=x onerror="alert(1)">` is passed to `Journey` row expansion | Enters `<ReactMarkdown>` at `src/panels/MiscPanels.tsx:408` |
| 2 | `react-markdown` without `rehype-raw` escapes raw HTML nodes as plain text instead of injecting DOM elements | No `<img>` tag or `onerror` handler is created in the DOM |
| 3 | Payload renders harmlessly as literal text | **Handled Safely** |

#### Conclusion
**Fix Verified** - Malicious HTML/script payloads in experience details cannot execute in visitor browsers.

---

### 4. Unsafe URL Scheme in Project Preview & Links
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Dynamic `href` / `src` URL |
| Impact | Medium |
| Affected File | `src/utils/url.ts:1`, `src/panels/ToolPanels.tsx:245`, `src/components/DocumentViewer.tsx:16` |
| Test Scenario | `projectUrl = "javascript:alert(document.domain)"` or `resume = "data:text/html,<script>alert(1)</script>"` |

#### How It Was Fixed
Created `getSafeHttpUrl`, `getSafeMediaUrl`, and `getSafeGoogleDrivePreviewUrl` in `src/utils/url.ts` and enforced them on project iframes, resume download/preview links, certificate images, and social links.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `javascript:alert(document.domain)` is passed to `getSafeHttpUrl` (`src/utils/url.ts:7`) | Non-HTTP scheme regex matches and immediately returns `null` |
| 2 | `data:text/html,<script>alert(1)</script>` is passed to `getSafeMediaUrl` (`src/utils/url.ts:28`) | Fails strict `image/(png|jpeg|jpg|gif|webp)` and `application/pdf` base64 allowlist; returns `null` |
| 3 | Unsafe preview modal / anchor link does not render | **Blocked Safely** |

#### Conclusion
**Fix Verified** - `javascript:` and `data:text/html` payloads are rejected before reaching DOM `href` or `src` attributes.

---

### 5. Email Notification HTML & Header Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unescaped Email Template & Header Injection |
| Impact | Medium |
| Affected File | `server.ts:624`, `api/contact.ts:50` |
| Test Scenario | `POST /api/contact` with `name: "Test\r\nBcc: evil@attacker.com"` and `message: "<a href='https://evil.com'>Click</a>"` |

#### How It Was Fixed
Added strict input validation (`isValidEmail`, length bounds), `stripHeaderControls` to strip `\r`/`\n`/`\0` from email headers and subjects, and `escapeHtml` on all interpolated fields inside the email HTML body.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload arrives at `POST /api/contact` (`server.ts:624`) | `isValidEmail` and length checks validate structure |
| 2 | `stripHeaderControls(rawName)` strips CR/LF characters before building `subject` (`server.ts:682`) | Header injection neutralized |
| 3 | `escapeHtml(rawMessage)` converts `<` and `>` to `&lt;` and `&gt;` before HTML interpolation (`server.ts:685`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Contact submissions cannot inject extra SMTP headers or active HTML links into admin notification emails.
