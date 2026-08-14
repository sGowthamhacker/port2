const fs = require('fs');

let dataTs = fs.readFileSync('src/data.ts', 'utf-8');

function replaceHeaders(fileContent, projectName, reqReplacement, resReplacement) {
  // Find the index of name:"Project Name"
  const idx = fileContent.indexOf(`name:"${projectName}"`);
  if (idx === -1) return fileContent;
  
  // Find req start
  const reqStart = fileContent.indexOf(`req:\`GET `, idx);
  const reqEnd = fileContent.indexOf(`\`, res:\``, reqStart);
  
  // Extract original req
  const origReq = fileContent.substring(reqStart, reqEnd);
  // Get the first line (e.g. req:`GET /projects/saas-hunter HTTP/1.1)
  const firstLineReq = origReq.split('\\n')[0];
  const newReq = firstLineReq + '\\n' + reqReplacement;
  
  // Find res start
  const resStart = fileContent.indexOf(`res:\`HTTP/1.1 `, reqEnd);
  const bodyStart = fileContent.indexOf(`\\n\\n`, resStart);
  
  const origRes = fileContent.substring(resStart, bodyStart);
  const firstLineRes = origRes.split('\\n')[0];
  const newRes = firstLineRes + '\\n' + resReplacement;
  
  fileContent = fileContent.substring(0, reqStart) + newReq + 
                fileContent.substring(reqEnd, resStart) + newRes + 
                fileContent.substring(bodyStart);
  
  return fileContent;
}

dataTs = replaceHeaders(dataTs, "SaaS Hunter", 
  "Host: saashunter.ext\\nUser-Agent: ChromeExtension/9.0 SaaS-Hunter\\nAccept: application/json\\nX-Scanner-Mode: OSINT",
  "Server: Clearbit-API-Proxy\\nX-Powered-By: JavaScript\\nX-Cache: HIT"
);
dataTs = replaceHeaders(dataTs, "Campaign Sender", 
  "Host: mail.gowtham.dev\\nUser-Agent: NodeMailer/6.6 SMTP-Client\\nContent-Type: application/json\\nX-Campaign-ID: 1042",
  "Server: Postfix/SMTP\\nX-Deliverability: High\\nX-Spam-Score: 0.1"
);
dataTs = replaceHeaders(dataTs, "Account Deletion Bypass", 
  "Host: target.app\\nUser-Agent: BurpSuite/Professional\\nCookie: session_id=admin_bypass\\nX-Exploit-Vector: Logic-Flaw",
  "Server: Nginx\\nX-Defense-Status: Patched\\nX-Bounty-Awarded: true"
);
dataTs = replaceHeaders(dataTs, "SOC & VAPT Curriculum", 
  "Host: academy.gowtham.dev\\nUser-Agent: InfoSec-Academy/1.0 Student\\nAccept: application/vnd.curriculum+json\\nX-Phase: 1-to-11",
  "Server: Express.js\\nX-Knowledge-Transfer: Complete\\nCache-Control: max-age=3600"
);
dataTs = replaceHeaders(dataTs, "JS Secret Scanner", 
  "Host: targets.txt\\nUser-Agent: Secret-Scanner/9.0 (Regex-Engine)\\nAccept: text/javascript\\nX-Crawl-Depth: 3",
  "Server: Wayback-Machine-Node\\nX-Secrets-Found: 500+\\nX-Powered-By: Chrome-APIs"
);
dataTs = replaceHeaders(dataTs, "Web Application", 
  "Host: react-app.gowtham.dev\\nUser-Agent: Mozilla/5.0 (Web) React-Client\\nAccept: application/json\\nX-App-Platform: Netlify",
  "Server: Netlify\\nX-Powered-By: React\\nX-Sync-Status: Real-Time"
);
dataTs = replaceHeaders(dataTs, "Real-Time Vehicle Tracking System", 
  "Host: tracking.iot.dev\\nUser-Agent: Arduino/IoT-Node GPS-GSM/v1.0\\nContent-Type: application/json\\nX-Coordinates: 11.233,78.866",
  "Server: IoT-Gateway\\nX-Latency: 12ms\\nX-Device-Status: Online"
);
dataTs = replaceHeaders(dataTs, "Online Paper Correction System", 
  "Host: ai-eval.gowtham.dev\\nUser-Agent: ML-Evaluator/Python-3.9\\nAccept: application/json\\nX-Model: Auto-Grader",
  "Server: Gunicorn/Flask\\nX-Evaluation-Time: 1.2s\\nX-Feedback: Generated"
);

