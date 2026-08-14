const fs = require('fs');

const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  /const port = generatePort\(tech\.name\);/g,
  "const name = tech?.name || 'unknown';\n                const port = generatePort(name);"
);

content = content.replace(
  /\{tech\.name\.toLowerCase\(\)\.replace\(\/\\s\+\/g, '-'\)\}/g,
  "{name.toLowerCase().replace(/\\\\s+/g, '-')}"
);

fs.writeFileSync(path, content, 'utf8');
console.log("Done");
