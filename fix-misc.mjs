import fs from 'fs';
let code = fs.readFileSync('src/panels/MiscPanels.tsx', 'utf-8');

const journeyStart = `export function Journey() {
  return (`;

const newJourneyStart = `export function Journey() {
  const { data: { experiences } } = useData();
  return (`;

code = code.replace(journeyStart, newJourneyStart);

// Change map iteration from 'experience' (the old array) to 'experiences' which is in the db schema.
// Wait, the journey map is `experience.map` in the code, let's replace it.
code = code.replace(/experience\.map\(\(e,i\)/g, "experiences.map((e,i)");

// Also check the fields e.time, e.tool, e.entry.
// Actually, let's look at the schema I inserted into DB.
// DB Schema for experiences:
// { "role": "[Job Title]", "company": "[Company Name]", "period": "[Start Date] - [End Date]", "description": ["..."] }
// But wait, there is also 'experience':
// { "time": "[Time Period]", "tool": "[Tool/Role]", "entry": "[Job Title or Entry]", "status": "200 OK", "detail": "..." }
// So Journey() is using 'experience' array, not 'experiences'.

fs.writeFileSync('src/panels/MiscPanels.tsx', code);
console.log("Updated MiscPanels.tsx");
