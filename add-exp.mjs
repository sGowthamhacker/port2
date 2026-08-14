import fs from 'fs';

let dataTs = fs.readFileSync('src/data.ts', 'utf-8');

if (!dataTs.includes('export const experiences')) {
  const expData = `
export interface Experience {
  role: string;
  company: string;
  period: string;
  description: string[];
}

export const experiences: Experience[] = [
  {
    role: "Freelance Security Researcher & Bug Bounty Hunter",
    company: "HackerOne & Bugcrowd",
    period: "2023 - Present",
    description: [
      "Discovered and reported critical vulnerabilities (e.g., Account Deletion Bypass, IDOR) to various programs.",
      "Developed custom recon tools like JS Secret Scanner (Chrome Extension) to automate secret discovery.",
      "Conducted penetration testing on web applications adhering to OWASP Top 10 guidelines."
    ]
  },
  {
    role: "Web Developer",
    company: "Freelance / Personal Projects",
    period: "2022 - Present",
    description: [
      "Built 'Campaign Sender', a full SaaS-style web app utilizing Node.js, SMTP, and localStorage.",
      "Developed 'SaaS Hunter' extension using JavaScript and Chrome APIs to assist with OSINT and lead generation.",
      "Created an interactive SOC & VAPT Curriculum platform for self-study."
    ]
  }
];
`;
  dataTs += expData;
  fs.writeFileSync('src/data.ts', dataTs);
  console.log("Added experiences to data.ts");
}
