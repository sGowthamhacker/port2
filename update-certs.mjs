import fs from 'fs';

let toolPanels = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf-8');

toolPanels = toolPanels.replace(
  /import \{ skills, projects, certs, techStack \} from '\.\.\/data';/,
  "import { skills, projects, certs, techStack, experiences } from '../data';"
);

const certsReplacement = `export function Certs() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-10 w-full">
      <Eyebrow>sequencer — analysis</Eyebrow>
      <h2 className="font-sans text-2xl font-semibold mb-2">Experience & Certifications</h2>
      <p className="text-zinc-400 text-[13.5px] mb-8 font-body">Timeline of roles, research, and technical validations.</p>
      
      <div className="mb-12">
        <h3 className="font-mono text-[11px] text-zinc-500 uppercase tracking-widest mb-6">Professional Experience</h3>
        <div className="space-y-6">
          {experiences.map((exp, i) => (
            <div key={i} className="relative pl-6 md:pl-8 border-l border-zinc-800">
              <div className="absolute w-2.5 h-2.5 bg-orange-500 rounded-full left-[-5.5px] top-1.5 border-2 border-zinc-950"></div>
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-2 gap-2">
                <div>
                  <h4 className="font-sans font-semibold text-zinc-200">{exp.role}</h4>
                  <div className="font-mono text-xs text-orange-400 mt-0.5">{exp.company}</div>
                </div>
                <div className="font-mono text-[10px] text-zinc-500 bg-zinc-900 px-2.5 py-1 rounded-sm border border-zinc-800 self-start">{exp.period}</div>
              </div>
              <ul className="mt-3 space-y-2">
                {exp.description.map((desc, j) => (
                  <li key={j} className="text-[13px] text-zinc-400 font-body flex items-start gap-2">
                    <span className="text-zinc-600 mt-1">▹</span>
                    <span>{desc}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-mono text-[11px] text-zinc-500 uppercase tracking-widest mb-6">Certifications</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {certs.map((c, i) => (
            <div key={i} className="border border-zinc-700 bg-zinc-900 rounded-md p-5 relative overflow-hidden group hover:border-zinc-500 transition-colors">
              <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-800/20 rotate-45 translate-x-8 -translate-y-8 group-hover:bg-orange-500/10 transition-colors"></div>
              <div>
                <div className="font-sans font-semibold text-sm leading-snug">{c.name}</div>
                <div className="font-mono text-[10.5px] text-zinc-500 mt-1">{c.issuer ? \`\${c.issuer} · \` : ''}{c.year}</div>
              </div>
              <div className="h-[5px] bg-zinc-800 rounded-full border border-zinc-700 overflow-hidden my-3">
                <motion.div 
                  className="h-full bg-gradient-to-r from-emerald-500 to-emerald-300"
                  initial={{ width: 0 }}
                  animate={{ width: \`\${c.score}%\` }}
                  transition={{ duration: 1.2, delay: i * 0.1 }}
                />
              </div>
              <div className="flex justify-between items-center font-mono text-[10px]">
                <span className="text-zinc-500">Confidence</span>
                <span className="text-zinc-300">{c.score}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}`;

toolPanels = toolPanels.replace(/export function Certs\(\) \{[\s\S]*?(?=\nexport function Tech)/, certsReplacement);

fs.writeFileSync('src/panels/ToolPanels.tsx', toolPanels);
console.log("Updated ToolPanels.tsx");
