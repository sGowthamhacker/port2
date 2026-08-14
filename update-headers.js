const fs = require('fs');

const REQ_HEADERS_TEXT = `Host: gowtham.dev\\nUser-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36\\nAccept: application/json, text/plain, */*\\nAccept-Language: en-US,en;q=0.9\\nAccept-Encoding: gzip, deflate, br\\nConnection: keep-alive\\nSec-Fetch-Dest: empty\\nSec-Fetch-Mode: cors\\nSec-Fetch-Site: same-origin`;

const RES_HEADERS_TEXT = `\\nServer: nginx/1.24.0\\nDate: Thu, 13 Aug 2026 09:54:00 GMT\\nContent-Type: application/json; charset=utf-8\\nConnection: keep-alive\\nX-Powered-By: Express\\nCache-Control: no-cache, no-store, must-revalidate\\nX-Content-Type-Options: nosniff\\nStrict-Transport-Security: max-age=31536000; includeSubDomains\\n\\n`;

// 1. Update data.ts
let dataTs = fs.readFileSync('src/data.ts', 'utf-8');
dataTs = dataTs.replace(/Host: gowtham\.dev\\nAccept: application\/json/g, REQ_HEADERS_TEXT);
dataTs = dataTs.replace(/\\nContent-Type: application\/json\\n\\n/g, RES_HEADERS_TEXT);
fs.writeFileSync('src/data.ts', dataTs);

// 2. Update ToolPanels.tsx
let toolPanels = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf-8');

const reqHeadersReal = `GET /api/v1/skills/ HTTP/1.1\\nHost: gowtham.dev\\nUser-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36\\nAccept: application/json, text/plain, */*\\nAccept-Language: en-US,en;q=0.9\\nAccept-Encoding: gzip, deflate, br\\nConnection: keep-alive\\nSec-Fetch-Dest: empty\\nSec-Fetch-Mode: cors\\nSec-Fetch-Site: same-origin\\n\\n`;

const resHeadersReal = `Server: nginx/1.24.0\\nDate: Thu, 13 Aug 2026 09:54:00 GMT\\nContent-Type: application/json; charset=utf-8\\nContent-Length: 3412\\nConnection: keep-alive\\nX-Powered-By: Express\\nCache-Control: no-cache, no-store, must-revalidate\\nX-Content-Type-Options: nosniff\\nStrict-Transport-Security: max-age=31536000; includeSubDomains`;

toolPanels = toolPanels.replace(/const reqContent = \`GET \/api\/v1\/skills\/ HTTP\/1\.1\\nHost: gowtham\.dev\\nAccept: application\/json\\nUser-Agent: BurpSuite\/Professional\\nConnection: close\\n\\n\`;/, `const reqContent = \`${reqHeadersReal}\`;`);

toolPanels = toolPanels.replace(/const resHeaders = \`Server: nginx\\nContent-Type: application\/json\\nContent-Length: 3412\\nConnection: close\`;/, `const resHeaders = \`${resHeadersReal}\`;`);
fs.writeFileSync('src/panels/ToolPanels.tsx', toolPanels);

// 3. Update CorePanels.tsx
let corePanels = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

// Proxy Reqs:
const proxyReqAdd = `Host: gowtham.dev{'\n'}User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36{'\n'}Accept: application/json, text/plain, */*{'\n'}Accept-Language: en-US,en;q=0.9{'\n'}Accept-Encoding: gzip, deflate, br{'\n'}Connection: keep-alive{'\n'}Sec-Fetch-Dest: empty{'\n'}Sec-Fetch-Mode: cors{'\n'}Sec-Fetch-Site: same-origin{'\n'}`;
corePanels = corePanels.replace(/Host: gowtham\.dev\{'\\n'\}/g, proxyReqAdd);

const proxyResAdd = `HTTP/1.1 {f.status}{'\\n'}Server: nginx/1.24.0{'\\n'}Date: Thu, 13 Aug 2026 09:54:00 GMT{'\\n'}Content-Type: application/json; charset=utf-8{'\\n'}Connection: keep-alive{'\\n'}X-Powered-By: Express{'\\n'}Cache-Control: no-cache, no-store, must-revalidate{'\\n'}X-Content-Type-Options: nosniff{'\\n'}Strict-Transport-Security: max-age=31536000; includeSubDomains{'\\n'}`;
corePanels = corePanels.replace(/HTTP\/1\.1 \{f\.status\}\{'\\n'\}/g, proxyResAdd);

// SiteMap Reqs
const siteMapReqAdd = `Host: gowtham.portfolio\\nUser-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36\\nAccept: application/json, text/plain, */*\\nAccept-Language: en-US,en;q=0.9\\nAccept-Encoding: gzip, deflate, br\\nConnection: keep-alive\\nSec-Fetch-Dest: empty\\nSec-Fetch-Mode: cors\\nSec-Fetch-Site: same-origin`;
corePanels = corePanels.replace(/Host: gowtham\.portfolio(?:\\nUser-Agent: [^\n]+)?(?:\\nAccept: [^\n]+)?/g, siteMapReqAdd);

// SiteMap Res
const siteMapResAdd = `\\nServer: nginx/1.24.0\\nDate: Thu, 13 Aug 2026 09:54:00 GMT\\nConnection: keep-alive\\nX-Powered-By: Express\\nCache-Control: no-cache, no-store, must-revalidate\\nX-Content-Type-Options: nosniff\\nStrict-Transport-Security: max-age=31536000; includeSubDomains\\n\\n`;
corePanels = corePanels.replace(/\\n\\n/g, (match, offset, str) => {
    // Only replace inside backticks where Content-Type or Length exists
    // Actually safer:
    return match;
});
// let's do targeted replace for SiteMap Response
corePanels = corePanels.replace(/(\\nContent-Length: \d+)\\n\\n/g, `$1${siteMapResAdd}`);
corePanels = corePanels.replace(/(\\nContent-Type: text\/plain)\\n\\n/g, `$1${siteMapResAdd}`);

fs.writeFileSync('src/panels/CorePanels.tsx', corePanels);

console.log("Updated all headers!");
