import fs from 'fs';
let code = fs.readFileSync('src/components/CommandPalette.tsx', 'utf-8');

code = code.replace(
  "{label:\"Contact\", id:\"contact\"}",
  "{label:\"Contact\", id:\"contact\"},\n  {label:\"Admin Panel\", id:\"admin\"}"
);

fs.writeFileSync('src/components/CommandPalette.tsx', code);
