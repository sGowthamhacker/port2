import fs from 'fs';

let core = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');
core = core.replace(/Gowtham S/g, '[Your Name]');
core = core.replace(/gowtham\.portfolio/g, 'your-portfolio.com');
core = core.replace(/target\.gowtham\.sec/g, 'target.local');
core = core.replace(/\[GOWTHAM_ACCESS_TOKEN\]/g, '[YOUR_ACCESS_TOKEN]');
core = core.replace(/contact\.gowtham\.sec/g, 'contact.your-domain.com');
core = core.replace(/hackerone\.com\/gowtham/g, 'hackerone.com/[username]');
core = core.replace(/github\.com\/gowtham/g, 'github.com/[username]');
fs.writeFileSync('src/panels/CorePanels.tsx', core);

let tool = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf-8');
tool = tool.replace(/decoder\.gowtham\.sec/g, 'decoder.local');
tool = tool.replace(/Target: gowtham\.dev/g, 'Target: your-domain.com');
fs.writeFileSync('src/panels/ToolPanels.tsx', tool);
