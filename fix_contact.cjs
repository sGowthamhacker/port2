const fs = require('fs');
const path = 'api/contact.ts';
let content = fs.readFileSync(path, 'utf8');

// The bug is literal backslashes in front of backticks and dollar signs.
content = content.replace(/\\`/g, '`');
content = content.replace(/\\\$/g, '$');

fs.writeFileSync(path, content, 'utf8');
console.log("Fixed backslashes in contact.ts");
