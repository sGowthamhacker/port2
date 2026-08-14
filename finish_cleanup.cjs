const fs = require('fs');

const path = 'src/panels/ToolPanels.tsx';
let content = fs.readFileSync(path, 'utf8');

const sidebarFind = `                <div 
                  onClick={() => setActiveFile('skill.py')}
                  className={\`flex items-center gap-1.5 px-10 py-1 cursor-pointer text-[11px] sm:text-[12px] \${activeFile === 'skill.py' ? 'text-zinc-300 bg-[#37373d]' : 'text-zinc-400 hover:bg-[#2a2d2e]'}\`}
                >
                  <FileCode size={14} className="text-yellow-400" />
                  <span>skill.py</span>
                </div>
                <div 
                  onClick={() => setActiveFile('config.json')}
                  className={\`flex items-center gap-1.5 px-10 py-1 cursor-pointer text-[11px] sm:text-[12px] \${activeFile === 'config.json' ? 'text-zinc-300 bg-[#37373d]' : 'text-zinc-400 hover:bg-[#2a2d2e]'}\`}
                >
                  <FileCode size={14} className="text-blue-400" />
                  <span>config.json</span>
                </div>`;

const sidebarReplace = `                <div className="flex items-center gap-1.5 px-10 py-1 cursor-pointer text-[11px] sm:text-[12px] text-zinc-300 bg-[#37373d]">
                  <FileCode size={14} className="text-yellow-400" />
                  <span>skill.py</span>
                </div>`;

content = content.replace(sidebarFind, sidebarReplace);

const tabsFind = `            <div className="flex h-8 sm:h-9 bg-[#2d2d2d] border-b border-zinc-800 overflow-x-auto no-scrollbar select-none">
              <div 
                onClick={() => setActiveFile('skill.py')}
                className={\`flex items-center gap-2 px-4 py-1.5 sm:py-2 text-[11px] sm:text-[12px] min-w-max border-r border-zinc-800 cursor-pointer transition-colors \${activeFile === 'skill.py' ? 'bg-[#1e1e1e] border-t-2 border-t-blue-500 text-zinc-300' : 'text-zinc-500 hover:bg-[#1e1e1e]'}\`}
              >
                <FileCode size={14} className="text-yellow-400" />
                skill.py
                <X size={14} className="ml-2 hover:bg-zinc-700 rounded-md p-0.5" />
              </div>
              <div 
                onClick={() => setActiveFile('config.json')}
                className={\`flex items-center gap-2 px-4 py-1.5 sm:py-2 text-[11px] sm:text-[12px] min-w-max border-r border-zinc-800 cursor-pointer transition-colors \${activeFile === 'config.json' ? 'bg-[#1e1e1e] border-t-2 border-t-blue-500 text-zinc-300' : 'text-zinc-500 hover:bg-[#1e1e1e]'}\`}
              >
                <FileCode size={14} className="text-blue-400" />
                config.json
                {activeFile === 'config.json' && <X size={14} className="ml-2 hover:bg-zinc-700 rounded-md p-0.5" />}
              </div>
            </div>`;

const tabsReplace = `            <div className="flex h-8 sm:h-9 bg-[#2d2d2d] border-b border-zinc-800 overflow-x-auto no-scrollbar select-none">
              <div className="flex items-center gap-2 px-4 py-1.5 sm:py-2 text-[11px] sm:text-[12px] min-w-max border-r border-zinc-800 cursor-pointer transition-colors bg-[#1e1e1e] border-t-2 border-t-blue-500 text-zinc-300">
                <FileCode size={14} className="text-yellow-400" />
                skill.py
                <X size={14} className="ml-2 hover:bg-zinc-700 rounded-md p-0.5" />
              </div>
            </div>`;

content = content.replace(tabsFind, tabsReplace);

fs.writeFileSync(path, content, 'utf8');
console.log("Done");
