import fs from 'fs';
let code = fs.readFileSync('src/data.ts', 'utf-8');

const edInterface = `export interface EducationItem {
  degree: string;
  institution: string;
  timeline: string;
  score: string;
}

export const educationList: EducationItem[] = [
  {
    degree: "BE Computer Science and Engineering",
    institution: "Erode Sengunthar Engineering College",
    timeline: "2021 - 2025",
    score: "cgpa: 8.32"
  },
  {
    degree: "HSC",
    institution: "Sri Ramakrishna Boys Hr Sec School",
    timeline: "2021",
    score: "percentage: 83.5%"
  },
  {
    degree: "SSLC",
    institution: "Sowdambikaa Boys Matric School",
    timeline: "2019",
    score: "percentage: 73%"
  }
];
`;

code = code.replace("export const formalLines = [", edInterface + "\nexport const formalLines = [");

// While we're at it, let's update the default experiences so if fallback happens, it has the real ones.
code = code.replace(`export const experiences: Experience[] = [
  {
    role: "[Job Title]",
    company: "[Company Name]",
    period: "[Start Date] - [End Date]",
    description: [
      "[Responsibility or achievement 1]",
      "[Responsibility or achievement 2]"
    ]
  }
];`, `export const experiences: Experience[] = [
  {
    role: "Bug Bounty | Researcher",
    company: "Freelancer",
    period: "2024 - Currently",
    description: []
  },
  {
    role: "Cybersecurity Intern",
    company: "cybrgen.co.in",
    period: "OCT 2025 - FEB 2026",
    description: []
  },
  {
    role: "Cybersecurity Intern",
    company: "AICL Chennai",
    period: "SEP 2024",
    description: []
  }
];`);

fs.writeFileSync('src/data.ts', code);
