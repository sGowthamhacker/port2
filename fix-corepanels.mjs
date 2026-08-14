import fs from 'fs';
let code = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

code = code.replace("export function Dashboard() {",
`export function Dashboard() {
  const { data: { dashboardInfo, dashboardStats } } = useData();`);

code = code.replace(/\[Your Name\]/g, "{dashboardInfo.name}");
code = code.replace(/Developerz/g, "{dashboardInfo.role}");
code = code.replace("Hello! I'm a passionate researcher exploring the depths of cybersecurity and technology. I break web applications for a living as a bug bounty researcher, and build full-stack apps, IoT systems, and AI-assisted tools on the side.", "{dashboardInfo.intro}");

code = code.replace(/\{\s*n:\s*"6\+",\s*l:\s*"Reports submitted"\s*\},.*Projects & tools built"\s*\}/gs, "...dashboardStats");

code = code.replace("export function About() {",
`export function About() {
  const { data: { aboutInfo, achievements } } = useData();`);

code = code.replace("\\[Your Bio Here\\]", "${aboutInfo.bio}");
code = code.replace("\\[Your City, Country\\]", "${aboutInfo.location}");
code = code.replace("\\[Your Current Status\\]", "${aboutInfo.status}");
code = code.replace("\\[Your Availability\\]", "${aboutInfo.availability}");

code = code.replace("export function Contact() {",
`export function Contact() {
  const { data: { contactInfo } } = useData();`);

code = code.replace("contact@your-domain.com", "{contactInfo.email}");
code = code.replace("hackerone.com/[username]", "{contactInfo.hackerone}");
code = code.replace("github.com/[username]", "{contactInfo.github}");

fs.writeFileSync('src/panels/CorePanels.tsx', code);
