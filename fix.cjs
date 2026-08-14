const fs = require('fs');
let content = fs.readFileSync('api/contact.ts', 'utf8');
content = content.replace(/\\`/g, '`');
content = content.replace(/\\\$/g, '$');
fs.writeFileSync('api/contact.ts', content, 'utf8');
