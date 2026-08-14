import fs from 'fs';

const templateData = `
export interface Project {
  name: string;
  tag: string;
  req: string;
  res: string;
}

export const projects: Project[] = [
  {
    name: "[Project Name]",
    tag: "[Category/Tag]",
    req: \`GET /projects/example HTTP/1.1\\nHost: target.local\\nUser-Agent: BugBounty-Hunter/v2.4\\nAccept: application/json\`,
    res: \`HTTP/1.1 200 OK\\nServer: Nginx\\nX-Status: Shipped\\n\\n[Project description goes here.]\\n\\nStack: [Tech 1, Tech 2]\`
  }
];

export interface Skill {
  name: string;
  category: string;
  items: string[];
}

export const skills: Skill[] = [
  {
    name: "[Skill Category]",
    category: "[Type]",
    items: ["[Skill 1]", "[Skill 2]", "[Skill 3]"]
  }
];

export interface Cert {
  name: string;
  issuer: string;
  year: string;
  score: number;
  status: string;
}

export const certs: Cert[] = [
  {
    name: "[Certification Name]",
    issuer: "[Issuer Name]",
    year: "2024",
    score: 100,
    status: "200 Verified"
  }
];

export const techStack = [
  {
    name: "[Technology Name]",
    desc: "[Description of how you use this.]",
    exp: "[Level]",
    status: "200 Active"
  }
];

export const formalLines = [
  "Institution Name — [Degree/Course]",
  "Score: [Score] — [Year]",
];

export const selfLines = [
  "Track: [Self-study topic]",
  "Format: [Format]",
];

export const experience = [
  {
    time: "[Time Period]", 
    tool: "[Tool/Role]", 
    entry: "[Job Title or Entry]", 
    status: "200 OK", 
    detail: "[Description of your experience or internship.]"
  }
];

export const posts = [
  {
    name: "[Blog Post Title]", 
    meta: "Published · [Date]", 
    excerpt: "[Brief excerpt or summary of the blog post.]"
  }
];

export interface Experience {
  role: string;
  company: string;
  period: string;
  description: string[];
}

export const experiences: Experience[] = [
  {
    role: "[Job Title]",
    company: "[Company Name]",
    period: "[Start Date] - [End Date]",
    description: [
      "[Responsibility or achievement 1]",
      "[Responsibility or achievement 2]"
    ]
  }
];
`;

fs.writeFileSync('src/data.ts', templateData);
console.log("Wiped data.ts and replaced with template.");
