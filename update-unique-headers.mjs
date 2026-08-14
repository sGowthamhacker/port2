import fs from 'fs';

// --- DATA.TS (Projects / Repeater) ---
let dataTs = fs.readFileSync('src/data.ts', 'utf-8');

const projectHeaders = {
  "SaaS Hunter": {
    req: `Host: saashunter.ext\nUser-Agent: ChromeExtension/9.0 SaaS-Hunter\nAccept: application/json\nX-Scanner-Mode: OSINT`,
    res: `Server: Clearbit-API-Proxy\nX-Powered-By: JavaScript\nX-Cache: HIT`
  },
  "Campaign Sender": {
    req: `Host: mail.gowtham.dev\nUser-Agent: NodeMailer/6.6 SMTP-Client\nContent-Type: application/json\nX-Campaign-ID: 1042`,
    res: `Server: Postfix/SMTP\nX-Deliverability: High\nX-Spam-Score: 0.1`
  },
  "Account Deletion Bypass": {
    req: `Host: target.app\nUser-Agent: BurpSuite/Professional\nCookie: session_id=admin_bypass\nX-Exploit-Vector: Logic-Flaw`,
    res: `Server: Nginx\nX-Defense-Status: Patched\nX-Bounty-Awarded: true`
  },
  "SOC & VAPT Curriculum": {
    req: `Host: academy.gowtham.dev\nUser-Agent: InfoSec-Academy/1.0 Student\nAccept: application/vnd.curriculum+json\nX-Phase: 1-to-11`,
    res: `Server: Express.js\nX-Knowledge-Transfer: Complete\nCache-Control: max-age=3600`
  },
  "JS Secret Scanner": {
    req: `Host: targets.txt\nUser-Agent: Secret-Scanner/9.0 (Regex-Engine)\nAccept: text/javascript\nX-Crawl-Depth: 3`,
    res: `Server: Wayback-Machine-Node\nX-Secrets-Found: 500+\nX-Powered-By: Chrome-APIs`
  },
  "Web Application": {
    req: `Host: react-app.gowtham.dev\nUser-Agent: Mozilla/5.0 (Web) React-Client\nAccept: application/json\nX-App-Platform: Netlify`,
    res: `Server: Netlify\nX-Powered-By: React\nX-Sync-Status: Real-Time`
  },
  "Real-Time Vehicle Tracking System": {
    req: `Host: tracking.iot.dev\nUser-Agent: Arduino/IoT-Node GPS-GSM/v1.0\nContent-Type: application/json\nX-Coordinates: 11.233,78.866`,
    res: `Server: IoT-Gateway\nX-Latency: 12ms\nX-Device-Status: Online`
  },
  "Online Paper Correction System": {
    req: `Host: ai-eval.gowtham.dev\nUser-Agent: ML-Evaluator/Python-3.9\nAccept: application/json\nX-Model: Auto-Grader`,
    res: `Server: Gunicorn/Flask\nX-Evaluation-Time: 1.2s\nX-Feedback: Generated`
  }
};

for (const [name, headers] of Object.entries(projectHeaders)) {
  // Regex to match the request/response headers for a specific project.
  // The structure is req:`GET /projects/... HTTP/1.1\n<old_req_headers>`, res:`HTTP/1.1 <status>\n<old_res_headers>\n\n<body`
  
  // Update Req
  const reqRegex = new RegExp(`(name:"${name}".+?req:\`[^\n]+\\n)(?:Host:[^\`]+)?(\`, res:\`)`, 's');
  dataTs = dataTs.replace(reqRegex, `$1${headers.req}$2`);
  
  // Update Res
  const resRegex = new RegExp(`(name:"${name}".+?res:\`[^\n]+\\n)(?:Server:[^\\n]+\\nContent-Type:[^\\n]+\\nX-Powered-By:[^\\n]+(?:\\n[^\\n]+)*)?(\\n\\n)`, 's');
  dataTs = dataTs.replace(resRegex, `$1${headers.res}$2`);
}

fs.writeFileSync('src/data.ts', dataTs);


// --- COREPANELS.TSX (Site Map & Proxy) ---
let corePanels = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

const sitemapHeaders = {
  "/about_me/bio": {
    req: `Host: profile.gowtham.dev\nUser-Agent: Talent-Scout/v2.1\nAccept: text/plain\nX-Request-Intent: Hire`,
    res: `Server: Node.js\nContent-Type: text/plain\nX-Status: Open-to-work`
  },
  "/about_me/contact": {
    req: `Host: api.gowtham.dev\nUser-Agent: PostmanRuntime/7.28.4\nAccept: application/json\nX-Action: Message`,
    res: `Server: SendGrid-Proxy\nContent-Type: application/json\nX-Response-Time: 45ms`
  },
  "/services/web_development": {
    req: `Host: web.gowtham.dev\nUser-Agent: React-Client/18.2\nAccept: application/json\nX-Framework: Tailwind`,
    res: `Server: Vercel\nContent-Type: application/json\nX-Powered-By: Next.js`
  },
  "/services/pentesting": {
    req: `Host: target.internal\nUser-Agent: Nmap/7.93\nAccept: application/json\nX-Scanner: Active`,
    res: `Server: Apache\nContent-Type: application/json\nX-WAF: Blocked`
  },
  "/services/security_research": {
    req: `Host: research.gowtham.dev\nUser-Agent: Ffuf/1.5.0\nAccept: application/json\nX-Fuzz-Wordlist: SecLists`,
    res: `Server: nginx\nContent-Type: application/json\nX-Frame-Options: DENY`
  },
  "/achievements/bounties": {
    req: `Host: hackerone.api\nUser-Agent: HackerOne-CLI/2.0\nAccept: application/json\nAuthorization: Bearer H1_TOKEN`,
    res: `Server: Cloudflare\nContent-Type: application/json\nX-Bounty-Paid: True`
  },
  "/achievements/certifications": {
    req: `Host: certs.eccouncil.org\nUser-Agent: Credly-Validator/1.1\nAccept: application/json\nX-Badge: Verified`,
    res: `Server: EC-Council-Portal\nContent-Type: application/json\nX-Verification: Success`
  }
};

