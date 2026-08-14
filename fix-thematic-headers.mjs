import fs from 'fs';

const reqStandard = `Host: target.gowtham.sec\\nUser-Agent: BugBounty-Hunter/v2.4 (Recon-Mode)\\nAuthorization: Bearer <Gowtham_Access_Token>\\nX-Exploit-Vector: Manual-Testing\\nX-Target-Scope: In-Scope-Assets\\nX-Injection-Attempt: false\\nAccept-Challenge: HackerOne, Bugcrowd`;

const resStandard = `Server: Gowtham-Security-Gateway/v1.0\\nContent-Type: application/vnd.portfolio.hacker+json\\nX-Powered-By: Curiosity-and-Coffee\\nX-Defense-Status: Patched\\nX-RateLimit-Bypass: Authorized-Researcher`;

// 1. data.ts
let dataTs = fs.readFileSync('src/data.ts', 'utf-8');
dataTs = dataTs.replace(/Host: gowtham\.dev\\nUser-Agent: Portfolio\/1\.0\\nAccept: application\/json\\nConnection: close/g, reqStandard);
dataTs = dataTs.replace(/Server: nginx\\nContent-Type: application\/json\\nX-Powered-By: Gowtham-Sec/g, resStandard);
fs.writeFileSync('src/data.ts', dataTs);

// 2. ToolPanels.tsx
let toolPanels = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf-8');
toolPanels = toolPanels.replace(/Host: gowtham\.dev\\nUser-Agent: Portfolio\/1\.0\\nAccept: application\/json\\nConnection: close/g, reqStandard);
toolPanels = toolPanels.replace(/Server: nginx\\nContent-Type: application\/json\\nContent-Length: 3412\\nX-Powered-By: Gowtham-Sec\\nConnection: close/g, resStandard);
fs.writeFileSync('src/panels/ToolPanels.tsx', toolPanels);

// 3. CorePanels.tsx
let corePanels = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

// SiteMap req
corePanels = corePanels.replace(/Host: gowtham\.portfolio\\nUser-Agent: Portfolio\/1\.0\\nAccept: application\/json\\nConnection: close/g, reqStandard);

// SiteMap res
corePanels = corePanels.replace(/Content-Type: [^\n]+\\nContent-Length: \d+\\nServer: nginx\\nX-Powered-By: Gowtham-Sec/g, resStandard);

// Contact form req
corePanels = corePanels.replace(/Host: gowtham\.dev\\nUser-Agent: Portfolio\/1\.0\\nAccept: application\/json\\nConnection: close\\nContent-Type: application\/json/g, reqStandard);

// Proxy Req (JSX format)
const proxyReq = `Host: target.gowtham.sec{'\\n'}User-Agent: BugBounty-Hunter/v2.4 (Recon-Mode){'\\n'}Authorization: Bearer <Gowtham_Access_Token>{'\\n'}X-Exploit-Vector: Manual-Testing{'\\n'}X-Target-Scope: In-Scope-Assets{'\\n'}X-Injection-Attempt: false{'\\n'}Accept-Challenge: HackerOne, Bugcrowd`;
corePanels = corePanels.replace(/Host: gowtham\.dev\{'\\n'\}User-Agent: Portfolio\/1\.0\{'\\n'\}Accept: application\/json\{'\\n'\}Connection: close/g, proxyReq);

// Proxy Res (JSX format)
const proxyRes = `Server: Gowtham-Security-Gateway/v1.0{'\\n'}Content-Type: application/vnd.portfolio.hacker+json{'\\n'}X-Powered-By: Curiosity-and-Coffee{'\\n'}X-Defense-Status: Patched{'\\n'}X-RateLimit-Bypass: Authorized-Researcher`;
corePanels = corePanels.replace(/Server: nginx\{'\\n'\}Content-Type: application\/json\{'\\n'\}X-Powered-By: Gowtham-Sec/g, proxyRes);

fs.writeFileSync('src/panels/CorePanels.tsx', corePanels);

console.log("Updated to thematic headers!");
