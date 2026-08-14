const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

// Remove mobile description
content = content.replace(
  '<div className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">{tech?.desc || \'Core component of my technical stack.\'}</div>',
  ''
);

// Remove desktop description block
const desktopDescBlock = `          <div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-mono mb-0.5">Details</div>
            <div className="text-xs text-zinc-300 leading-relaxed line-clamp-3">{tech?.desc || 'Core component of my technical stack.'}</div>
          </div>`;
content = content.replace(desktopDescBlock, '');

fs.writeFileSync(path, content, 'utf8');
console.log("Removed descriptions");
