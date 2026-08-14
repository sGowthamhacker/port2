const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

const techStart = 'export function Tech() {';
const skillsStart = 'export function Skills() {';

const techStartIndex = content.indexOf(techStart);
const skillsStartIndex = content.indexOf(skillsStart);

if (techStartIndex === -1 || skillsStartIndex === -1) {
    console.error("Could not find functions");
    process.exit(1);
}

const beforeTech = content.substring(0, techStartIndex);
const afterTech = content.substring(skillsStartIndex);

const newTech = `export function Tech() {
  const { data } = useData();
  const techStack = data?.techStack || [];

  // A helper to pick a pseudo-brand color based on string hash
  const getBrandColor = (name: string) => {
    const colors = [
      'text-blue-400', 'text-yellow-400', 'text-emerald-400', 'text-purple-400', 
      'text-pink-400', 'text-orange-400', 'text-cyan-400', 'text-rose-400'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div className="p-4 sm:p-8 w-full h-full bg-[#0d1117] overflow-y-auto overflow-x-hidden custom-scrollbar">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 sm:mb-10 border-b border-zinc-800 pb-4 sm:pb-5">
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-100 tracking-tight">Technical Arsenal</h2>
          <p className="text-zinc-500 mt-2 text-xs sm:text-sm font-mono">
            <span className="hidden sm:inline">Hover over any technology to view proficiency and experience metrics.</span>
            <span className="sm:hidden">My proficiency and experience metrics across various technologies.</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-6">
          {techStack.map((tech: any, i: number) => {
            const name = tech?.name || 'Unknown';
            const color = getBrandColor(name);
            const shortName = name.substring(0, 2).toUpperCase();

            return (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="group relative bg-zinc-900/50 sm:bg-transparent border border-zinc-800/50 sm:border-transparent rounded-xl p-3 sm:p-0 flex sm:block items-center gap-4 sm:gap-0"
              >
                {/* The Logo Box */}
                <div className="w-14 h-14 sm:w-full sm:aspect-square sm:h-auto bg-zinc-900/80 border border-zinc-800 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center shrink-0 sm:cursor-pointer shadow-lg sm:hover:shadow-orange-500/10 sm:hover:border-orange-500/50 transition-all duration-300 relative z-10">
                  <div className={\`text-xl sm:text-3xl font-black \${color} opacity-90 sm:opacity-80 sm:group-hover:opacity-100 sm:group-hover:scale-110 transition-all duration-300\`}>
                    {shortName}
                  </div>
                  <div className="hidden sm:block text-[10px] text-zinc-400 font-mono mt-2 truncate w-full text-center px-2">
                    {name}
                  </div>
                </div>

                {/* Mobile Details (Visible only on mobile) */}
                <div className="sm:hidden flex flex-col flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-zinc-100 text-sm truncate pr-2">{name}</h3>
                    <span className="text-[9px] font-mono px-2 py-0.5 bg-orange-500/10 text-orange-400 rounded-full border border-orange-500/20 whitespace-nowrap shrink-0">
                      {tech?.exp || 'Active'}
                    </span>
                  </div>
                  <div className="text-[10px] text-emerald-400 font-medium mb-1 truncate">{tech?.status || 'Highly Proficient'}</div>
                  <div className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">{tech?.desc || 'Core component of my technical stack.'}</div>
                </div>

                {/* Desktop Hover Popover (Hidden on mobile) */}
                <div className="hidden sm:block absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-64 p-4 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-50 pointer-events-none">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-zinc-100 text-sm truncate pr-2">{name}</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-orange-500/10 text-orange-400 rounded-full border border-orange-500/20 shrink-0">
                      {tech?.exp || 'Active'}
                    </span>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-mono mb-0.5">Confidence</div>
                      <div className="text-xs text-emerald-400 font-medium">{tech?.status || 'Highly Proficient'}</div>
                    </div>
                    
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-mono mb-0.5">Details</div>
                      <div className="text-xs text-zinc-300 leading-relaxed line-clamp-3">{tech?.desc || 'Core component of my technical stack.'}</div>
                    </div>
                  </div>

                  {/* Tooltip Arrow */}
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-zinc-900 border-b border-r border-zinc-700 rotate-45"></div>
                </div>
              </motion.div>
            );
          })}
        </div>
        
        {techStack.length === 0 && (
          <div className="text-zinc-500 font-mono text-sm mt-8">No tech stack items found. Add some in the Admin Panel.</div>
        )}
      </div>
    </div>
  );
}

`;

fs.writeFileSync(path, beforeTech + newTech + afterTech, 'utf8');
console.log("Responsive fix applied");
