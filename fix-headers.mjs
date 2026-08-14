import fs from 'fs';

// 1. data.ts (Repeater)
let dataTs = fs.readFileSync('src/data.ts', 'utf-8');
dataTs = dataTs.replace(/User-Agent: Mozilla[^\`]+same-origin/g, 'User-Agent: Portfolio/1.0\\nAccept: application/json\\nConnection: close');
dataTs = dataTs.replace(/Server: nginx[^\`]+includeSubDomains\\n\\n/g, 'Server: nginx\\nContent-Type: application/json\\nX-Powered-By: Gowtham-Sec\\n\\n');
fs.writeFileSync('src/data.ts', dataTs);

// 2. ToolPanels.tsx (Decoder)
let toolPanels = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf-8');
toolPanels = toolPanels.replace(/User-Agent: Mozilla[^\`]+same-origin\\n\\n/, 'User-Agent: Portfolio/1.0\\nAccept: application/json\\nConnection: close\\n\\n');
toolPanels = toolPanels.replace(/Server: nginx[^\`]+includeSubDomains/, 'Server: nginx\\nContent-Type: application/json\\nContent-Length: 3412\\nX-Powered-By: Gowtham-Sec\\nConnection: close');
fs.writeFileSync('src/panels/ToolPanels.tsx', toolPanels);

// 3. CorePanels.tsx (Site Map & Proxy)
let corePanels = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');
// Site map requests
corePanels = corePanels.replace(/User-Agent: Mozilla[^\`]+same-origin/g, 'User-Agent: Portfolio/1.0\\nAccept: application/json\\nConnection: close');
// Site map responses
corePanels = corePanels.replace(/Server: nginx[^\`]+includeSubDomains\\n\\n/g, 'Server: nginx\\nX-Powered-By: Gowtham-Sec\\n\\n');

// Proxy form request (needs to handle JSX string interpolation)
// Wait, the proxy request uses template literals inside the file but with \{'\\n'\} and such.
// Oh wait, in CorePanels.tsx line 426, the rawRequest uses standard \n.
// Let's replace the proxy rawRequest bloat:
corePanels = corePanels.replace(/User-Agent: Mozilla[^\{]+same-origin\\n/g, 'User-Agent: Portfolio/1.0\\nAccept: application/json\\nConnection: close\\n');

// Wait, the Proxy Findings (table in Proxy tab) lines 399-400 uses {'\n'} format.
corePanels = corePanels.replace(/User-Agent: Mozilla[^\{]+\{'\\n'\}Accept: application\/json, text\/plain, \*\/\*\{'\\n'\}Accept-Language: en-US,en;q=0\.9\{'\\n'\}Accept-Encoding: gzip, deflate, br\{'\\n'\}Connection: keep-alive\{'\\n'\}Sec-Fetch-Dest: empty\{'\\n'\}Sec-Fetch-Mode: cors\{'\\n'\}Sec-Fetch-Site: same-origin\{'\\n'\}/g, 'User-Agent: Portfolio/1.0{\\\'\\\\n\\\'}Accept: application/json{\\\'\\\\n\\\'}Connection: close{\\\'\\\\n\\\'}');

fs.writeFileSync('src/panels/CorePanels.tsx', corePanels);

console.log("Fixed headers!");
