const fs = require('fs');

const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Remove activeFile state and just use a constant for the title if needed, or remove completely
content = content.replace(
  /const \[activeFile, setActiveFile\] = useState<'skill\.py' \| 'config\.json'>\('skill\.py'\);\n/g,
  ''
);

// 2. Remove setting activeFile in runCode
content = content.replace(
  /\s*setActiveFile\('skill\.py'\); \/\/ Force to script view to show execution/g,
  ''
);

// 3. Update Header activeFile reference
content = content.replace(
  /\{activeFile\} - Portfolio - Visual Studio Code/g,
  'skill.py - Portfolio - Visual Studio Code'
);

// 4. Remove activeFile ternary from Sidebar skill.py
content = content.replace(
  /onClick=\{\(\) => setActiveFile\('skill\.py'\)\}\n\s*className=\{\`flex items-center gap-1\.5 px-10 py-1 cursor-pointer text-\[11px\] sm:text-\[12px\] \$\{activeFile === 'skill\.py' \? 'text-zinc-300 bg-\\[#37373d\\]' : 'text-zinc-400 hover:bg-\\[#2a2d2e\\]'\}\`\}/g,
  'className="flex items-center gap-1.5 px-10 py-1 cursor-pointer text-[11px] sm:text-[12px] text-zinc-300 bg-[#37373d]"'
);

// 5. Remove config.json entirely from Sidebar
content = content.replace(
  /\s*<div\s*onClick=\{\(\) => setActiveFile\('config\.json'\)\}\s*className=\{`flex items-center gap-1\.5 px-10 py-1 cursor-pointer text-\[11px\] sm:text-\[12px\] \$\{activeFile === 'config\.json' \? 'text-zinc-300 bg-\\[#37373d\\]' : 'text-zinc-400 hover:bg-\\[#2a2d2e\\]'\}`\}\s*>\s*<FileCode size=\{14\} className="text-blue-400" \/>\s*<span>config\.json<\/span>\s*<\/div>/g,
  ''
);

// 6. Update Editor Tabs skill.py
content = content.replace(
  /onClick=\{\(\) => setActiveFile\('skill\.py'\)\}\n\s*className=\{\`flex items-center gap-2 px-4 py-1\.5 sm:py-2 text-\[11px\] sm:text-\[12px\] min-w-max border-r border-zinc-800 cursor-pointer transition-colors \$\{activeFile === 'skill\.py' \? 'bg-\\[#1e1e1e\\] border-t-2 border-t-blue-500 text-zinc-300' : 'text-zinc-500 hover:bg-\\[#1e1e1e\\]'\}\`\}/g,
  'className="flex items-center gap-2 px-4 py-1.5 sm:py-2 text-[11px] sm:text-[12px] min-w-max border-r border-zinc-800 cursor-pointer transition-colors bg-[#1e1e1e] border-t-2 border-t-blue-500 text-zinc-300"'
);

// 7. Remove activeFile ternary for the 'X' button on skill.py tab
content = content.replace(
  /\{activeFile === 'skill\.py' && <X size=\{14\} className="ml-2 hover:bg-zinc-700 rounded-md p-0\.5" \/>\}/g,
  '<X size={14} className="ml-2 hover:bg-zinc-700 rounded-md p-0.5" />'
);

// 8. Remove config.json tab entirely
content = content.replace(
  /\s*<div\s*onClick=\{\(\) => setActiveFile\('config\.json'\)\}\s*className=\{`flex items-center gap-2 px-4 py-1\.5 sm:py-2 text-\[11px\] sm:text-\[12px\] min-w-max border-r border-zinc-800 cursor-pointer transition-colors \$\{activeFile === 'config\.json' \? 'bg-\\[#1e1e1e\\] border-t-2 border-t-blue-500 text-zinc-300' : 'text-zinc-500 hover:bg-\\[#1e1e1e\\]'\}`\}\s*>\s*<FileCode size=\{14\} className="text-blue-400" \/>\s*config\.json\s*\{activeFile === 'config\.json' && <X size=\{14\} className="ml-2 hover:bg-zinc-700 rounded-md p-0\.5" \/>\}\s*<\/div>/g,
  ''
);

// 9. Fix Breadcrumbs
content = content.replace(
  /<FileCode size=\{10\}  className=\{activeFile === 'skill\.py' \? "text-yellow-400" : "text-blue-400"\} \/>\n\s*<span className="text-zinc-400">\{activeFile\}<\/span>/g,
  '<FileCode size={10} className="text-yellow-400" />\n              <span className="text-zinc-400">skill.py</span>'
);

// 10. Fix activeFile === 'skill.py' && condition for Run Code button
content = content.replace(
  /\{activeFile === 'skill\.py' && \(\n\s*(<div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-10 flex gap-2">[\s\S]*?<\/div>)\n\s*\)\}/g,
  '$1'
);

// 11. Fix line numbers Array
content = content.replace(
  /\[\.\.\.Array\(activeFile === 'skill\.py' \? 20 : skillPositions\.length \+ 4\)\]/g,
  '[...Array(20)]'
);

// 12. Replace activeFile === 'skill.py' ? ( code block ) : ( config block ) with just the code block
const parts = content.split('{activeFile === \'skill.py\' ? (');
if (parts.length > 1) {
  let rest = parts[1];
  const configJsonStart = rest.indexOf(') : (');
  if (configJsonStart > -1) {
    const skillPyCode = rest.substring(0, configJsonStart).trim();
    const configJsonEndBlock = rest.substring(configJsonStart);
    // Find the end of the config block, which ends at a specific point
    const afterConfig = configJsonEndBlock.substring(configJsonEndBlock.indexOf('</div>\n              </div>\n            </div>'));
    
    // Stitch it back together
    content = parts[0] + skillPyCode + '\n                ' + afterConfig;
  } else {
    console.log("Could not find ') : ('");
  }
} else {
  console.log("Could not find '{activeFile === 'skill.py' ? ('");
}

fs.writeFileSync(path, content, 'utf8');
console.log("Done");
