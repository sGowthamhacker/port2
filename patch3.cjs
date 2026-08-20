const fs = require('fs');
const path = require('path');
const p = path.resolve('src/components/Signature.tsx');
let data = fs.readFileSync(p, 'utf8');

data = data.replace(/width=\{width\}\s*height=\{height\}/, 'width="100%"\n      height="100%"');
data = data.replace(/console\.error\("FONT LOAD ERROR", err\); setPaths\(\[\{id:"error", d:"M10 10 H 90 V 90 H 10 L 10 10", delay: 0\}\]\);/, 'setPaths([]);');

fs.writeFileSync(p, data);
