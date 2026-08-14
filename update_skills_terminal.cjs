const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

// Update Skills Terminal Delay
content = content.replace(
  'const delay = 150;',
  'const delay = 600; // Slowed down for deliberate line-by-line reveal'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Terminal delay updated");
