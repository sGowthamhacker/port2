const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  '<div className="w-full">',
  '<div className="w-full pb-48">'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Added bottom padding");
