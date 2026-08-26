import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { 
  BookOpen, 
  ArrowLeft, 
  Search, 
  X, 
  Share2, 
  Check, 
  Copy, 
  Clock, 
  Terminal, 
  ShieldAlert, 
  ExternalLink, 
  Tag, 
  Download, 
  CheckCircle2, Loader2, 
  Sparkles, 
  ChevronRight, 
  FileText, 
  Layers, 
  Lock, 
  Flame, 
  ArrowRight,
  Code2,
  Bookmark,
  Twitter,
  Linkedin,
  MessageCircle
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { Eyebrow } from './CorePanels';

export function Education() {
  const { data } = useData();
  const dashboardInfo = data?.dashboardInfo || {} as any;
  const experiences = data?.experiences || [];
  const educationList = data?.educationList || [];
  const [viewMode, setViewMode] = useState<'split'|'unified'|'cards'>('split');

  const renderHighlighted = (text: string) => {
    if (!text) return null;
    
    // Key-value pair matching
    const match = text.match(/^(\s*(?:-\s*)?)([a-z_]+)(:\s*)(.*)$/);
    if (match) {
      const [, prefix, key, colon, value] = match;
      
      let valueColor = 'text-zinc-300';
      if (key === 'timeline') valueColor = 'text-yellow-300';
      else if (key === 'org' || key === 'institution') valueColor = 'text-teal-300';
      else if (key === 'role' || key === 'degree') valueColor = 'text-fuchsia-300';
      else if (key === 'candidate' || key === 'status') valueColor = 'text-sky-300';
      else if (key === 'cgpa' || key === 'percentage') valueColor = 'text-orange-300';

      return (
        <>
          <span className="text-zinc-500">{prefix}</span>
          <span className="text-blue-400">{key}</span>
          <span className="text-zinc-500">{colon}</span>
          <span className={valueColor}>{value}</span>
        </>
      );
    }
    
    // Key-only matching (e.g. "experience:")
    const matchKeyOnly = text.match(/^(\s*)([a-z_]+)(:)$/);
    if (matchKeyOnly) {
       const [, prefix, key, colon] = matchKeyOnly;
       return (
        <>
          <span className="text-zinc-500">{prefix}</span>
          <span className="text-blue-400 font-bold">{key}</span>
          <span className="text-zinc-500">{colon}</span>
        </>
      );
    }

    return <span>{text}</span>;
  };

  const diffLines = React.useMemo(() => {
    let lines = [];
    let lCounter = 1;
    let rCounter = 1;
    
    // Header Candidate metadata
    const candName = dashboardInfo?.name || '[Your Name]';
    lines.push({ 
      lNum: lCounter++, 
      rNum: rCounter++, 
      lType: 'ctx', 
      rType: 'ctx', 
      lCode: `candidate: ${candName}`, 
      rCode: `candidate: ${candName}` 
    });

    // Status transition: Student (old) -> Role (new)
    lines.push({ 
      lNum: lCounter++, 
      rNum: rCounter++, 
      lType: 'del', 
      rType: 'add', 
      lCode: 'status: Student', 
      rCode: `status: ${dashboardInfo?.role || 'Security Researcher'}` 
    });

    // Education section header
    lines.push({ 
      lNum: lCounter++, 
      rNum: rCounter++, 
      lType: 'ctx', 
      rType: 'ctx', 
      lCode: 'education:', 
      rCode: 'education:' 
    });

    // Format education entries
    if (educationList && educationList.length > 0) {
      educationList.forEach(ed => {
        const side = ed.side || 'both';
        const rawScore = ed.score || '';
        const scoreFormatted = rawScore.includes(':') ? rawScore : `score: ${rawScore}`;

        if (side === 'left') {
          lines.push({ lNum: lCounter++, rNum: null, lType: 'del', rType: 'emp', lCode: `  - degree: ${ed.degree || ''}`, rCode: '' });
          lines.push({ lNum: lCounter++, rNum: null, lType: 'del', rType: 'emp', lCode: `    institution: ${ed.institution || ''}`, rCode: '' });
          lines.push({ lNum: lCounter++, rNum: null, lType: 'del', rType: 'emp', lCode: `    timeline: ${ed.timeline || ''}`, rCode: '' });
          lines.push({ lNum: lCounter++, rNum: null, lType: 'del', rType: 'emp', lCode: `    ${scoreFormatted}`, rCode: '' });
        } else if (side === 'right') {
          lines.push({ lNum: null, rNum: rCounter++, lType: 'emp', rType: 'add', lCode: '', rCode: `  - degree: ${ed.degree || ''}` });
          lines.push({ lNum: null, rNum: rCounter++, lType: 'emp', rType: 'add', lCode: '', rCode: `    institution: ${ed.institution || ''}` });
          lines.push({ lNum: null, rNum: rCounter++, lType: 'emp', rType: 'add', lCode: '', rCode: `    timeline: ${ed.timeline || ''}` });
          lines.push({ lNum: null, rNum: rCounter++, lType: 'emp', rType: 'add', lCode: ``, rCode: `    ${scoreFormatted}` });
        } else {
          lines.push({ lNum: lCounter++, rNum: rCounter++, lType: 'ctx', rType: 'ctx', lCode: `  - degree: ${ed.degree || ''}`, rCode: `  - degree: ${ed.degree || ''}` });
          lines.push({ lNum: lCounter++, rNum: rCounter++, lType: 'ctx', rType: 'ctx', lCode: `    institution: ${ed.institution || ''}`, rCode: `    institution: ${ed.institution || ''}` });
          lines.push({ lNum: lCounter++, rNum: rCounter++, lType: 'ctx', rType: 'ctx', lCode: `    timeline: ${ed.timeline || ''}`, rCode: `    timeline: ${ed.timeline || ''}` });
          lines.push({ lNum: lCounter++, rNum: rCounter++, lType: 'ctx', rType: 'ctx', lCode: `    ${scoreFormatted}`, rCode: `    ${scoreFormatted}` });
        }
      });
    }

    return lines;
  }, [dashboardInfo, educationList]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 sm:p-6 md:p-10 w-full flex flex-col h-full gap-6 overflow-y-auto">
      <div className="border border-zinc-700 rounded-lg bg-zinc-950 overflow-hidden flex flex-col w-full shadow-2xl shrink-0">
        {/* Diff Header */}
        <div className="bg-zinc-900 border-b border-zinc-700 flex flex-wrap items-center justify-between text-zinc-400 font-mono text-[11px] px-3 sm:px-4 py-2.5 sm:py-3 gap-2">
           <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[10px] sm:text-xs">
             <div className="flex items-center gap-1.5 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800 text-zinc-300">
               <Terminal size={12} className="text-orange-400" />
               <span className="text-orange-400 font-bold">commit:</span>
               <span className="text-zinc-300 font-mono">f84a92e</span>
               <span className="text-zinc-600">|</span>
               <span className="text-emerald-400 font-semibold">main</span>
             </div>
             <div className="flex items-center gap-1.5">
               <div className="w-2 h-2 rounded-full bg-red-500 shrink-0"></div>
               <span className="truncate max-w-[120px] sm:max-w-none text-red-300 font-mono">profile.old.yaml</span>
             </div>
             <span className="text-zinc-600">→</span>
             <div className="flex items-center gap-1.5">
               <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></div>
               <span className="truncate max-w-[120px] sm:max-w-none text-emerald-300 font-mono">profile.new.yaml</span>
             </div>
           </div>
           
           {/* Toggle UI */}
           <div className="flex bg-zinc-950 border border-zinc-700 rounded-md overflow-hidden shrink-0">
             <button 
               onClick={() => setViewMode('split')} 
               className={`px-2.5 sm:px-4 py-1.5 sm:py-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${viewMode === 'split' ? 'bg-zinc-800 text-orange-400 font-bold' : 'text-zinc-500 hover:text-zinc-300'}`}
             >
               Split
             </button>
             <div className="w-px bg-zinc-800"></div>
             <button 
               onClick={() => setViewMode('unified')} 
               className={`px-2.5 sm:px-4 py-1.5 sm:py-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${viewMode === 'unified' ? 'bg-zinc-800 text-orange-400 font-bold' : 'text-zinc-500 hover:text-zinc-300'}`}
             >
               Unified
             </button>
             <div className="w-px bg-zinc-800"></div>
             <button 
               onClick={() => setViewMode('cards')} 
               className={`px-2.5 sm:px-4 py-1.5 sm:py-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${viewMode === 'cards' ? 'bg-zinc-800 text-orange-400 font-bold' : 'text-zinc-500 hover:text-zinc-300'}`}
             >
               Cards
             </button>
           </div>
        </div>

        {/* Mobile Info Hint */}
        {viewMode === 'split' && (
          <div className="md:hidden bg-orange-500/10 border-b border-orange-500/20 px-3 py-1.5 text-[10px] font-mono text-orange-400 flex items-center justify-between">
            <span>⇄ Swipe horizontally to inspect side-by-side comparison</span>
          </div>
        )}

        {/* Diff Viewer Body */}
        <div className="overflow-x-auto w-full">
          {viewMode === 'cards' ? (
            /* Clean Responsive Card Mode - Academic Qualifications & Experience */
            <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Academic Qualifications */}
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-teal-400 mb-3 pb-2 border-b border-zinc-800 uppercase tracking-wider">
                  <BookOpen size={14} />
                  <span>Academic Qualifications</span>
                </div>
                <div className="space-y-3">
                  {educationList.length === 0 ? (
                    <div className="text-zinc-600 font-mono text-xs p-4 text-center border border-dashed border-zinc-800 rounded">
                      No academic qualifications listed
                    </div>
                  ) : (
                    educationList.map((ed, idx) => (
                      <div key={idx} className="border-l-2 border-teal-500/50 pl-3 py-1 bg-zinc-950/40 rounded-r p-2.5">
                        <div className="font-sans font-bold text-sm text-zinc-100">{ed.degree}</div>
                        <div className="font-mono text-xs text-teal-300 mt-0.5">{ed.institution}</div>
                        <div className="flex items-center justify-between mt-2 font-mono text-[11px] text-zinc-400">
                          <span className="text-yellow-400/90">{ed.timeline}</span>
                          <span className="bg-zinc-800 px-2 py-0.5 rounded text-orange-300 font-bold">{ed.score}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Experience & Security Roles */}
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-emerald-400 mb-3 pb-2 border-b border-zinc-800 uppercase tracking-wider">
                  <Terminal size={14} />
                  <span>Experience & Security Roles</span>
                </div>
                <div className="space-y-3">
                  {experiences.map((exp, idx) => (
                    <div key={idx} className="border-l-2 border-emerald-500/50 pl-3 py-1 bg-zinc-950/40 rounded-r p-2.5">
                      <div className="font-sans font-bold text-sm text-zinc-100">{exp.role}</div>
                      <div className="font-mono text-xs text-emerald-300 mt-0.5">{exp.company}</div>
                      <div className="font-mono text-[11px] text-yellow-400/90 mt-2">{exp.period}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : viewMode === 'split' ? (
            /* Split View with Horizontal Scroll Container */
            <table className="w-full text-left font-mono text-[11px] sm:text-[11.5px] whitespace-pre border-collapse min-w-[700px]">
              <colgroup>
                <col style={{ width: '36px' }} />
                <col style={{ width: 'calc(50% - 36px)' }} />
                <col style={{ width: '36px' }} />
                <col style={{ width: 'calc(50% - 36px)' }} />
              </colgroup>
              <tbody>
                {diffLines.map((line, i) => (
                  <tr key={i} className="group hover:bg-zinc-800/30">
                    {/* LEFT SIDE - Line Number */}
                    <td className={`text-right pr-2 py-1 select-none border-r border-zinc-800 text-[10px] ${
                      line.lType === 'del' ? 'bg-[#3f191a] text-[#f47067] border-[#3f191a]' :
                      line.lType === 'emp' ? 'bg-zinc-900/30' : 'bg-zinc-900/50 text-zinc-600'
                    }`}>
                      {line.lNum || ''}
                    </td>
                    {/* LEFT SIDE - Code */}
                    <td className={`pl-2 sm:pl-4 py-1 pr-2 overflow-hidden text-ellipsis ${
                      line.lType === 'del' ? 'bg-[#2b1112]' :
                      line.lType === 'emp' ? 'bg-zinc-900/30' : ''
                    }`}>
                      {line.lType === 'del' && <span className="inline-block w-3 sm:w-4 text-red-500 select-none">-</span>}
                      {line.lType === 'ctx' && <span className="inline-block w-3 sm:w-4 select-none"> </span>}
                      {renderHighlighted(line.lCode)}
                    </td>

                    {/* RIGHT SIDE - Line Number */}
                    <td className={`text-right pr-2 py-1 select-none border-r border-zinc-800 border-l border-zinc-800 text-[10px] ${
                      line.rType === 'add' ? 'bg-[#133a20] text-[#56d364] border-[#133a20]' :
                      line.rType === 'emp' ? 'bg-zinc-900/30' : 'bg-zinc-900/50 text-zinc-600'
                    }`}>
                      {line.rNum || ''}
                    </td>
                    {/* RIGHT SIDE - Code */}
                    <td className={`pl-2 sm:pl-4 py-1 pr-2 overflow-hidden text-ellipsis ${
                      line.rType === 'add' ? 'bg-[#0d2b18]' :
                      line.rType === 'emp' ? 'bg-zinc-900/30' : ''
                    }`}>
                      {line.rType === 'add' && <span className="inline-block w-3 sm:w-4 text-emerald-500 select-none">+</span>}
                      {line.rType === 'ctx' && <span className="inline-block w-3 sm:w-4 select-none"> </span>}
                      {renderHighlighted(line.rCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            /* Unified View */
            <table className="w-full text-left font-mono text-[11px] sm:text-[11.5px] whitespace-pre border-collapse min-w-full">
              <colgroup>
                <col style={{ width: '32px' }} />
                <col style={{ width: '32px' }} />
                <col style={{ width: 'auto' }} />
              </colgroup>
              <tbody>
                {diffLines.flatMap((line, i) => {
                  const rows = [];
                  if (line.lType === 'del') {
                    rows.push(
                      <tr key={`${i}-del`} className="bg-[#2b1112] hover:bg-[#3f191a]/80">
                        <td className="text-right pr-1.5 sm:pr-2 py-1 select-none border-r border-[#3f191a] bg-[#3f191a] text-[#f47067] text-[10px]">{line.lNum}</td>
                        <td className="text-right pr-1.5 sm:pr-2 py-1 select-none border-r border-[#3f191a] bg-[#3f191a] text-[10px]"></td>
                        <td className="pl-2 sm:pl-4 py-1 text-zinc-300 break-words whitespace-pre-wrap"><span className="inline-block w-3 sm:w-4 text-red-500 select-none">-</span>{renderHighlighted(line.lCode)}</td>
                      </tr>
                    );
                  }
                  if (line.rType === 'add') {
                    rows.push(
                      <tr key={`${i}-add`} className="bg-[#0d2b18] hover:bg-[#133a20]/80">
                        <td className="text-right pr-1.5 sm:pr-2 py-1 select-none border-r border-[#133a20] bg-[#133a20] text-[10px]"></td>
                        <td className="text-right pr-1.5 sm:pr-2 py-1 select-none border-r border-[#133a20] bg-[#133a20] text-[#56d364] text-[10px]">{line.rNum}</td>
                        <td className="pl-2 sm:pl-4 py-1 text-zinc-200 break-words whitespace-pre-wrap"><span className="inline-block w-3 sm:w-4 text-emerald-500 select-none">+</span>{renderHighlighted(line.rCode)}</td>
                      </tr>
                    );
                  }
                  if (line.lType === 'ctx' && line.rType === 'ctx') {
                    rows.push(
                      <tr key={`${i}-ctx`} className="hover:bg-zinc-800/30">
                        <td className="text-right pr-1.5 sm:pr-2 py-1 select-none border-r border-zinc-800 bg-zinc-900/50 text-zinc-600 text-[10px]">{line.lNum}</td>
                        <td className="text-right pr-1.5 sm:pr-2 py-1 select-none border-r border-zinc-800 bg-zinc-900/50 text-zinc-600 text-[10px]">{line.rNum}</td>
                        <td className="pl-2 sm:pl-4 py-1 text-zinc-300 break-words whitespace-pre-wrap"><span className="inline-block w-3 sm:w-4 select-none"> </span>{renderHighlighted(line.lCode)}</td>
                      </tr>
                    );
                  }
                  return rows;
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Clean custom markdown formatter for writeups & markup lists
function FormattedArticleContent({ content }: { content: string }) {
  return (
    <div className="space-y-4 text-zinc-300">
      <ReactMarkdown
        components={{
          h2: ({node, ...props}) => <h2 {...props} className="font-sans font-bold text-xl text-zinc-100 mt-6 mb-2 border-b border-zinc-800 pb-1" />,
          h3: ({node, ...props}) => <h3 {...props} className="font-sans font-bold text-lg text-zinc-100 mt-6 mb-2 border-b border-zinc-800 pb-1" />,
          p: ({node, ...props}) => <p {...props} className="leading-relaxed mb-4" />,
          a: ({node, ...props}) => <a {...props} className="text-orange-400 hover:text-orange-300 underline underline-offset-2 decoration-orange-500/30" target="_blank" rel="noreferrer" />,
          img: ({node, ...props}) => <img {...props} className="max-w-full h-auto mx-auto rounded-xl border border-zinc-800/80 shadow-2xl my-6 object-contain max-h-[300px] md:max-h-[500px]" />,
          ul: ({node, ...props}) => <ul {...props} className="space-y-2 list-disc list-outside text-zinc-300 ml-5 mb-4" />,
          ol: ({node, ...props}) => <ol {...props} className="space-y-2 list-decimal list-outside text-zinc-300 ml-5 mb-4" />,
          li: ({node, ...props}) => <li {...props} className="text-zinc-300" />,
          strong: ({node, ...props}) => <strong {...props} className="text-zinc-100 font-bold" />,
          code: ({node, className, children, ...props}: any) => {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !String(children).includes('\n');
            if (isInline) {
              return <code {...props} className="font-mono text-xs text-orange-300 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800">{children}</code>;
            }
            return (
              <div className="border border-zinc-800 bg-zinc-950 rounded-lg p-4 font-mono text-xs overflow-x-auto text-orange-300 my-4 scrollbar-hide">
                <pre className="whitespace-pre-wrap"><code {...props} className={className}>{children}</code></pre>
              </div>
            );
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export function Journey() {
  const { data } = useData();
  const experience = data?.experience || [];
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-10 w-full">
      <div className="border border-zinc-700 rounded-md overflow-hidden overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-zinc-800/80 text-zinc-500 uppercase tracking-wide text-[10px] border-b border-zinc-700">
            <tr><th className="p-3 w-6"></th><th className="p-3">Time</th><th className="p-3">Tool</th><th className="p-3">Entry</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {(experience || []).map((e,i) => (
              <ExpandRow key={i} render={(open) => (
                <>
                  <td className="p-3 text-zinc-500 text-center"><span className={`inline-block transition-transform ${open?'rotate-90':''}`}>▸</span></td>
                  <td className="p-3 text-zinc-400">{e.time}</td>
                  <td className="p-3 text-emerald-400 font-bold">[{e.tool}]</td>
                  <td className="p-3 text-zinc-200">{e.entry}</td>
                  <td className={`p-3 font-bold ${e.status.startsWith('2') ? 'text-emerald-400' : 'text-zinc-500'}`}>{e.status}</td>
                </>
              )}>
                <div className="p-4 bg-zinc-900/50 border-t border-zinc-700/50 border-dashed text-zinc-400 text-[13px] font-body leading-relaxed" dangerouslySetInnerHTML={{__html: e.detail}} />
              </ExpandRow>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}

export function Blog() {
  const { data } = useData();
  const posts = data?.posts || [];
  const dashboardInfo = data?.dashboardInfo || {} as any;
  const [selectedPostIndex, setSelectedPostIndex] = useState<number | null>(null);
  const [installedPosts, setInstalledPosts] = useState<Set<number>>(() => {
    try {
      const saved = localStorage.getItem('installed_bapps');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState<'top' | 'bottom' | null>(null);

  // Close share menu on click outside (simple global click listener)
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.share-menu-container')) {
        setShareMenuOpen(null);
      }
    };
    if (shareMenuOpen) {
      document.addEventListener('click', handleGlobalClick);
    }
    return () => document.removeEventListener('click', handleGlobalClick);
  }, [shareMenuOpen]);

  // Scroll to top whenever selected article changes
  useEffect(() => {
    if (selectedPostIndex !== null) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedPostIndex]);

  const [installingIndex, setInstallingIndex] = useState<number | null>(null);

  const toggleInstall = (index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    // If it's already installed, let's remove it instantly
    if (installedPosts.has(index)) {
      setInstalledPosts(prev => {
        const next = new Set(prev);
        next.delete(index);
        try {
          localStorage.setItem('installed_bapps', JSON.stringify(Array.from(next)));
        } catch {}
        return next;
      });
      return;
    }

    // Simulate installation delay for animation
    setInstallingIndex(index);
    setTimeout(() => {
      setInstalledPosts(prev => {
        const next = new Set(prev);
        next.add(index);
        try {
          localStorage.setItem('installed_bapps', JSON.stringify(Array.from(next)));
        } catch {}
        return next;
      });
      setInstallingIndex(null);
    }, 1500); // 1.5 seconds mock installation
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    set.add('All');
    posts.forEach((p: any) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.map((p: any, originalIndex: number) => ({ ...p, originalIndex })).filter((p: any) => {
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        p.name.toLowerCase().includes(q) || 
        p.meta.toLowerCase().includes(q) || 
        p.excerpt.toLowerCase().includes(q) ||
        (p.tags && p.tags.some((t: string) => t.toLowerCase().includes(q)));
      return matchesCategory && matchesSearch;
    });
  }, [posts, searchQuery, selectedCategory]);

  const handleCopyLink = (postTitle: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/#blog?title=${encodeURIComponent(postTitle)}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // If a post is selected, render the dedicated in-app Reader page
  if (selectedPostIndex !== null && posts[selectedPostIndex]) {
    const currentPost = posts[selectedPostIndex];
    const isInstalled = installedPosts.has(selectedPostIndex);
    const hasNext = selectedPostIndex < posts.length - 1;
    const hasPrev = selectedPostIndex > 0;
    const prevInstalled = hasPrev && installedPosts.has(selectedPostIndex - 1);
    const nextInstalled = hasNext && installedPosts.has(selectedPostIndex + 1);

    const shareUrl = `${window.location.origin}/#blog?title=${encodeURIComponent(currentPost.name)}`;
    const shareText = `Check out this security research: ${currentPost.name}`;

    const renderShareMenu = (position: 'top' | 'bottom') => (
      <AnimatePresence>
        {shareMenuOpen === position && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className={`absolute ${position === 'top' ? 'top-full mt-2' : 'bottom-full mb-2'} left-0 md:left-auto md:right-0 w-48 bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl z-50 overflow-hidden font-mono text-left`}
          >
            <div className="flex flex-col">
              <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" onClick={() => setShareMenuOpen(null)} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-800 text-zinc-300 hover:text-orange-400 transition-colors text-xs border-b border-zinc-800">
                <Twitter className="w-3.5 h-3.5" />
                <span>Share on X</span>
              </a>
              <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer" onClick={() => setShareMenuOpen(null)} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-800 text-zinc-300 hover:text-orange-400 transition-colors text-xs border-b border-zinc-800">
                <Linkedin className="w-3.5 h-3.5" />
                <span>Share on LinkedIn</span>
              </a>
              <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`} target="_blank" rel="noreferrer" onClick={() => setShareMenuOpen(null)} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-800 text-zinc-300 hover:text-orange-400 transition-colors text-xs border-b border-zinc-800">
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Send via WhatsApp</span>
              </a>
              <button onClick={(e) => { e.stopPropagation(); handleCopyLink(currentPost.name); setShareMenuOpen(null); }} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-800 text-zinc-300 hover:text-orange-400 transition-colors text-xs w-full text-left">
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    );

    // Color theme configuration per article
    const theme = currentPost.colorScheme || 'orange';
    const colorStyles = {
      orange: {
        badge: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
        border: 'border-orange-500',
        glow: 'bg-orange-500/5',
        accentText: 'text-orange-400',
        avatar: 'bg-orange-500/20 text-orange-400 border-orange-500/40'
      },
      emerald: {
        badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        border: 'border-emerald-500',
        glow: 'bg-emerald-500/5',
        accentText: 'text-emerald-400',
        avatar: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
      },
      sky: {
        badge: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
        border: 'border-sky-500',
        glow: 'bg-sky-500/5',
        accentText: 'text-sky-400',
        avatar: 'bg-sky-500/20 text-sky-400 border-sky-500/40'
      },
      red: {
        badge: 'bg-red-500/15 text-red-400 border-red-500/30',
        border: 'border-red-500',
        glow: 'bg-red-500/5',
        accentText: 'text-red-400',
        avatar: 'bg-red-500/20 text-red-400 border-red-500/40'
      },
      purple: {
        badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
        border: 'border-purple-500',
        glow: 'bg-purple-500/5',
        accentText: 'text-purple-400',
        avatar: 'bg-purple-500/20 text-purple-400 border-purple-500/40'
      }
    }[theme as 'orange' | 'emerald' | 'sky' | 'red' | 'purple'] || {
      badge: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
      border: 'border-orange-500',
      glow: 'bg-orange-500/5',
      accentText: 'text-orange-400',
      avatar: 'bg-orange-500/20 text-orange-400 border-orange-500/40'
    };

    return (
      <motion.div 
        key={`article-${selectedPostIndex}-${currentPost.name}`}
        initial={{ opacity: 0, y: 15 }} 
        animate={{ opacity: 1, y: 0 }} 
        exit={{ opacity: 0, y: -15 }}
        className="p-4 sm:p-6 md:p-8 w-full flex flex-col gap-6"
      >
        {/* Top Sticky Navigation Bar */}
        <div className="sticky top-0 z-20 border border-zinc-700 bg-zinc-950/90 backdrop-blur-md rounded-lg p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedPostIndex(null)}
              className="font-mono text-xs font-bold px-3 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 hover:border-orange-500/60 flex items-center gap-1.5 transition-all group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-orange-400" />
              <span>Back to Articles Feed</span>
            </button>
            
            <div className="hidden md:flex items-center gap-2 font-mono text-[11px] text-zinc-500">
              <span>Extender</span>
              <span>/</span>
              <span>Research Articles</span>
              <span>/</span>
              <span className={`${colorStyles.accentText} font-semibold truncate max-w-[260px]`}>{currentPost.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <div className="relative share-menu-container">
              <button
                onClick={(e) => { e.stopPropagation(); setShareMenuOpen(shareMenuOpen === 'top' ? null : 'top'); }}
                className="px-3 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 hover:border-zinc-600 flex items-center gap-1.5 transition-colors"
                title="Share article"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5 text-zinc-400" />}
                <span>{copiedLink ? 'Link Copied!' : 'Share Article'}</span>
              </button>
              {renderShareMenu('top')}
            </div>

            <button
              onClick={() => toggleInstall(selectedPostIndex)}
              disabled={installingIndex === selectedPostIndex}
              className={`font-bold px-3 py-1.5 rounded border transition-all flex items-center gap-1.5 ${
                installingIndex === selectedPostIndex
                  ? 'bg-orange-500/10 border-orange-500/30 text-orange-400 cursor-wait'
                  : isInstalled 
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400' 
                    : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-orange-500/50'
              }`}
            >
              {installingIndex === selectedPostIndex ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isInstalled ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Download className={`w-3.5 h-3.5 ${colorStyles.accentText}`} />
              )}
              <span>
                {installingIndex === selectedPostIndex 
                  ? 'Installing...' 
                  : isInstalled ? 'Installed ✓' : 'Install'}
              </span>
            </button>
          </div>
        </div>

        {/* Full Article Content */}
        <article className="border border-zinc-700 bg-zinc-900/60 rounded-xl overflow-hidden shadow-2xl">
          {/* Article Hero Banner */}
          <div className="p-6 sm:p-8 md:p-10 border-b border-zinc-800 bg-gradient-to-b from-zinc-900 via-zinc-900/90 to-zinc-950/80 relative">
            <div className={`absolute top-0 right-0 w-64 h-64 ${colorStyles.glow} rounded-full blur-3xl pointer-events-none`} />
            
            <div className="space-y-4 relative z-10">
              {/* Category & Status Pills */}
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                <span className={`px-2.5 py-1 rounded ${colorStyles.badge} font-bold uppercase tracking-wider`}>
                  {currentPost.category || 'Security Writeup'}
                </span>
                <span className="px-2.5 py-1 rounded bg-zinc-950 text-zinc-400 border border-zinc-800 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-zinc-500" />
                  {currentPost.meta || 'Published Article'}
                </span>
                {isInstalled && (
                  <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Active In Burp Extender
                  </span>
                )}
                <span className="px-2.5 py-1 rounded bg-red-500/10 text-red-400 border border-red-500/30 font-mono font-bold">
                  CVSS 8.8 // High Impact
                </span>
              </div>

              {/* Title */}
              <h1 className="font-sans font-bold text-2xl sm:text-3xl md:text-4xl text-zinc-100 leading-snug tracking-tight text-balance mt-2 mb-4">
                {currentPost.name}
              </h1>

              {/* Sub-excerpt Abstract */}
              <div className={`p-4 sm:p-5 border-l-2 ${colorStyles.border} bg-zinc-950/60 rounded-r-xl shadow-inner mb-6`}>
                <p className="text-zinc-300 text-sm sm:text-base leading-relaxed font-sans">
                  {currentPost.excerpt}
                </p>
              </div>

              {/* Author & Tag Meta Bar */}
              <div className="pt-5 mt-2 flex flex-wrap items-center justify-between gap-5 border-t border-zinc-800/80 font-mono text-[11px]">
                <div className="flex items-center gap-2.5 text-zinc-300">
                  <div className={`w-7 h-7 rounded-full ${colorStyles.avatar} flex items-center justify-center font-bold text-xs overflow-hidden shrink-0`}>
                    {dashboardInfo?.avatarUrl ? (
                      <img src={dashboardInfo.avatarUrl} alt="Author" className="w-full h-full object-cover" />
                    ) : (
                      (currentPost.author || dashboardInfo?.name || 'G')[0]
                    )}
                  </div>
                  <div>
                    <span className="font-bold text-zinc-200">{currentPost.author || dashboardInfo?.name || 'Gowtham'}</span>
                    <span className="text-zinc-500 block text-[10px]">Bug Hunter</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(currentPost.tags || ['Web Security', 'Burp Suite', 'Vulnerability Research']).map((t: string) => (
                    <span key={t} className="px-2 py-0.5 rounded bg-zinc-950 text-zinc-400 border border-zinc-800 text-[10px]">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Article Detailed Body */}
          <div className="p-6 sm:p-8 md:p-10 space-y-10 font-body text-zinc-300 text-[14.5px] leading-relaxed">
            
            {/* Section 1: Executive Summary & Threat Profile */}
            <section className="space-y-3">
              <div className={`flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider ${colorStyles.accentText}`}>
                <Terminal className="w-4 h-4" />
                <span>01 // Executive Summary & Threat Profile</span>
              </div>
              <p className="whitespace-pre-line leading-relaxed">
                {currentPost.threatSummary || "During targeted penetration assessments and continuous security research, complex authorization logic frequently suffers from subtle discrepancies between frontend state representations and backend permission enforcement. In modern decoupled microservice architectures, developers often rely heavily on client-side routing guards or gateway tokens while failing to strictly validate resource ownership at the data access layer."}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4 font-mono text-xs">
                <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-3">
                  <span className="text-zinc-500 uppercase text-[9.5px] block">Attack Vector</span>
                  <span className="font-bold text-zinc-200 mt-1 block">{currentPost.category || "Broken Object Level Auth"}</span>
                </div>
                <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-3">
                  <span className="text-zinc-500 uppercase text-[9.5px] block">Prerequisites</span>
                  <span className="font-bold text-zinc-200 mt-1 block">Low-privileged Authenticated Session</span>
                </div>
                <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-3">
                  <span className="text-zinc-500 uppercase text-[9.5px] block">Business Risk</span>
                  <span className="font-bold text-red-400 mt-1 block">Unauthorized Data Exfiltration / PII Leak</span>
                </div>
              </div>
            </section>

            {/* Strict Installation Lockout Gate for Uninstalled BApps */}
            {!isInstalled ? (
              <div className="border border-orange-500/30 bg-zinc-950/95 rounded-xl p-8 sm:p-10 text-center space-y-5 my-6 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-48 h-48 bg-orange-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="w-16 h-16 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center mx-auto text-orange-400">
                  <Lock className="w-8 h-8" />
                </div>
                
                <div className="max-w-md mx-auto space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-mono text-[10.5px] font-bold uppercase">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Extension Not Installed</span>
                  </div>
                  <h3 className="font-sans font-bold text-xl sm:text-2xl text-zinc-100 mt-2">
                    Unlock Full Research & PoCs
                  </h3>
                  <p className="font-mono text-xs text-zinc-400 leading-relaxed">
                    The vulnerability analysis, interactive Burp HTTP repeater captures, and remediation codebase are protected. Install the <strong className="text-orange-400 font-semibold">"{currentPost.name}"</strong> extension package to access the full writeup.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => toggleInstall(selectedPostIndex)}
                    className="font-mono text-xs font-bold px-6 py-3 rounded-lg bg-orange-500 hover:bg-orange-400 text-zinc-950 border border-orange-400 transition-all inline-flex items-center gap-2 shadow-[0_0_20px_rgba(249,115,22,0.4)]"
                  >
                    <Download className="w-4 h-4" />
                    <span>Install Extension to Unlock (100% Free)</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Section 2: Technical Deep Dive & Content */}
                <section className="space-y-3">
                  <div className={`flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider ${colorStyles.accentText}`}>
                    <ShieldAlert className="w-4 h-4" />
                    <span>02 // Vulnerability Analysis & Discovery Phase</span>
                  </div>
                  
                  {currentPost.content ? (
                    <FormattedArticleContent content={currentPost.content} />
                  ) : (
                    <>
                      <p>
                        Initial automated crawlers often report clean endpoints due to CSRF tokens and opaque GUID parameters. However, manual parameter tampering and protocol manipulation reveal that the backend query resolver treats JSON object arrays and query string parameter pollution inconsistently.
                      </p>
                      <ul className="space-y-2 list-disc list-inside text-zinc-300 pl-2">
                        <li><strong className="text-zinc-100">Step 1: Passive Traffic Interception:</strong> Proxied HTTP transactions via Burp Suite to isolate tenant boundary identifiers.</li>
                        <li><strong className="text-zinc-100">Step 2: Type Coercion & Array Splitting:</strong> Substituted scalar integer parameters with JSON array wrappers <code className="font-mono text-xs text-orange-300 bg-zinc-950 px-1 py-0.5 rounded">["target_id", 0]</code> to trigger SQL / NoSQL type juggling.</li>
                        <li><strong className="text-zinc-100">Step 3: Response State Differential:</strong> Observed 200 OK status codes returning neighboring tenant billing records without authorization challenge.</li>
                      </ul>
                    </>
                  )}
                </section>

                {/* Section 3: Interactive Proof of Concept Log */}
                {(currentPost.pocRequest || currentPost.pocResponse) ? (
                  <section className="space-y-3">
                    <div className={`flex items-center justify-between flex-wrap gap-2 font-mono text-xs font-bold uppercase tracking-wider ${colorStyles.accentText}`}>
                      <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4" />
                        <span>03 // Proof of Concept (PoC) HTTP Transaction</span>
                      </div>
                      <span className="text-[10px] text-zinc-500 font-normal">Burp Suite Repeater Capture</span>
                    </div>

                    {/* Raw Request / Response Inspector */}
                    <div className="border border-zinc-700 bg-zinc-950 rounded-lg overflow-hidden font-mono text-xs">
                      {currentPost.pocRequest && (
                        <>
                          <div className="bg-zinc-800/80 px-4 py-2 border-b border-zinc-700 flex items-center justify-between text-zinc-300 text-[11px]">
                            <span className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-red-400" />
                              <span>Manipulated Request Payload</span>
                            </span>
                            <span className="text-orange-400 font-semibold">PoC Attack Vector</span>
                          </div>
                          <pre className="p-4 overflow-x-auto text-zinc-300 leading-relaxed font-mono whitespace-pre-wrap">
                            {currentPost.pocRequest}
                          </pre>
                        </>
                      )}

                      {currentPost.pocResponse && (
                        <>
                          <div className="bg-zinc-800/80 px-4 py-2 border-t border-b border-zinc-700 flex items-center justify-between text-zinc-300 text-[11px]">
                            <span className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-emerald-400" />
                              <span>Target Server Response</span>
                            </span>
                            <span className="text-emerald-400 font-semibold">200 OK (Exploit Verified)</span>
                          </div>
                          <pre className="p-4 overflow-x-auto text-emerald-400/90 leading-relaxed font-mono whitespace-pre-wrap bg-zinc-950/80">
                            {currentPost.pocResponse}
                          </pre>
                        </>
                      )}
                    </div>
                  </section>
                ) : null}

                {/* Section 4: Remediation Roadmap */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>04 // Remediation & Secure Architecture Pattern</span>
                  </div>
                  <p>
                    To permanently eliminate this attack vector, access controls must be enforced at the domain repository layer using contextual session bindings rather than trusting raw client parameter values:
                  </p>

                  <div className="border border-zinc-700 bg-zinc-950 rounded-lg p-4 font-mono text-xs space-y-2 overflow-x-auto">
                    <div className="text-zinc-500">// Secure Pattern: Strict Principal & Tenant Validation</div>
                    <pre className="text-emerald-400 leading-relaxed whitespace-pre-wrap">
                      {currentPost.remediation || `async function getBillingExport(ctx: RequestContext, targetAccountId: string) {
  // 1. Resolve principal from authenticated cryptographically signed session
  const currentUser = ctx.auth.user;
  
  // 2. Enforce explicit organization tenancy boundary
  const account = await db.accounts.findUnique({
    where: { id: targetAccountId, organizationId: currentUser.organizationId }
  });

  if (!account) {
    throw new ForbiddenError("Resource access denied for tenant principal.");
  }
  return generateBillingExport(account);
}`}
                    </pre>
                  </div>
                </section>
              </>
            )}

            {/* Author Footer Card */}
            <div className="border border-zinc-800 bg-zinc-950/80 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4 text-center sm:text-left">
                <div className={`w-14 h-14 rounded-full ${colorStyles.avatar} border-2 flex items-center justify-center font-bold text-xl overflow-hidden shrink-0`}>
                  {dashboardInfo?.avatarUrl ? (
                    <img src={dashboardInfo.avatarUrl} alt="Author" className="w-full h-full object-cover" />
                  ) : (
                    (currentPost.author || dashboardInfo?.name || 'G')[0]
                  )}
                </div>
                <div>
                  <h4 className="font-sans font-bold text-base text-zinc-100">
                    Written by {currentPost.author || dashboardInfo?.name || 'Gowtham'}
                  </h4>
                  <p className="font-mono text-xs text-zinc-400 mt-0.5">
                    Bug Hunter
                  </p>
                </div>
              </div>

              <div className="relative share-menu-container">
                <button
                  onClick={(e) => { e.stopPropagation(); setShareMenuOpen(shareMenuOpen === 'bottom' ? null : 'bottom'); }}
                  className={`font-mono text-xs px-4 py-2 rounded bg-zinc-900 hover:bg-zinc-800 ${colorStyles.accentText} border border-zinc-700 hover:border-zinc-500 flex items-center gap-2 transition-all shrink-0`}
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Research</span>
                </button>
                {renderShareMenu('bottom')}
              </div>
            </div>
          </div>

          {/* Article Navigation Footer */}
          <div className="p-4 sm:p-6 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between font-mono text-xs">
            {hasPrev ? (
              <button
                onClick={() => setSelectedPostIndex(selectedPostIndex - 1)}
                className="px-4 py-2 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 hover:border-zinc-600 flex items-center gap-2 transition-colors group"
              >
                <ArrowLeft className={`w-4 h-4 ${colorStyles.accentText}`} />
                <span className="flex items-center gap-1.5">
                  <span>Previous Post</span>
                  {prevInstalled ? (
                    <span className="text-[10px] text-emerald-400 font-bold">(Installed ✓)</span>
                  ) : (
                    <span className="text-[10px] text-amber-400 font-bold flex items-center gap-0.5"><Lock className="w-2.5 h-2.5" /> (Locked)</span>
                  )}
                </span>
              </button>
            ) : <div />}

            <button
              onClick={() => setSelectedPostIndex(null)}
              className="px-4 py-2 rounded bg-zinc-900 text-zinc-300 border border-zinc-700 hover:border-zinc-500 transition-colors"
            >
              View All Articles
            </button>

            {hasNext ? (
              <button
                onClick={() => setSelectedPostIndex(selectedPostIndex + 1)}
                className="px-4 py-2 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 hover:border-zinc-600 flex items-center gap-2 transition-colors group"
              >
                <span className="flex items-center gap-1.5">
                  <span>Next Post</span>
                  {nextInstalled ? (
                    <span className="text-[10px] text-emerald-400 font-bold">(Installed ✓)</span>
                  ) : (
                    <span className="text-[10px] text-amber-400 font-bold flex items-center gap-0.5"><Lock className="w-2.5 h-2.5" /> (Locked)</span>
                  )}
                </span>
                <ArrowRight className={`w-4 h-4 ${colorStyles.accentText}`} />
              </button>
            ) : <div />}
          </div>
        </article>
      </motion.div>
    );
  }

  // Research Articles Feed / Main Blog List View
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 sm:p-6 md:p-8 w-full flex flex-col gap-6">
      
      {/* Clean Search Bar Top Area */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search writeups, exploit methodologies, and tags..."
            className="w-full bg-zinc-900/80 border border-zinc-700 focus:border-orange-500 rounded-lg pl-10 pr-10 py-2.5 text-xs font-mono text-zinc-200 placeholder:text-zinc-500 outline-none transition-colors shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Posts Cards Grid */}
      <div className="space-y-4">
        {filteredPosts.length > 0 ? (
          filteredPosts.map((post: any, i: number) => {
            const isInstalled = installedPosts.has(post.originalIndex);

            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="border border-zinc-700 bg-zinc-900/60 hover:border-zinc-500 rounded-lg overflow-hidden transition-all shadow-md group"
              >
                {/* Header Strip */}
                <div className="bg-zinc-800/80 px-4 py-2.5 border-b border-zinc-700 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500" />
                    <span className="font-bold text-zinc-200 uppercase tracking-wide">
                      {post.category || 'Security Writeup'}
                    </span>
                    <span className="text-zinc-600">|</span>
                    <span className="text-zinc-400">{post.meta}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => toggleInstall(post.originalIndex, e)}
                      disabled={installingIndex === post.originalIndex}
                      className={`font-bold px-3 py-1 rounded border transition-all flex items-center gap-1.5 text-[10.5px] ${
                        installingIndex === post.originalIndex
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400 cursor-wait'
                          : isInstalled
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                            : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                      }`}
                    >
                      {installingIndex === post.originalIndex ? (
                        <Loader2 className="w-3 h-3 animate-spin text-orange-400" />
                      ) : isInstalled ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Download className="w-3 h-3 text-orange-400" />
                      )}
                      <span>
                        {installingIndex === post.originalIndex 
                          ? 'Installing...' 
                          : isInstalled ? 'Installed ✓' : 'Install'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Card Main Body */}
                <div className="p-5 flex flex-col gap-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <h3 
                        onClick={() => {
                          if (isInstalled) {
                            setSelectedPostIndex(post.originalIndex);
                          }
                        }}
                        className={`font-sans font-bold text-base sm:text-lg transition-colors ${
                          isInstalled 
                            ? 'text-zinc-100 group-hover:text-orange-400 cursor-pointer' 
                            : 'text-zinc-200 cursor-default'
                        }`}
                      >
                        {post.name}
                      </h3>
                      <p className="text-zinc-400 text-xs sm:text-[13px] leading-relaxed font-body mt-1.5">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  {/* Tags & Action Row */}
                  <div className="pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(post.tags || ['Security', 'BurpSuite', 'Web']).map((tag: string) => (
                        <span
                          key={tag}
                          className="font-mono text-[10px] px-2 py-0.5 rounded bg-zinc-950 text-zinc-400 border border-zinc-800"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    {/* Conditional Action: Only revealed when installed */}
                    {isInstalled ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex items-center gap-2"
                      >
                        <button
                          onClick={() => setSelectedPostIndex(post.originalIndex)}
                          className="font-mono text-xs font-bold px-4 py-2 rounded bg-orange-500 hover:bg-orange-400 text-zinc-950 border border-orange-400 transition-all flex items-center gap-2 shadow-[0_0_12px_rgba(249,115,22,0.3)] animate-pulse"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Read Full Research Article</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    ) : (
                      <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500 bg-zinc-950/60 px-3 py-1.5 rounded border border-zinc-800/80">
                        <Lock className="w-3.5 h-3.5 text-zinc-600" />
                        <span>Click <strong className="text-orange-400 font-semibold">"Install"</strong> above to unlock article</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="border border-dashed border-zinc-800 rounded-lg p-10 text-center font-mono text-xs text-zinc-500 bg-zinc-950/40">
            No research writeups matched "{searchQuery}".
          </div>
        )}
      </div>
    </motion.div>
  );
}

// Helpers
const ExpandRow: React.FC<{ render: (open:boolean)=>React.ReactNode, children: React.ReactNode }> = ({ render, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <tr onClick={()=>setOpen(!open)} className="cursor-pointer hover:bg-zinc-800/50 transition-colors">
        {render(open)}
      </tr>
      {open && (
        <tr>
          <td colSpan={10} className="p-0 bg-[#0a0a0d]">
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ type: "spring", damping: 20, stiffness: 150 }}
              className="overflow-hidden"
            >
              {children}
            </motion.div>
          </td>
        </tr>
      )}
    </>
  );
};

