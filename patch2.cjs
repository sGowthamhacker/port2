const fs = require('fs');
const path = require('path');
const p = path.resolve('src/components/Signature.tsx');
let data = fs.readFileSync(p, 'utf8');

data = data.replace(/width="100%"\s*height="100%"/, 'width={width}\n      height={height}');

fs.writeFileSync(p, data);
