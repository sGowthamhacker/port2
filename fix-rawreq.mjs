import fs from 'fs';
let file = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');
file = file.replace(/User-Agent: Portfolio\/1\.0\{'\\n'\}Accept: application\/json\{'\\n'\}Connection: close/g, 'User-Agent: Portfolio/1.0\\nAccept: application/json\\nConnection: close');
fs.writeFileSync('src/panels/CorePanels.tsx', file);
