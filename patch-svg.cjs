const fs = require('fs');
const path = require('path');
const p = path.resolve('src/components/Signature.tsx');
let data = fs.readFileSync(p, 'utf8');

data = data.replace(/width=\{width\}\s*height=\{height\}/, 'width="100%"\n      height="100%"');

fs.writeFileSync(p, data);
