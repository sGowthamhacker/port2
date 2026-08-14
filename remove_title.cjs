const fs = require('fs');
const path = 'src/components/Layout.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  'title="Double click for Admin panel"',
  ''
);

fs.writeFileSync(path, content, 'utf8');
console.log("Removed title attribute");