fs.writeFileSync('src/data.ts', dataTs);


// --- COREPANELS.TSX ---
let corePanels = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

function replaceSitemap(fileContent, endpoint, reqReplacement, resReplacement) {
  const idx = fileContent.indexOf(`request: \`GET ${endpoint} HTTP/1.1`);
  if (idx === -1) return fileContent;
  
  const reqStart = idx;
  const reqEnd = fileContent.indexOf(`\`,`, reqStart);
  
  const origReq = fileContent.substring(reqStart, reqEnd);
  const firstLineReq = origReq.split('\\n')[0];
  const newReq = firstLineReq + '\\n' + reqReplacement;
  
  const resStart = fileContent.indexOf(`response: \`HTTP/1.1 `, reqEnd);
  const bodyStart = fileContent.indexOf(`\\n\\n`, resStart);
  
  const origRes = fileContent.substring(resStart, bodyStart);
  const firstLineRes = origRes.split('\\n')[0];
  const newRes = firstLineRes + '\\n' + resReplacement;
  
  fileContent = fileContent.substring(0, reqStart) + newReq + 
                fileContent.substring(reqEnd, resStart) + newRes + 
                fileContent.substring(bodyStart);
  
  return fileContent;
}

corePanels = replaceSitemap(corePanels, "/about_me/bio", 
  "Host: profile.gowtham.dev\\nUser-Agent: Talent-Scout/v2.1\\nAccept: text/plain\\nX-Request-Intent: Hire",
  "Content-Type: text/plain\\nServer: Node.js\\nX-Status: Open-to-work"
);
corePanels = replaceSitemap(corePanels, "/about_me/contact", 
  "Host: api.gowtham.dev\\nUser-Agent: PostmanRuntime/7.28.4\\nAccept: application/json\\nX-Action: Message",
  "Content-Type: application/json\\nServer: SendGrid-Proxy\\nX-Response-Time: 45ms"
);
corePanels = replaceSitemap(corePanels, "/services/web_development", 
  "Host: web.gowtham.dev\\nUser-Agent: React-Client/18.2\\nAccept: application/json\\nX-Framework: Tailwind",
  "Content-Type: application/json\\nServer: Vercel\\nX-Powered-By: Next.js"
);
corePanels = replaceSitemap(corePanels, "/services/pentesting", 
  "Host: target.internal\\nUser-Agent: Nmap/7.93\\nAccept: application/json\\nX-Scanner: Active",
  "Content-Type: application/json\\nServer: Apache\\nX-WAF: Blocked"
);
corePanels = replaceSitemap(corePanels, "/services/security_research", 
  "Host: research.gowtham.dev\\nUser-Agent: Ffuf/1.5.0\\nAccept: application/json\\nX-Fuzz-Wordlist: SecLists",
  "Content-Type: application/json\\nServer: nginx\\nX-Frame-Options: DENY"
);
corePanels = replaceSitemap(corePanels, "/achievements/bounties", 
  "Host: hackerone.api\\nUser-Agent: HackerOne-CLI/2.0\\nAccept: application/json\\nAuthorization: Bearer H1_TOKEN",
  "Content-Type: application/json\\nServer: Cloudflare\\nX-Bounty-Paid: True"
);
corePanels = replaceSitemap(corePanels, "/achievements/certifications", 
  "Host: certs.eccouncil.org\\nUser-Agent: Credly-Validator/1.1\\nAccept: application/json\\nX-Badge: Verified",
  "Content-Type: application/json\\nServer: EC-Council-Portal\\nX-Verification: Success"
);

fs.writeFileSync('src/panels/CorePanels.tsx', corePanels);

console.log("Updated correctly.");
