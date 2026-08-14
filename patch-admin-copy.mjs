import fs from 'fs';
let code = fs.readFileSync('src/panels/AdminPanel.tsx', 'utf-8');

// Add imports
code = code.replace(
  "import { useData } from '../context/DataContext';",
  "import { useData } from '../context/DataContext';\nimport { Copy, Check } from 'lucide-react';"
);

// Add copy state
code = code.replace(
  "const [jsonText, setJsonText] = useState('');",
  "const [jsonText, setJsonText] = useState('');\n  const [copied, setCopied] = useState(false);"
);

// Add copy function
const copyFn = `
  const handleCopyJson = () => {
    navigator.clipboard.writeText(jsonText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
`;
code = code.replace(
  "const handleLogin = (e?: React.FormEvent) => {",
  copyFn + "\n  const handleLogin = (e?: React.FormEvent) => {"
);

// Add copy button in advanced tab
const newAdvancedTab = `
      case 'advanced':
        return (
          <div className="h-full flex flex-col">
            <div className="text-zinc-400 text-xs mb-4 font-mono">
              <span className="text-orange-400">Warning:</span> Direct JSON manipulation. Ensure syntax is valid before saving.
            </div>
            <div className="relative flex-1 flex flex-col">
              <button
                onClick={handleCopyJson}
                className="absolute top-4 right-6 p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-md transition-colors shadow-lg z-10 flex items-center gap-2 font-mono text-[10px]"
                title="Copy JSON"
              >
                {copied ? <><Check size={14} className="text-emerald-400" /> Copied!</> : <><Copy size={14} /> Copy</>}
              </button>
              <textarea
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                className="w-full flex-1 min-h-[500px] bg-[#0a0a0a] text-zinc-300 font-mono text-[12px] p-4 pt-12 border border-zinc-800 rounded-md focus:border-orange-500 focus:outline-none resize-none"
                spellCheck={false}
              />
            </div>
          </div>
        );
`;

code = code.replace(
  /case 'advanced':[\s\S]*?default:/,
  newAdvancedTab.trim() + "\n      default:"
);

fs.writeFileSync('src/panels/AdminPanel.tsx', code);
console.log("Patched AdminPanel.tsx");
