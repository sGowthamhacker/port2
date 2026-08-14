const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  '<div className="p-4 sm:py-8 sm:px-16 lg:px-24 w-full h-full bg-[#0d1117] overflow-y-auto custom-scrollbar">',
  '<div className="p-4 sm:py-8 sm:px-16 lg:px-24 w-full h-full bg-transparent overflow-y-auto custom-scrollbar">'
);

fs.writeFileSync(path, content, 'utf8');
console.log("Fixed background color");
