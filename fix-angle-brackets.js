const fs = require('fs');
let file = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');
file = file.replace(/<Gowtham_Access_Token>/g, '[GOWTHAM_ACCESS_TOKEN]');
fs.writeFileSync('src/panels/CorePanels.tsx', file);

let dataTs = fs.readFileSync('src/data.ts', 'utf-8');
dataTs = dataTs.replace(/<Gowtham_Access_Token>/g, '[GOWTHAM_ACCESS_TOKEN]');
fs.writeFileSync('src/data.ts', dataTs);

let toolPanels = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf-8');
toolPanels = toolPanels.replace(/<Gowtham_Access_Token>/g, '[GOWTHAM_ACCESS_TOKEN]');
fs.writeFileSync('src/panels/ToolPanels.tsx', toolPanels);
