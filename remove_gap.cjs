const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

// Remove the max-width restriction
content = content.replace(
  '<div className="max-w-6xl mx-auto">',
  '<div className="w-full">'
);

// Adjust the grid to support wider screens since it's now full width
content = content.replace(
  'className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-6"',
  'className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-10 gap-3 sm:gap-6"'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Removed gap constraints");
