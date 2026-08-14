const fs = require('fs');
let code = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');
code = code.replace(
  /<div className="flex-1 min-w-\[320px\] bg-\[#111111\] border border-zinc-800\/50 rounded-xl overflow-hidden h-fit shadow-2xl">([\s\S]*?)<\/pre>\s*<\/div>\s*<\/div>\s*<div className="flex flex-wrap mt-10 border border-zinc-800 rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-zinc-800">\s*\{\[\s*\.\.\.dashboardStats\s*\]\.map\(\(s,i\) => \(\s*<div key=\{i\} className="flex-1 min-w-\[120px\] p-4 bg-zinc-900">\s*<div className="font-mono text-2xl font-bold text-orange-400">\{s\.n\}<\/div>\s*<div className="font-mono text-\[10px\] text-zinc-500 tracking-wider uppercase mt-1">\{s\.l\}<\/div>\s*<\/div>\s*\)\)\}\s*<\/div>/g,
  `<div className="flex-1 min-w-[320px] flex flex-col gap-6">
          <div className="bg-[#111111] border border-zinc-800/50 rounded-xl overflow-hidden shadow-2xl">
$1</pre>
          </div>
          
          <div className="flex flex-wrap border border-zinc-800 rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-zinc-800">
            {[
              ...dashboardStats
            ].map((s,i) => (
              <div key={i} className="flex-1 min-w-[120px] p-4 bg-zinc-900">
                <div className="font-mono text-2xl font-bold text-orange-400">{s.n}</div>
                <div className="font-mono text-[10px] text-zinc-500 tracking-wider uppercase mt-1">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>`
);
fs.writeFileSync('src/panels/CorePanels.tsx', code);
