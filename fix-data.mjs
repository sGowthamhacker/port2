import fs from 'fs';
let code = fs.readFileSync('src/data.ts', 'utf-8');

const oldInfo = `export const dashboardInfo = {
  name: "[Your Name]",
  role: "Developer",
  intro: "Hello! I'm a passionate researcher exploring the depths of cybersecurity and technology. I break web applications for a living as a bug bounty researcher, and build full-stack apps, IoT systems, and AI-assisted tools on the side."
};`;

const newInfo = `export const dashboardInfo = {
  name: "[Your Name]",
  role: "Developer",
  intro: "Hello! I'm a passionate researcher exploring the depths of cybersecurity and technology. I break web applications for a living as a bug bounty researcher, and build full-stack apps, IoT systems, and AI-assisted tools on the side.",
  host: "your-portfolio.com",
  platforms: "[Bugcrowd, HackerOne]",
  focus: "[Web, API, Mobile]",
  experience: "[5+ Years]",
  location: "[Your City, Country]",
  availability: "[Open to work]",
  resume: "[link-to-resume.pdf]",
  contact: "contact@your-domain.com",
  status: "200 OK — Available for Hire"
};`;

code = code.replace(oldInfo, newInfo);
fs.writeFileSync('src/data.ts', code);
console.log("Updated data.ts");
