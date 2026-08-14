const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

// Update Certs Experience animation
content = content.replace(
  'transition={{ delay: i * 0.08 }}',
  'transition={{ delay: i * 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}'
);
content = content.replace(
  'initial={{ opacity: 0, y: 15 }}',
  'initial={{ opacity: 0, y: 30, scale: 0.98 }}'
);

// Update Certs animation
content = content.replace(
  'transition={{ delay: i * 0.06 }}',
  'transition={{ delay: i * 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Other animations updated");
