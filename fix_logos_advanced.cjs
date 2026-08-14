const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetStart = 'const TechCard = ({ tech, i }: { tech: any, i: number }) => {';
const targetEnd = '      <div className="hidden sm:block text-[11px] text-zinc-300 font-medium tracking-wide truncate w-full text-center px-1">';

const startIndex = content.indexOf(targetStart);
const endIndex = content.indexOf(targetEnd);

if (startIndex === -1 || endIndex === -1) {
    console.error("Could not find targets");
    process.exit(1);
}

const before = content.substring(0, startIndex);
const after = content.substring(endIndex);

const newCard = `const TechCard = ({ tech, i }: { tech: any, i: number }) => {
  const name = tech?.name || 'Unknown';
  
  // Compute fallback sources
  const raw = name.toLowerCase();
  const clean = raw.replace(/[^a-z0-9]/g, '');
  const cleanPlus = raw.replace(/\\+/g, 'plus').replace(/#/g, 'sharp').replace(/[^a-z0-9]/g, '');
  
  const map: Record<string, string> = {
    'nodejs': 'nodejs', 'node': 'nodejs', 'reactjs': 'react', 'java': 'java', 'js': 'javascript', 
    'ts': 'typescript', 'cpp': 'cplusplus', 'csharp': 'csharp', 'html': 'html5', 'css': 'css3',
    'postgres': 'postgresql', 'mongo': 'mongodb', 'k8s': 'kubernetes', 'aws': 'amazonwebservices',
    'vue': 'vuejs', 'angular': 'angularjs', 'golang': 'go'
  };
  
  const deviconSlug = map[clean] || map[cleanPlus] || cleanPlus;
  
  const sources = [
    \`https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/\${deviconSlug}/\${deviconSlug}-original.svg\`,
    \`https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/\${deviconSlug}/\${deviconSlug}-plain.svg\`,
    \`https://cdn.simpleicons.org/\${deviconSlug}\`,
    \`https://cdn.simpleicons.org/\${deviconSlug}/white\`
  ];

  const [currentIdx, setCurrentIdx] = useState(0);

  const getBrandColor = (str: string) => {
    const colors = ['text-blue-400', 'text-yellow-400', 'text-emerald-400', 'text-purple-400', 'text-pink-400', 'text-orange-400', 'text-cyan-400', 'text-rose-400'];
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  const color = getBrandColor(name);
  const shortName = name.substring(0, 2).toUpperCase();

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05 }}
      className="group relative bg-zinc-900/50 sm:bg-transparent border border-zinc-800/50 sm:border-transparent rounded-xl p-3 sm:p-0 flex sm:flex-col items-center gap-4 sm:gap-2 hover:z-[100]"
    >
      {/* The Logo Box */}
      <div className="w-14 h-14 sm:w-20 sm:h-20 bg-zinc-900/80 border border-zinc-800 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center shrink-0 sm:cursor-pointer shadow-lg sm:hover:shadow-orange-500/10 sm:hover:border-orange-500/50 transition-all duration-300 relative z-10">
        {currentIdx < sources.length ? (
          <img 
            src={sources[currentIdx]} 
            alt={name} 
            className="w-7 h-7 sm:w-10 sm:h-10 opacity-90 sm:group-hover:opacity-100 sm:group-hover:scale-110 transition-all duration-300"
            onError={() => setCurrentIdx(prev => prev + 1)}
          />
        ) : (
          <div className={\`text-xl sm:text-2xl font-black \${color} opacity-90 sm:opacity-80 sm:group-hover:opacity-100 sm:group-hover:scale-110 transition-all duration-300\`}>
            {shortName}
          </div>
        )}
      </div>

`;

fs.writeFileSync(path, before + newCard + after, 'utf8');
console.log("Applied multi-source fallback logo logic");
