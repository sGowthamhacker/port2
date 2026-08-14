const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  /\{name\.toLowerCase\(\)\.replace\(\/\\\\s\+\/g, '-'\)\}/g,
  "{name.toLowerCase().replace(/\\s+/g, '-')}"
);
content = content.replace(
  /\{tech\.exp \|\| 'active'\}/g,
  "{tech?.exp || 'active'}"
);
content = content.replace(
  /\{tech\.status \|\| 'Verified'\}/g,
  "{tech?.status || 'Verified'}"
);
content = content.replace(
  /\{tech\.desc \|\| 'No detailed info available\.'\}/g,
  "{tech?.desc || 'No detailed info available.'}"
);

fs.writeFileSync(path, content, 'utf8');
console.log("Done2");
