import fs from 'fs';
let file = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

const proxyReq = `Host: target.gowtham.sec{'\\n'}User-Agent: BugBounty-Hunter/v2.4 (Recon-Mode){'\\n'}Authorization: Bearer <Gowtham_Access_Token>{'\\n'}X-Exploit-Vector: Manual-Testing{'\\n'}X-Target-Scope: In-Scope-Assets{'\\n'}X-Injection-Attempt: false{'\\n'}Accept-Challenge: HackerOne, Bugcrowd`;
file = file.replace(/Host: gowtham\.dev\{'\\n'\}User-Agent: Portfolio\/1\.0\\nAccept: application\/json\\nConnection: close/g, proxyReq);

fs.writeFileSync('src/panels/CorePanels.tsx', file);
