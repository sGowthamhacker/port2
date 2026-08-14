import fs from 'fs';
let code = fs.readFileSync('src/panels/MiscPanels.tsx', 'utf-8');

code = code.replace("const { data: { experiences } } = useData();", "const { data: { experience } } = useData();");
code = code.replace("experiences.map((e,i)", "experience.map((e,i)");

fs.writeFileSync('src/panels/MiscPanels.tsx', code);
console.log("Updated MiscPanels.tsx again");
