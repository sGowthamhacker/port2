const fs = require('fs');
const path = 'src/components/Layout.tsx';
let content = fs.readFileSync(path, 'utf8');

const target = `<div 
        className="flex items-center gap-2 font-mono font-bold text-sm tracking-wide whitespace-nowrap shrink-0 text-zinc-100 select-none cursor-pointer"
        onDoubleClick={() => setActiveTab('admin')}
        title="Double click for Admin panel"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.2)] animate-pulse" />
        <span>GOWTHAM.SEC</span>
      </div>`;

const replacement = `<div className="flex items-center gap-2 font-mono font-bold text-sm tracking-wide whitespace-nowrap shrink-0 text-zinc-100 select-none">
        <span 
          className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.2)] animate-pulse cursor-pointer relative z-10" 
          onDoubleClick={() => setActiveTab('admin')}
          title="Double click for Admin panel"
        />
        <span>GOWTHAM.SEC</span>
      </div>`;

content = content.replace(target, replacement);
fs.writeFileSync(path, content, 'utf8');
console.log("Fixed click target");
