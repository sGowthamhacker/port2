import fs from 'fs';

let file = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

file = file.replace(/const activity = \[.*?\];/s, `const activity = [
  { time: "00:00", action: "[Action]", target: "[Target/Project]", type: "bug" },
  { time: "00:00", action: "[Action]", target: "[Target/Project]", type: "deploy" }
];`);

file = file.replace(/const sitemap = \[.*?\];/s, `const sitemap = [
  {
    path: "/about_me/bio",
    method: "GET",
    status: 200,
    size: "1.2kb",
    request: \`GET /about_me/bio HTTP/1.1\\nHost: profile.your-domain.com\\nUser-Agent: Talent-Scout/v2.1\\nAccept: text/plain\\nX-Request-Intent: Hire\`,
    response: \`HTTP/1.1 200 OK\\nContent-Type: text/plain\\nServer: Node.js\\nX-Status: Open-to-work\\n\\n[Your full bio goes here. Replace this with a description of who you are and what you do.]\`
  },
  {
    path: "/about_me/contact",
    method: "GET",
    status: 202,
    size: "340b",
    request: \`GET /about_me/contact HTTP/1.1\\nHost: api.your-domain.com\\nUser-Agent: PostmanRuntime/7.28.4\\nAccept: application/json\\nX-Action: Message\`,
    response: \`HTTP/1.1 202 Accepted\\nContent-Type: application/json\\nServer: SendGrid-Proxy\\nX-Response-Time: 45ms\\n\\n{\\n  "location": "[Your City, Country]",\\n  "status": "[Your Current Status]",\\n  "availability": "[Your Availability]"\\n}\`
  },
  {
    path: "/services/service_1",
    method: "GET",
    status: 201,
    size: "450b",
    request: \`GET /services/service_1 HTTP/1.1\\nHost: web.your-domain.com\\nUser-Agent: React-Client/18.2\\nAccept: application/json\\nX-Framework: Tailwind\`,
    response: \`HTTP/1.1 201 Created\\nContent-Type: application/json\\nServer: Vercel\\nX-Powered-By: Next.js\\n\\n{\\n  "service": "[Service Name]",\\n  "description": "[Service Description]"\\n}\`
  }
];`);

file = file.replace(/const vulns = \[.*?\];/s, `const vulns = [
  { id: "VULN-001", name: "[Vulnerability Name / Type]", sev: "High", target: "[target.com]", status: "200 Patched", date: "YYYY-MM-DD", url: "#", method: "POST" },
  { id: "VULN-002", name: "[Vulnerability Name / Type]", sev: "Medium", target: "[target.com]", status: "403 Forbidden", date: "YYYY-MM-DD", url: "#", method: "GET" }
];`);

// Fix specific text in CorePanels
file = file.replace(/I'm Gowtham S[^<]+/g, "[Your Bio Here]");
file = file.replace(/gowtham\.dev/g, 'your-domain.com');

fs.writeFileSync('src/panels/CorePanels.tsx', file);
console.log("Wiped CorePanels.tsx");
