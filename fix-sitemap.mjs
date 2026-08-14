import fs from 'fs';
let code = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

const sitemapCode = `const siteMapData: Record<string, TreePath> = {
  'about_me': {
    id: 'about_me',
    label: '/about_me',
    endpoints: [
      {
        id: 'bio',
        method: 'GET',
        url: '/about_me/bio',
        status: "200 OK",
        length: 382,
        mime: 'text/plain',
        request: \`GET /about_me/bio HTTP/1.1\\nHost: profile.your-domain.com\\nUser-Agent: Talent-Scout/v2.1\\nAccept: text/plain\\nX-Request-Intent: Hire\`,
        response: \`HTTP/1.1 200 OK\\nContent-Type: text/plain\\nServer: Node.js\\nX-Status: Open-to-work\\n\\n[Your Bio Here]\`
      },
      {
        id: 'contact',
        method: 'GET',
        url: '/about_me/contact',
        status: "202 Accepted",
        length: 340,
        mime: 'application/json',
        request: \`GET /about_me/contact HTTP/1.1\\nHost: api.your-domain.com\\nUser-Agent: PostmanRuntime/7.28.4\\nAccept: application/json\\nX-Action: Message\`,
        response: \`HTTP/1.1 202 Accepted\\nContent-Type: application/json\\nServer: SendGrid-Proxy\\nX-Response-Time: 45ms\\n\\n{\\n  "location": "[Your City, Country]",\\n  "status": "[Your Current Status]",\\n  "availability": "[Your Availability]"\\n}\`
      }
    ]
  },
  'services': {
    id: 'services',
    label: '/services',
    endpoints: [
      {
        id: 'service_1',
        method: 'GET',
        url: '/services/service_1',
        status: "201 Created",
        length: 450,
        mime: 'application/json',
        request: \`GET /services/service_1 HTTP/1.1\\nHost: web.your-domain.com\\nUser-Agent: React-Client/18.2\\nAccept: application/json\\nX-Framework: Tailwind\`,
        response: \`HTTP/1.1 201 Created\\nContent-Type: application/json\\nServer: Vercel\\nX-Powered-By: Next.js\\n\\n{\\n  "service": "[Service Name]",\\n  "description": "[Service Description]"\\n}\`
      }
    ]
  }
};`;

code = code.replace(sitemapCode, "");

const aboutStart = `export function About() {
  const { data: { aboutInfo, achievements } } = useData();`;

const newAboutStart = `export function About() {
  const { data: { aboutInfo, achievements } } = useData();
  
  const siteMapData: Record<string, TreePath> = {
    'about_me': {
      id: 'about_me',
      label: '/about_me',
      endpoints: [
        {
          id: 'bio',
          method: 'GET',
          url: '/about_me/bio',
          status: "200 OK",
          length: 382,
          mime: 'text/plain',
          request: \`GET /about_me/bio HTTP/1.1\\nHost: profile.your-domain.com\\nUser-Agent: Talent-Scout/v2.1\\nAccept: text/plain\\nX-Request-Intent: Hire\`,
          response: \`HTTP/1.1 200 OK\\nContent-Type: text/plain\\nServer: Node.js\\nX-Status: Open-to-work\\n\\n\${aboutInfo.bio}\`
        },
        {
          id: 'contact',
          method: 'GET',
          url: '/about_me/contact',
          status: "202 Accepted",
          length: 340,
          mime: 'application/json',
          request: \`GET /about_me/contact HTTP/1.1\\nHost: api.your-domain.com\\nUser-Agent: PostmanRuntime/7.28.4\\nAccept: application/json\\nX-Action: Message\`,
          response: \`HTTP/1.1 202 Accepted\\nContent-Type: application/json\\nServer: SendGrid-Proxy\\nX-Response-Time: 45ms\\n\\n{\\n  "location": "\${aboutInfo.location}",\\n  "status": "\${aboutInfo.status}",\\n  "availability": "\${aboutInfo.availability}"\\n}\`
        }
      ]
    },
    'achievements': {
      id: 'achievements',
      label: '/achievements',
      endpoints: achievements.map((a, i) => ({
        id: \`achievement_\${i}\`,
        method: 'GET',
        url: \`/achievements/\${a.title ? a.title.replace(/\\s+/g, '-').toLowerCase() : i}\`,
        status: "200 OK",
        length: 120,
        mime: 'text/plain',
        request: \`GET /achievements/\${i} HTTP/1.1\\nHost: profile.your-domain.com\`,
        response: \`HTTP/1.1 200 OK\\n\\n\${a.title}\\n\\n\${a.detail}\`
      }))
    }
  };
`;

code = code.replace(aboutStart, newAboutStart);
fs.writeFileSync('src/panels/CorePanels.tsx', code);
console.log("Updated CorePanels.tsx");
