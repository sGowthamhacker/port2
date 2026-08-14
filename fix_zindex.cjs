const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

// Fix Z-index issue for the grid item so the tooltip doesn't get hidden under other items
content = content.replace(
  'className="group relative bg-zinc-900/50 sm:bg-transparent border border-zinc-800/50 sm:border-transparent rounded-xl p-3 sm:p-0 flex sm:block items-center gap-4 sm:gap-0"',
  'className="group relative bg-zinc-900/50 sm:bg-transparent border border-zinc-800/50 sm:border-transparent rounded-xl p-3 sm:p-0 flex sm:block items-center gap-4 sm:gap-0 hover:z-[100]"'
);

// Remove overflow-x-hidden which might clip tooltips on the edge
content = content.replace(
  'className="p-4 sm:p-8 w-full h-full bg-[#0d1117] overflow-y-auto overflow-x-hidden custom-scrollbar"',
  'className="p-4 sm:p-8 w-full h-full bg-[#0d1117] overflow-y-auto custom-scrollbar"'
);

// Optional: Shift tooltip from top to bottom so it doesn't get clipped by the top of the container
// Tooltip body
content = content.replace(
  'className="hidden sm:block absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-64 p-4 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-50 pointer-events-none"',
  'className="hidden sm:block absolute top-full left-1/2 -translate-x-1/2 mt-3 w-56 sm:w-64 p-4 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible -translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-50 pointer-events-none"'
);

// Tooltip arrow
content = content.replace(
  'className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-zinc-900 border-b border-r border-zinc-700 rotate-45"',
  'className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-zinc-900 border-t border-l border-zinc-700 rotate-45"'
);


fs.writeFileSync(path, content, 'utf8');
console.log("Applied Z-index and position fixes");
