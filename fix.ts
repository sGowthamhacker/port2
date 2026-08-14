import fs from 'fs';

const lines = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf8').split('\n');
const skillsStart = lines.findIndex(l => l.startsWith('export function Skills() {'));

const beforeSkills = lines.slice(0, skillsStart).join('\n');

const newSkills = `export function Skills() {
  const { data } = useData();
  const skillPositions = data?.skillPositions || [];
  
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [isTerminalMaximized, setIsTerminalMaximized] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState<any[]>([]);
  const [activeFile, setActiveFile] = useState<'skill.py' | 'config.json'>('skill.py');
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll terminal when output changes
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [output, isRunning]);

  const runCode = () => {
    if (isRunning) return;
    setIsRunning(true);
    setTerminalOpen(true);
    setActiveFile('skill.py'); // Force to script view to show execution
    setOutput([]);
    
    let currentIdx = 0;
    
    // Initial commands
    setOutput([
      { type: 'command', text: 'user@portfolio:~/skills$ python3 skill.py' },
    ]);

    const delay = 150;
    
    setTimeout(() => {
      const interval = setInterval(() => {
        if (currentIdx >= skillPositions.length) {
          clearInterval(interval);
          setIsRunning(false);
          setOutput(prev => [...prev, { type: 'success', text: '\\n[+] Execution completed. All skills loaded successfully.' }]);
          return;
        }

        const skill = skillPositions[currentIdx];
        setOutput(prev => [...prev, { 
          type: 'output', 
          skill: skill 
        }]);

        currentIdx++;
      }, delay);
    }, 400);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-0 sm:p-2 w-full flex flex-col h-[calc(100vh-80px)] min-h-[500px]">
      <div className="flex flex-col w-full h-full border border-zinc-800 rounded-lg overflow-hidden bg-[#1e1e1e] font-sans shadow-2xl">
        
        {/* VS Code Header */}
        <div className="h-8 sm:h-10 bg-[#333333] flex items-center justify-between px-3 sm:px-4 border-b border-zinc-800 select-none">
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-500"></div>
              <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-yellow-500"></div>
              <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-500"></div>
            </div>
            <div className="text-zinc-400 text-[10px] sm:text-xs hidden sm:flex gap-4">
              <span className="hover:text-zinc-200 cursor-pointer">File</span>
              <span className="hover:text-zinc-200 cursor-pointer">Edit</span>
              <span className="hover:text-zinc-200 cursor-pointer">View</span>
              <span className="hover:text-zinc-200 cursor-pointer">Terminal</span>
              <span className="hover:text-zinc-200 cursor-pointer">Run</span>
            </div>
          </div>
          <div className="text-zinc-400 text-[10px] sm:text-xs font-medium truncate">{activeFile} - Portfolio - Visual Studio Code</div>
          <div className="w-16 sm:w-20"></div> {/* Spacer for balance */}
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-48 sm:w-64 bg-[#252526] border-r border-zinc-800 hidden md:flex flex-col">
            <div className="h-8 sm:h-9 flex items-center px-4 text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">
              Explorer
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1 px-2 py-1 text-zinc-300 font-bold text-xs sm:text-sm bg-zinc-800/50 cursor-pointer">
                <ChevronDown size={14} />
                <span>PORTFOLIO</span>
              </div>
              <div className="flex flex-col gap-0.5 mt-1">
                <div className="flex items-center gap-1.5 px-6 py-1 text-zinc-400 hover:bg-[#2a2d2e] cursor-pointer text-[11px] sm:text-[12px]">
                  <ChevronDown size={14} />
                  <FolderOpen size={14} className="text-blue-400" />
                  <span>src</span>
                </div>
                <div className="flex items-center gap-1.5 px-6 py-1 text-zinc-400 hover:bg-[#2a2d2e] cursor-pointer text-[11px] sm:text-[12px]">
                  <ChevronDown size={14} />
                  <FolderOpen size={14} className="text-orange-400" />
                  <span>skills</span>
                </div>
                <div 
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
                </div>
              </div>
            </div>
          </div>

          {/* Main Editor Area */}
          <div className="flex flex-col flex-1 min-w-0 bg-[#1e1e1e] relative">
            
            {/* Editor Tabs */}
            <div className="flex h-8 sm:h-9 bg-[#2d2d2d] border-b border-zinc-800 overflow-x-auto no-scrollbar select-none">
              <div 
                onClick={() => setActiveFile('skill.py')}
                className={\`flex items-center gap-2 px-4 py-1.5 sm:py-2 text-[11px] sm:text-[12px] min-w-max border-r border-zinc-800 cursor-pointer transition-colors \${activeFile === 'skill.py' ? 'bg-[#1e1e1e] border-t-2 border-t-blue-500 text-zinc-300' : 'text-zinc-500 hover:bg-[#1e1e1e]'}\`}
              >
                <FileCode size={14} className="text-yellow-400" />
                skill.py
                {activeFile === 'skill.py' && <X size={14} className="ml-2 hover:bg-zinc-700 rounded-md p-0.5" />}
              </div>
              <div 
                onClick={() => setActiveFile('config.json')}
                className={\`flex items-center gap-2 px-4 py-1.5 sm:py-2 text-[11px] sm:text-[12px] min-w-max border-r border-zinc-800 cursor-pointer transition-colors \${activeFile === 'config.json' ? 'bg-[#1e1e1e] border-t-2 border-t-blue-500 text-zinc-300' : 'text-zinc-500 hover:bg-[#1e1e1e]'}\`}
              >
                <FileCode size={14} className="text-blue-400" />
                config.json
                {activeFile === 'config.json' && <X size={14} className="ml-2 hover:bg-zinc-700 rounded-md p-0.5" />}
              </div>
            </div>

            {/* Breadcrumbs */}
            <div className="flex items-center gap-1.5 px-4 h-6 sm:h-7 text-[10px] sm:text-xs text-zinc-500 border-b border-zinc-800/50">
              <span>portfolio</span>
              <ChevronRight size={10} sm:size={12} />
              <span>skills</span>
              <ChevronRight size={10} sm:size={12} />
              <FileCode size={10} sm:size={12} className={activeFile === 'skill.py' ? "text-yellow-400" : "text-blue-400"} />
              <span className="text-zinc-400">{activeFile}</span>
            </div>

            {/* Code Content */}
            <div className="flex-1 overflow-auto relative p-3 sm:p-4 font-mono text-[11px] sm:text-[12px] leading-relaxed">
              {activeFile === 'skill.py' && (
                <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-10 flex gap-2">
                  <button 
                    onClick={runCode}
                    disabled={isRunning}
                    className="flex items-center gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Play size={12} sm:size={14} className="text-emerald-400 fill-emerald-400" />
                    <span className="text-[10px] sm:text-xs font-sans">Run Code</span>
                  </button>
                </div>
              )}

              <div className="flex">
                <div className="flex flex-col text-right pr-3 sm:pr-4 text-zinc-600 select-none">
                  {[...Array(activeFile === 'skill.py' ? 20 : skillPositions.length + 4)].map((_, i) => <div key={i}>{i+1}</div>)}
                </div>
                
                {activeFile === 'skill.py' ? (
                  <div className="text-zinc-300 whitespace-pre">
                    <span className="text-[#c586c0]">import</span> <span className="text-[#9cdcfe]">time</span>{'\\n'}
                    <span className="text-[#c586c0]">import</span> <span className="text-[#9cdcfe]">json</span>{'\\n'}
                    <span className="text-[#c586c0]">from</span> <span className="text-[#9cdcfe]">portfolio.core</span> <span className="text-[#c586c0]">import</span> <span className="text-[#4ec9b0]">SecurityProfile</span>{'\\n'}
                    {'\\n'}
                    <span className="text-[#569cd6]">def</span> <span className="text-[#dcdcaa]">load_skills</span>():{'\\n'}
                    {'    '}<span className="text-[#6a9955]"># Initialize the security profile matrix</span>{'\\n'}
                    {'    '}profile = <span className="text-[#4ec9b0]">SecurityProfile</span>(){'\\n'}
                    {'    '}skills = profile.<span className="text-[#dcdcaa]">get_skills_matrix</span>(){'\\n'}
                    {'\\n'}
                    {'    '}<span className="text-[#569cd6]">print</span>(<span className="text-[#ce9178]">f"[*] Initializing Security Audit..."</span>){'\\n'}
                    {'    '}<span className="text-[#9cdcfe]">time</span>.<span className="text-[#dcdcaa]">sleep</span>(<span className="text-[#b5cea8]">0.5</span>){'\\n'}
                    {'\\n'}
                    {'    '}<span className="text-[#c586c0]">for</span> skill <span className="text-[#c586c0]">in</span> skills:{'\\n'}
                    {'        '}profile.<span className="text-[#dcdcaa]">analyze</span>(skill){'\\n'}
                    {'        '}<span className="text-[#569cd6]">print</span>(<span className="text-[#ce9178]">f"  - Loaded module: {'{'}skill['name']{'}'} ({'{'}skill['rating']{'}'})"</span>){'\\n'}
                    {'        '}<span className="text-[#9cdcfe]">time</span>.<span className="text-[#dcdcaa]">sleep</span>(<span className="text-[#b5cea8]">0.15</span>){'\\n'}
                    {'\\n'}
                    {'    '}<span className="text-[#569cd6]">return</span> skills{'\\n'}
                    {'\\n'}
                    <span className="text-[#c586c0]">if</span> <span className="text-[#9cdcfe]">__name__</span> == <span className="text-[#ce9178]">"__main__"</span>:{'\\n'}
                    {'    '}<span className="text-[#dcdcaa]">load_skills</span>(){'\\n'}
                  </div>
                ) : (
                  <div className="text-zinc-300 whitespace-pre">
                    <span className="text-zinc-500">{'{'}</span>{'\\n'}
                    {'  '}<span className="text-[#9cdcfe]">"profile"</span><span className="text-zinc-500">:</span> <span className="text-[#ce9178]">"Security Auditor"</span><span className="text-zinc-500">,</span>{'\\n'}
                    {'  '}<span className="text-[#9cdcfe]">"skill_modules"</span><span className="text-zinc-500">:</span> <span className="text-zinc-500">[</span>{'\\n'}
                    {skillPositions.map((skill, index) => (
                      <React.Fragment key={index}>
                        {'    '}<span className="text-zinc-500">{'{'}</span>{'\\n'}
                        {'      '}<span className="text-[#9cdcfe]">"name"</span><span className="text-zinc-500">:</span> <span className="text-[#ce9178]">"{skill.name}"</span><span className="text-zinc-500">,</span>{'\\n'}
                        {'      '}<span className="text-[#9cdcfe]">"status"</span><span className="text-zinc-500">:</span> <span className="text-[#ce9178]">"{skill.status || '200 OK'}"</span><span className="text-zinc-500">,</span>{'\\n'}
                        {'      '}<span className="text-[#9cdcfe]">"rating"</span><span className="text-zinc-500">:</span> <span className="text-[#ce9178]">"{skill.rating || 'Medium'}"</span>{'\\n'}
                        {'    '}<span className="text-zinc-500">{'}'}{index < skillPositions.length - 1 ? ',' : ''}</span>{'\\n'}
                      </React.Fragment>
                    ))}
                    {'  '}<span className="text-zinc-500">]</span>{'\\n'}
                    <span className="text-zinc-500">{'}'}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Terminal Panel */}
            <AnimatePresence>
              {terminalOpen && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: isTerminalMaximized ? '90%' : '45%', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="border-t border-zinc-800 bg-[#1e1e1e] flex flex-col z-20 shadow-[0_-10px_30px_-15px_rgba(0,0,0,0.5)] absolute bottom-0 left-0 right-0"
                >
                  <div className="flex justify-between items-center px-3 sm:px-4 h-8 sm:h-9 border-b border-zinc-800/50">
                    <div className="flex gap-3 sm:gap-4 text-[10px] sm:text-[11px] font-sans font-medium uppercase tracking-wider">
                      <button className="text-zinc-500 hover:text-zinc-300 hidden sm:block">Problems</button>
                      <button className="text-zinc-500 hover:text-zinc-300 hidden sm:block">Output</button>
                      <button className="text-zinc-500 hover:text-zinc-300 hidden sm:block">Debug Console</button>
                      <button className="text-zinc-200 border-b border-blue-500">Terminal</button>
                    </div>
                    <div className="flex gap-2 text-zinc-400">
                      <button onClick={() => setIsTerminalMaximized(!isTerminalMaximized)} className="hover:text-zinc-200 cursor-pointer">
                        {isTerminalMaximized ? <Minimize2 size={12} sm:size={14} /> : <Maximize2 size={12} sm:size={14} />}
                      </button>
                      <X size={12} sm:size={14} className="hover:text-zinc-200 cursor-pointer" onClick={() => { setTerminalOpen(false); setIsTerminalMaximized(false); }} />
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-3 sm:p-4 font-mono text-[11px] sm:text-[12px] text-zinc-300">
                    {output.length === 0 && !isRunning ? (
                      <div className="text-zinc-500 italic">No output yet. Click 'Run Code' to execute skill.py...</div>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {output.map((out, i) => (
                          <div key={i}>
                            {out.type === 'command' && <div className="text-emerald-400 mb-2">{out.text}</div>}
                            {out.type === 'success' && <div className="text-emerald-400 font-bold mt-2">{out.text}</div>}
                            {out.type === 'output' && (
                              <div className="flex items-center justify-between py-1.5 px-2 sm:px-3 hover:bg-[#2a2d2e] -mx-1 sm:-mx-2 rounded font-mono text-[10px] sm:text-[11px] border-b border-zinc-800/50">
                                <div className="flex items-center gap-2 sm:gap-8 flex-1 min-w-0">
                                  <span className="text-blue-400 w-24 sm:w-48 font-bold truncate shrink-0">{out.skill.name}</span>
                                  <span className="text-zinc-500 flex items-center gap-1 sm:gap-2 whitespace-nowrap shrink-0">
                                    <span className="hidden sm:inline">Status:</span> 
                                    <span className={out.skill.status?.includes('200') ? 'text-emerald-400' : 'text-zinc-300'}>{out.skill.status || '200 OK'}</span>
                                  </span>
                                  <span className="text-zinc-500 flex items-center gap-1 sm:gap-2 whitespace-nowrap shrink-0 ml-auto sm:ml-0">
                                    <span className="hidden sm:inline">Len:</span> 
                                    <span className="text-zinc-300">{out.skill.len || '0'}</span>
                                  </span>
                                </div>
                                <span className={\`px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold uppercase tracking-wider shrink-0 ml-2 sm:ml-4 \${
                                  out.skill.rating?.toLowerCase().includes('strong') || out.skill.rating?.toLowerCase().includes('critical') 
                                    ? 'bg-red-500/20 text-red-400'
                                    : out.skill.rating?.toLowerCase().includes('good') || out.skill.rating?.toLowerCase().includes('high')
                                      ? 'bg-orange-500/20 text-orange-400'
                                      : 'bg-emerald-500/20 text-emerald-400'
                                }\`}>
                                  {out.skill.rating || 'Medium'}
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                        {isRunning && (
                          <div className="flex items-center gap-2 text-zinc-500 mt-2">
                            <span className="animate-pulse">_</span>
                          </div>
                        )}
                        <div ref={terminalEndRef} />
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        
        {/* Status Bar */}
        <div className="h-5 sm:h-6 bg-blue-600 text-white flex items-center justify-between px-2 sm:px-3 text-[10px] sm:text-xs font-sans">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-1 cursor-pointer hover:bg-white/10 px-1 rounded">
              <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" viewBox="0 0 16 16" fill="currentColor"><path fillRule="evenodd" clipRule="evenodd" d="M10.07 14.93L15 10v-4L10.07 1.07 8.66 2.5l3.8 3.8-9.45-.02v2l9.45.01-3.8 3.8 1.41 1.43V14.93z" /></svg>
              main*
            </div>
            <div className="flex items-center gap-1 sm:gap-2 hover:bg-white/10 px-1 rounded cursor-pointer">
              <span className="flex items-center"><X size={10} sm:size={12} className="mr-0.5 sm:mr-1" />0</span>
              <span className="flex items-center">⚠ 0</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 hidden sm:flex">
            <span className="hover:bg-white/10 px-1 rounded cursor-pointer">Ln 17, Col 21</span>
            <span className="hover:bg-white/10 px-1 rounded cursor-pointer">Spaces: 4</span>
            <span className="hover:bg-white/10 px-1 rounded cursor-pointer">UTF-8</span>
            <span className="hover:bg-white/10 px-1 rounded cursor-pointer">Python 3.10.12</span>
            <span className="hover:bg-white/10 px-1 rounded cursor-pointer">Prettier</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
`;

fs.writeFileSync('src/panels/ToolPanels.tsx', beforeSkills + '\\n' + newSkills, 'utf8');