for (const [endpoint, headers] of Object.entries(sitemapHeaders)) {
  const reqRegex = new RegExp(`(request: \`[A-Z]+ ${endpoint.replace('/', '\\/')} HTTP/1\\.1\\n)(?:Host:[^\`]+)(\`,)`, 's');
  corePanels = corePanels.replace(reqRegex, `$1${headers.req}$2`);
  
  const resRegex = new RegExp(`(request: \`[A-Z]+ ${endpoint.replace('/', '\\/')} HTTP/1\\.1.+?response: \`[^\n]+\\n)(?:Server:[^\n]+\\nContent-Type:[^\n]+\\nX-Powered-By:[^\n]+(?:\\n[^\\n]+)*)?(\\n\\n)`, 's');
  corePanels = corePanels.replace(resRegex, `$1${headers.res}$2`);
}

// Proxy Contact Form payload
const proxyReq = `Host: contact.gowtham.sec{'\\n'}User-Agent: Secure-Form-Client/v1.0{'\\n'}Content-Type: application/json{'\\n'}X-CSRF-Token: a94a8fe5ccb19ba61c4c08`;
corePanels = corePanels.replace(/Host: target\.gowtham\.sec\{'\\n'\}User-Agent: BugBounty-Hunter\/v2\.4 \(Recon-Mode\)\{'\\n'\}Authorization: Bearer <Gowtham_Access_Token>\{'\\n'\}X-Exploit-Vector: Manual-Testing\{'\\n'\}X-Target-Scope: In-Scope-Assets\{'\\n'\}X-Injection-Attempt: false\{'\\n'\}Accept-Challenge: HackerOne, Bugcrowd/g, proxyReq);

const proxyRes = `Server: Form-Handler/v1.0{'\\n'}Content-Type: application/json{'\\n'}X-Message-Status: Queued`;
corePanels = corePanels.replace(/Server: Gowtham-Security-Gateway\/v1\.0\{'\\n'\}Content-Type: application\/vnd\.portfolio\.hacker\+json\{'\\n'\}X-Powered-By: Curiosity-and-Coffee\{'\\n'\}X-Defense-Status: Patched\{'\\n'\}X-RateLimit-Bypass: Authorized-Researcher/g, proxyRes);

// Raw request payload for the contact form
const contactFormRawReq = `Host: contact.gowtham.sec\\nUser-Agent: Secure-Form-Client/v1.0\\nContent-Type: application/json\\nX-CSRF-Token: a94a8fe5ccb19ba61c4c08`;
corePanels = corePanels.replace(/Host: target\.gowtham\.sec\\nUser-Agent: BugBounty-Hunter\/v2\.4 \(Recon-Mode\)\\nAuthorization: Bearer \[GOWTHAM_ACCESS_TOKEN\]\\nX-Exploit-Vector: Manual-Testing\\nX-Target-Scope: In-Scope-Assets\\nX-Injection-Attempt: false\\nAccept-Challenge: HackerOne, Bugcrowd/g, contactFormRawReq);

fs.writeFileSync('src/panels/CorePanels.tsx', corePanels);


// --- TOOLPANELS.TSX (Decoder) ---
let toolPanels = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf-8');

toolPanels = toolPanels.replace(/Host: target\.gowtham\.sec\\nUser-Agent: BugBounty-Hunter\/v2\.4 \(Recon-Mode\)\\nAuthorization: Bearer \[GOWTHAM_ACCESS_TOKEN\]\\nX-Exploit-Vector: Manual-Testing\\nX-Target-Scope: In-Scope-Assets\\nX-Injection-Attempt: false\\nAccept-Challenge: HackerOne, Bugcrowd/g, `Host: decoder.gowtham.sec\\nUser-Agent: Base64-Toolkit/v3.1\\nAccept: application/json\\nX-Encoding: UTF-8`);
toolPanels = toolPanels.replace(/Server: Gowtham-Security-Gateway\/v1\.0\\nContent-Type: application\/vnd\.portfolio\.hacker\+json\\nX-Powered-By: Curiosity-and-Coffee\\nX-Defense-Status: Patched\\nX-RateLimit-Bypass: Authorized-Researcher/g, `Server: Decoder-API\\nContent-Type: application/json\\nX-Decoding-Time: 12ms`);

fs.writeFileSync('src/panels/ToolPanels.tsx', toolPanels);

console.log("Updated to unique dynamic headers!");
