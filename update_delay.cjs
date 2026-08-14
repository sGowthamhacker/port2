const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  'const delay = 600; // Slowed down for deliberate line-by-line reveal',
  'const delay = 400; // Elegant line-by-line reveal for terminal'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Terminal delay updated to 400");
