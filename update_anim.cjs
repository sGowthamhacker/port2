const fs = require('fs');
const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

const oldAnim = `    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05 }}
      className="group relative bg-zinc-900/50 sm:bg-transparent border border-zinc-800/50 sm:border-transparent rounded-xl p-3 sm:p-0 flex sm:flex-col items-center gap-4 sm:gap-2 hover:z-[100]"
    >`;

const newAnim = `    <motion.div 
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        delay: i * 0.15, 
        duration: 0.6, 
        ease: [0.16, 1, 0.3, 1] // Custom spring-like easing
      }}
      className="group relative bg-zinc-900/50 sm:bg-transparent border border-zinc-800/50 sm:border-transparent rounded-xl p-3 sm:p-0 flex sm:flex-col items-center gap-4 sm:gap-2 hover:z-[100]"
    >`;

content = content.replace(oldAnim, newAnim);
fs.writeFileSync(path, content, 'utf8');
console.log("Animation updated");
