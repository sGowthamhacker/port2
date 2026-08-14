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
  
  const [scanState, setScanState] = useState<'idle'|'scanning'|'done'>('idle');
  const [scannedItems, setScannedItems] = useState<any[]>([]);
  const terminalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [scannedItems, scanState]);

  const startScan = () => {
    if (scanState !== 'idle') return;
    setScanState('scanning');
    setScannedItems([]);
    
    let current = 0;
    const interval = setInterval(() => {
      if (current < techStack.length) {
        setScannedItems(prev => [...prev, techStack[current]]);
        current++;
      } else {
        clearInterval(interval);
        setTimeout(() => setScanState('done'), 600);
      }
    }, 250);
  };

  const generatePort = (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash % 65535) + 1;
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 w-full flex flex-col h-full bg-[#0d1117] font-mono">
      <div className="flex flex-col h-full border border-zinc-800 rounded-lg overflow-hidden bg-black shadow-2xl">
        
        {/* Terminal Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
            </div>
            <span className="text-zinc-400 text-xs ml-2 font-medium tracking-wide">root@kali:~</span>
          </div>
          <button 
            onClick={startScan}
            disabled={scanState !== 'idle'}
            className="text-xs px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 disabled:opacity-50 transition-colors border border-zinc-700"
          >
            {scanState === 'idle' ? 'Run Nmap Scan' : scanState === 'scanning' ? 'Scanning...' : 'Scan Complete'}
          </button>
        </div>

        {/* Terminal Body */}
        <div 
          ref={terminalRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 text-[#00ff00] text-[11px] sm:text-[13px] leading-relaxed font-mono"
          style={{ textShadow: '0 0 5px rgba(0, 255, 0, 0.3)' }}
        >
          {scanState === 'idle' ? (
            <div className="text-zinc-500">
              <span className="text-[#00ff00]">root@kali:~#</span> nmap -sV -sC --top-ports {techStack.length || 100} target.portfolio.local
              <br /><br />
              <span className="text-zinc-400 italic">Press 'Run Nmap Scan' to initiate service discovery...</span>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <div><span className="text-zinc-400">root@kali:~#</span> nmap -sV -sC --top-ports {techStack.length || 100} target.portfolio.local</div>
              <div className="mt-2 text-zinc-300">Starting Nmap 7.94SVN ( https://nmap.org ) at {new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC</div>
              <div className="text-zinc-300">Nmap scan report for target.portfolio.local (192.168.1.1337)</div>
              <div className="text-zinc-300">Host is up (0.00013s latency).</div>
              
              <div className="mt-4 mb-2 flex text-emerald-400 border-b border-[#00ff00]/30 pb-1 w-full max-w-4xl">
                <span className="w-20 font-bold shrink-0">PORT</span>
                <span className="w-24 font-bold shrink-0">STATE</span>
                <span className="w-48 font-bold shrink-0">SERVICE</span>
                <span className="flex-1 font-bold">VERSION (EXP)</span>
              </div>

              {scannedItems.map((tech, i) => {
                const port = generatePort(tech.name);
                return (
                  <div key={i} className="flex flex-col mb-1 group max-w-4xl">
                    <div className="flex">
                      <span className="w-20 text-blue-400 shrink-0">{port}/tcp</span>
                      <span className="w-24 text-emerald-500 shrink-0">open</span>
                      <span className="w-48 text-yellow-300 shrink-0 truncate pr-2">{tech.name.toLowerCase().replace(/\\s+/g, '-')}</span>
                      <span className="flex-1 text-zinc-300 truncate">{tech.exp || 'active'}</span>
                    </div>
                    <div className="pl-6 mt-1 text-[#00ff00]/70 border-l border-[#00ff00]/30 ml-2 py-1 mb-2">
                      |  <span className="text-zinc-500">status:</span> {tech.status || 'Verified'}
                      <br/>
                      |_ <span className="text-zinc-500">description:</span> {tech.desc || 'No detailed info available.'}
                    </div>
                  </div>
                )
              })}

              {scanState === 'scanning' && (
                <div className="mt-4 flex items-center gap-2">
                  <div className="w-2 h-4 bg-[#00ff00] animate-pulse"></div>
                </div>
              )}

              {scanState === 'done' && (
                <div className="mt-6 border-t border-[#00ff00]/30 pt-4">
                  <div className="text-yellow-300">Service detection performed. Please report any incorrect results at https://nmap.org/submit/ .</div>
                  <div className="mt-2 text-zinc-400">Nmap done: 1 IP address (1 host up) scanned in {(((techStack.length || 0) * 250) / 1000 + 0.6).toFixed(2)} seconds</div>
                  <div className="mt-4 text-[#00ff00]">root@kali:~# <span className="w-2 h-4 bg-[#00ff00] inline-block animate-pulse align-middle"></span></div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

`;

fs.writeFileSync(path, beforeTech + newTech + afterTech, 'utf8');
