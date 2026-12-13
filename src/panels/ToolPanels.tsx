import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useHistoryModal } from '../hooks/useHistoryModal';
import ReactMarkdown from 'react-markdown';
import { 
  ArrowUpDown, 
  Briefcase, 
  Award, 
  Calendar, 
  ShieldCheck, 
  CheckCircle2, 
  ExternalLink, 
  Eye, 
  Search, 
  Terminal, 
  Building2, 
  Sparkles, 
  Clock, 
  ChevronRight, 
  X,
  Layers,
  Filter,
  Play,
  TerminalSquare,
  FileCode,
  FolderOpen,
  ChevronDown,
  Maximize2,
  Minimize2,
  Check
} from 'lucide-react';
import { Eyebrow } from './CorePanels';
import { useData } from '../context/DataContext';
import { getSafeHttpUrl, getSafeMediaUrl, getSafeGoogleDrivePreviewUrl } from '../utils/url';

const autoStatus = (level: string, currentStatus?: string) => {
  const normStatus = (currentStatus || '').trim();
  const normLevel = (level || '').toLowerCase().trim();
  
  // If no status is set, or it starts with "200 " (e.g. "200 Verified", "200 Active", "200 OK"), automatically generate it from the rating level
  if (!normStatus || normStatus.startsWith('200 ')) {
    if (normLevel.includes('strong') || normLevel.includes('master') || normLevel.includes('expert') || normLevel.includes('critical') || normLevel.includes('pro')) {
      return '200 OK';
    }
    if (normLevel.includes('good') || normLevel.includes('comfortable') || normLevel.includes('high')) {
      return '201 Created';
    }
    if (normLevel.includes('medium') || normLevel.includes('better') || normLevel.includes('adjust') || normLevel.includes('moderate') || normLevel.includes('med')) {
      return '302 Found';
    }
    if (normLevel.includes('basic') || normLevel.includes('low') || normLevel.includes('info')) {
      return '403 Forbidden';
    }
    return '200 OK';
  }
  
  // Otherwise respect any custom, specific code typed by the user (e.g. 404, 500, etc.)
  return normStatus;
};


export function Projects() {
  const { data } = useData();
  const projects = data?.projects || [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [status, setStatus] = useState<string>('—');
  const [resText, setResText] = useState('Click Send to fetch the response.');
  const p = (projects && projects[activeIdx]) || {
    name: 'Untitled Project',
    tag: 'Web Security',
    req: 'GET /projects HTTP/1.1\nHost: target.local',
    res: 'HTTP/1.1 200 OK\n\n[Project ready]'
  };

  const [viewProjectModalOpen, setViewProjectModalOpen] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(true);
  const [responseCopied, setResponseCopied] = useState(false);
  const responseCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useHistoryModal({ isOpen: viewProjectModalOpen, setIsOpen: setViewProjectModalOpen, modalName: "projectView" });

  const safeProjectUrl = getSafeHttpUrl(p.projectUrl);
  const embedUrl = getSafeGoogleDrivePreviewUrl(safeProjectUrl) || safeProjectUrl;
  const projectHostname = useMemo(() => {
    if (!safeProjectUrl) return '';
    try {
      return new URL(safeProjectUrl).hostname.toLowerCase();
    } catch {
      return '';
    }
  }, [safeProjectUrl]);
  const isKnownFrameBlocked = useMemo(() => {
    const blockedHosts = ['github.com', 'gitlab.com', 'bitbucket.org', 'linkedin.com', 'x.com', 'twitter.com'];
    return blockedHosts.some((h) => projectHostname === h || projectHostname.endsWith(`.${h}`));
  }, [projectHostname]);

  useEffect(() => {
    if (viewProjectModalOpen) {
      setIframeLoading(true);
    }
  }, [viewProjectModalOpen, embedUrl]);

  useEffect(() => {
    if (!viewProjectModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewProjectModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewProjectModalOpen]);

  const handleSend = () => {
    setStatus('pending');
    setResText('Sending...');
    setTimeout(() => {
      const extractedStatus = p.res ? p.res.split('\n')[0].replace('HTTP/1.1 ', '') : '200 OK';
      setStatus(extractedStatus);
      setResText(p.res || 'HTTP/1.1 200 OK');
    }, 550);
  };

  useEffect(() => {
    setResponseCopied(false);
    if (responseCopyTimerRef.current) {
      clearTimeout(responseCopyTimerRef.current);
      responseCopyTimerRef.current = null;
    }
  }, [activeIdx]);

  useEffect(() => {
    return () => {
      if (responseCopyTimerRef.current) clearTimeout(responseCopyTimerRef.current);
    };
  }, []);

  const copyToClipboard = (text: string) => {
    if (navigator.clipboard) navigator.clipboard.writeText(text);
  };

  const handleCopyResponse = () => {
    copyToClipboard(resText);
    setResponseCopied(true);
    if (responseCopyTimerRef.current) clearTimeout(responseCopyTimerRef.current);
    responseCopyTimerRef.current = setTimeout(() => {
      setResponseCopied(false);
      responseCopyTimerRef.current = null;
    }, 1800);
  };

  const highlightHTTP = (text: string, isRequest: boolean) => {
    if (!text) return null;
    
    // Split into headers and body (first double newline separates them)
    const splitIndex = text.indexOf('\n\n');
    let headBlock = text;
    let bodyBlock = '';
    
    if (splitIndex !== -1) {
      headBlock = text.slice(0, splitIndex);
      bodyBlock = text.slice(splitIndex + 2);
    }

    const headerLines = headBlock.split('\n').map((line, i) => {
      if (i === 0) {
        if (isRequest) {
          const parts = line.split(' ');
          const method = parts[0];
          const rest = parts.slice(1).join(' ');
          return (
            <div key={i} className="mb-1">
              <span className="text-emerald-400 font-bold">{method}</span> <span className="text-zinc-300">{rest}</span>
            </div>
          );
        } else {
          const isSuccess = line.includes('200') || line.includes('201') || line.includes('202');
          return (
            <div key={i} className="mb-1">
              <span className={`font-bold ${isSuccess ? 'text-emerald-400' : 'text-orange-400'}`}>{line}</span>
            </div>
          );
        }
      }

      if (line.includes(':') && !line.startsWith('{') && !line.startsWith('[')) {
        const colonIdx = line.indexOf(':');
        const key = line.slice(0, colonIdx);
        const val = line.slice(colonIdx);
        return (
          <div key={i}>
            <span className="text-blue-400 font-bold">{key}</span>
            <span className="text-zinc-300">{val}</span>
          </div>
        );
      }

      return (
        <div key={i} className="text-zinc-300 min-h-[1rem]">
          {line || '\u00A0'}
        </div>
      );
    });

    return (
      <div className="flex flex-col">
        <div className="mb-2">
          {headerLines}
        </div>
        {bodyBlock && (
          <div className="text-zinc-300">
            <ReactMarkdown
              components={{
                p: ({node, ...props}) => <p {...props} className="mb-3 whitespace-pre-wrap break-words leading-relaxed" />,
                a: ({node, ...props}) => <a {...props} className="text-orange-400 hover:text-orange-300 underline underline-offset-2 decoration-orange-500/30" target="_blank" rel="noreferrer" />,
                img: ({node, ...props}) => <img {...props} className="max-w-full rounded-md border border-zinc-700/50 shadow-sm my-3 object-contain max-h-[300px]" />,
                ul: ({node, ...props}) => <ul {...props} className="list-disc list-outside ml-4 mb-3 space-y-1" />,
                ol: ({node, ...props}) => <ol {...props} className="list-decimal list-outside ml-4 mb-3 space-y-1" />,
                li: ({node, ...props}) => <li {...props} className="text-zinc-300" />,
                code: ({node, ...props}) => <code {...props} className="bg-zinc-950 px-1.5 py-0.5 rounded text-orange-200 border border-zinc-800 font-mono text-[11.5px]" />,
                pre: ({node, ...props}) => <pre {...props} className="bg-zinc-950 p-3 rounded-md border border-zinc-800 overflow-x-auto mb-3 font-mono text-[11.5px] text-zinc-300 scrollbar-hide" />
              }}
            >
              {bodyBlock}
            </ReactMarkdown>
          </div>
        )}
      </div>
    );
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 sm:p-6 md:p-10 w-full">
      <div className="flex flex-col lg:flex-row gap-5">
        <div className="w-full lg:w-[276px] shrink-0 border border-zinc-700 rounded-md overflow-hidden bg-zinc-900 flex flex-col lg:h-[calc(100vh-140px)]">
          <div className="bg-zinc-800/80 px-3.5 py-2 border-b border-zinc-700 font-mono text-[10.5px] text-zinc-400 uppercase tracking-wider flex items-center justify-between min-h-[41px] shrink-0">
            <span className="font-semibold text-zinc-400">Projects</span>
            <span className="text-[10px] text-zinc-500 tabular-nums">
              {projects.length > 0
                ? `${String(activeIdx + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`
                : '00 / 00'}
            </span>
          </div>

          <div className="p-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 overflow-y-auto scrollbar-hide max-h-[252px] lg:max-h-none lg:flex-1 content-start">
            {projects.map((proj, i) => {
              const isActive = activeIdx === i;
              const hasLiveUrl = Boolean(getSafeHttpUrl(proj.projectUrl));
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setActiveIdx(i);
                    setStatus('—');
                    setResText('Click Send to fetch the response.');
                  }}
                  className={`group w-full text-left p-2.5 rounded-[4px] border transition-all duration-150 flex flex-col justify-between gap-2 focus:outline-none focus-visible:ring-1 focus-visible:ring-orange-400 ${
                    isActive
                      ? 'bg-orange-500/[0.09] border-orange-500/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                      : 'bg-zinc-950/45 border-zinc-800/80 hover:bg-zinc-800/55 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start gap-2 w-full">
                    <span
                      className={`font-mono text-[10px] tabular-nums mt-0.5 shrink-0 transition-colors ${
                        isActive ? 'text-orange-400 font-bold' : 'text-zinc-500 group-hover:text-zinc-400'
                      }`}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-mono text-[11.5px] leading-snug line-clamp-2 flex-1 transition-colors ${
                        isActive ? 'text-orange-300 font-semibold' : 'text-zinc-300 group-hover:text-zinc-100'
                      }`}
                    >
                      {proj.name}
                    </span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 transition-all ${
                        isActive
                          ? 'text-orange-400 translate-x-0 opacity-100'
                          : 'text-zinc-500 -translate-x-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-0'
                      }`}
                    />
                  </div>

                  <div className="pl-5 flex items-center gap-1.5 font-mono text-[10px] text-zinc-500 truncate">
                    <span className={isActive ? 'text-zinc-400 truncate' : 'truncate'}>
                      {proj.tag || 'Project'}
                    </span>
                    {hasLiveUrl && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-400/80 shrink-0">Live</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-zinc-700 rounded-md bg-zinc-900 flex flex-col overflow-hidden min-h-[200px] h-auto lg:h-[calc(100vh-140px)]">
            <div className="bg-zinc-800/80 px-3 py-2 border-b border-zinc-700 font-mono text-[10.5px] text-zinc-500 uppercase tracking-wider flex justify-between items-center">
              <span>Request</span>
              <div className="flex gap-2">
                <button onClick={() => copyToClipboard(p.req)} className="px-2 py-1 border border-zinc-700 text-zinc-400 rounded hover:text-zinc-200 transition-colors">Copy</button>
                <button onClick={handleSend} className="px-3 py-1 bg-orange-500 text-zinc-950 rounded font-bold hover:bg-orange-400 transition-colors">Send ▸</button>
              </div>
            </div>
            <div className="p-4 font-mono text-xs leading-relaxed text-zinc-300 flex-1 whitespace-pre-wrap break-words overflow-y-auto scrollbar-hide">
              {highlightHTTP(p.req, true)}
            </div>
          </div>
          
          <div className="border border-zinc-700 rounded-md bg-zinc-900 flex flex-col overflow-hidden min-h-[200px] h-auto lg:h-[calc(100vh-140px)]">
            <div className="bg-zinc-800/80 px-3 py-2 border-b border-zinc-700 font-mono text-[10.5px] text-zinc-500 uppercase tracking-wider flex flex-wrap justify-between items-center gap-2 min-h-[41px]">
              <span className="shrink-0">Response</span>
              <div className="flex flex-wrap gap-1.5 sm:gap-2 items-center justify-end ml-auto">
                {p.projectUrl && status !== '—' && status !== 'pending' && (
                  <button
                    onClick={() => setViewProjectModalOpen(true)}
                    className="px-2 py-1 bg-zinc-700/50 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-600 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 leading-none"
                  >
                    <Eye className="w-3 h-3 shrink-0" />
                    <span>Render Project</span>
                  </button>
                )}
                <button
                  onClick={handleCopyResponse}
                  className={`px-2 py-1 border rounded transition-all inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 leading-none active:scale-95 ${
                    responseCopied
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-400'
                      : 'border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-600'
                  }`}
                >
                  {responseCopied ? (
                    <>
                      <Check className="w-3 h-3 shrink-0" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <span>Copy</span>
                  )}
                </button>
                <span className={`text-right font-bold ml-1 whitespace-nowrap shrink-0 ${status === '—' ? 'text-zinc-500' : (status === 'pending' ? 'text-yellow-400' : (status.startsWith('2') ? 'text-emerald-400' : (status.startsWith('3') ? 'text-blue-400' : (status.startsWith('4') || status.startsWith('5') ? 'text-orange-400' : 'text-emerald-400'))))}`}>{status}</span>
              </div>
            </div>
            <div className="p-4 font-mono text-xs leading-relaxed text-zinc-300 flex-1 whitespace-pre-wrap break-words overflow-y-auto scrollbar-hide">
              {resText === 'Click Send to fetch the response.' || resText === 'Sending...' ? (
                <span className="text-zinc-500 italic">{resText}</span>
              ) : (
                highlightHTTP(resText, false)
              )}
            </div>
          </div>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {viewProjectModalOpen && safeProjectUrl && embedUrl && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`${p.name} Preview`}
                className="no-global-scroll overscroll-contain fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 md:p-8 bg-black/80 backdrop-blur-sm"
                onClick={() => setViewProjectModalOpen(false)}
              >
                <motion.div 
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  onClick={e => e.stopPropagation()}
                  className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl w-full max-w-5xl h-[85dvh] sm:h-[82vh] max-h-[calc(100dvh-1.5rem)] flex flex-col"
                >
                  <div className="flex justify-between items-center gap-3 px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/80 shrink-0">
                    <div className="flex items-center gap-2 text-zinc-300 font-mono text-xs min-w-0">
                      <ExternalLink className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span className="truncate font-semibold">{p.name}</span>
                      {projectHostname && (
                        <span className="hidden sm:inline text-zinc-500 text-[11px] truncate">
                          ({projectHostname})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={safeProjectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-md border border-zinc-700 bg-zinc-800/70 hover:bg-zinc-800 hover:border-orange-500/50 text-zinc-200 hover:text-orange-400 font-mono text-[11px] flex items-center gap-1.5 transition-colors"
                      >
                        <span>Open Tab</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button 
                        type="button"
                        onClick={() => setViewProjectModalOpen(false)}
                        className="p-1.5 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-zinc-200 transition-colors"
                        title="Close preview"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 w-full relative bg-zinc-950 overflow-hidden">
                    {isKnownFrameBlocked ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center font-mono gap-4 bg-zinc-950">
                        <div className="w-12 h-12 rounded-full bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400">
                          <ExternalLink className="w-5 h-5" />
                        </div>
                        <div className="max-w-md space-y-1.5">
                          <div className="text-sm font-semibold text-zinc-200">
                            {projectHostname} blocks embedded previews
                          </div>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            This host restricts iframe embedding via X-Frame-Options / CSP. Open it directly in a new browser tab to view the project.
                          </p>
                        </div>
                        <a
                          href={safeProjectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-xs flex items-center gap-2 transition-colors"
                        >
                          <span>Open {p.name} in New Tab</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ) : (
                      <>
                        {iframeLoading && (
                          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-950 text-zinc-400 font-mono text-xs pointer-events-none">
                            <div className="w-6 h-6 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin" />
                            <span>Loading live preview...</span>
                          </div>
                        )}
                        <iframe 
                          key={embedUrl}
                          src={embedUrl} 
                          onLoad={() => setIframeLoading(false)}
                          onError={() => setIframeLoading(false)}
                          className="w-full h-full block border-0 bg-white" 
                          title={`${p.name} Preview`}
                          allow="clipboard-read; clipboard-write; fullscreen"
                          allowFullScreen
                          referrerPolicy="no-referrer-when-downgrade"
                          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation"
                        />
                      </>
                    )}
                  </div>

                  {!isKnownFrameBlocked && (
                    <div className="px-4 py-1.5 border-t border-zinc-800/80 bg-zinc-900/70 flex items-center justify-between gap-2 font-mono text-[10.5px] text-zinc-500 shrink-0">
                      <span className="truncate">{safeProjectUrl}</span>
                      <a
                        href={safeProjectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-orange-400 hover:text-orange-300 whitespace-nowrap shrink-0 underline underline-offset-2"
                      >
                        Blank or blocked? Open directly ↗
                      </a>
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </motion.div>
  );
}

export function Certs() {
  const { data } = useData();
  const certs = data?.certs || [];
  const experiences = data?.experiences || [];
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedCertDetail, setSelectedCertDetail] = useState<any | null>(null);
  const [filterView, setFilterView] = useState<'all' | 'experience' | 'certs'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useHistoryModal({ isOpen: !!selectedImage, setIsOpen: (open) => !open && setSelectedImage(null), modalName: "certImage" });
  useHistoryModal({ isOpen: !!selectedCertDetail, setIsOpen: (open) => !open && setSelectedCertDetail(null), modalName: "certDetail" });

  // Fallback enriched security details when description array is empty
  const getEnrichedBullets = (exp: { role: string; company: string; description: string[] }, idx: number) => {
    if (exp.description && exp.description.length > 0) {
      return exp.description;
    }
    const roleLower = (exp.role || '').toLowerCase();
    const compLower = (exp.company || '').toLowerCase();

    if (roleLower.includes('bounty') || roleLower.includes('researcher') || compLower.includes('freelance')) {
      return [
        'Discovered and reported critical vulnerabilities (IDORs, auth bypasses, and access control issues) on bug bounty programs.',
        'Executed in-depth reconnaissance, payload fuzzing, and manual API penetration testing across live production targets.',
        'Collaborated with platform triage and program security teams to validate impact and verify patch implementations.'
      ];
    }
    if (compLower.includes('cybrgen') || (roleLower.includes('intern') && idx === 1)) {
      return [
        'Conducted web application security audits and network penetration tests adhering to OWASP Top 10 guidelines.',
        'Assisted in fuzzing HTTP endpoints, analyzing proxy traffic logs, and identifying misconfigurations in staging environments.',
        'Documented vulnerability findings, proof-of-concept exploits, and remediation roadmaps for technical stakeholders.'
      ];
    }
    if (compLower.includes('aicl') || (roleLower.includes('intern') && idx === 2)) {
      return [
        'Gained hands-on experience in vulnerability assessment tools, network traffic analysis, and cybersecurity defense practices.',
        'Configured security test environments, simulated reconnaissance vectors, and evaluated secure coding standards.'
      ];
    }
    return [
      'Executed specialized cybersecurity operations, vulnerability assessments, and technical security analysis.',
      'Documented findings, monitored assessment scope, and coordinated with security stakeholders.'
    ];
  };

  const getTagsForExp = (exp: { role: string; company: string }) => {
    const r = (exp.role || '').toLowerCase();
    const c = (exp.company || '').toLowerCase();
    if (r.includes('bounty') || r.includes('researcher')) {
      return ['Bug Bounty', 'Web Pentesting', 'IDOR', 'API Security', 'Burp Suite', 'Recon'];
    }
    if (c.includes('cybrgen')) {
      return ['Penetration Testing', 'Vulnerability Assessment', 'OWASP Top 10', 'Traffic Inspection', 'Reporting'];
    }
    if (c.includes('aicl')) {
      return ['Cyber Defense', 'Network Security', 'Linux Security', 'Vulnerability Scanning'];
    }
    return ['Cybersecurity', 'Security Analysis', 'Web Security'];
  };

  const filteredExperiences = useMemo(() => {
    if (!searchQuery.trim()) return experiences;
    const q = searchQuery.toLowerCase();
    return experiences.filter(exp => 
      exp.role.toLowerCase().includes(q) || 
      exp.company.toLowerCase().includes(q) || 
      exp.period.toLowerCase().includes(q) ||
      exp.description.some(d => d.toLowerCase().includes(q))
    );
  }, [experiences, searchQuery]);

  const filteredCerts = useMemo(() => {
    if (!searchQuery.trim()) return certs;
    const q = searchQuery.toLowerCase();
    return certs.filter(c => 
      c.name.toLowerCase().includes(q) || 
      (c.issuer && c.issuer.toLowerCase().includes(q)) || 
      (c.year && c.year.toLowerCase().includes(q))
    );
  }, [certs, searchQuery]);

  // Telemetry metrics
  const totalExpCount = experiences.length;
  const totalCertsCount = certs.length;
  const activeRolesCount = experiences.filter(e => (e.period || '').toLowerCase().includes('current') || (e.period || '').toLowerCase().includes('present')).length || 1;
  const avgScore = certs.length ? Math.round(certs.reduce((acc, c) => acc + (c.score || 100), 0) / certs.length) : 100;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 sm:p-6 md:p-8 w-full flex flex-col gap-6">
      {/* Top Filter Tags & Clean Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-zinc-900/80 p-1 border border-zinc-700 rounded-lg font-mono text-[11px] w-fit">
          <button
            onClick={() => setFilterView('all')}
            className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 ${filterView === 'all' ? 'bg-orange-500/20 text-orange-400 font-bold border border-orange-500/40' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Logs ({totalExpCount + totalCertsCount})</span>
          </button>
          <button
            onClick={() => setFilterView('experience')}
            className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 ${filterView === 'experience' ? 'bg-orange-500/20 text-orange-400 font-bold border border-orange-500/40' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Experience ({totalExpCount})</span>
          </button>
          <button
            onClick={() => setFilterView('certs')}
            className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 ${filterView === 'certs' ? 'bg-orange-500/20 text-orange-400 font-bold border border-orange-500/40' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Certifications ({totalCertsCount})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search roles, companies, credentials..."
            className="w-full bg-zinc-900/80 border border-zinc-700 focus:border-orange-500 rounded-lg pl-10 pr-10 py-2 text-xs font-mono text-zinc-200 placeholder:text-zinc-500 outline-none transition-colors shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-10">
        {/* Section 1: Professional Experience Timeline */}
        {(filterView === 'all' || filterView === 'experience') && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-orange-400" />
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Professional Experience & Research
                </h3>
              </div>
              <span className="font-mono text-[10px] text-zinc-500">
                {filteredExperiences.length} record{filteredExperiences.length !== 1 ? 's' : ''} found
              </span>
            </div>

            {filteredExperiences.length > 0 ? (
              <div className="relative pl-4 sm:pl-6 space-y-6 before:absolute before:left-[11px] sm:before:left-[15px] before:top-3 before:bottom-3 before:w-[2px] before:bg-gradient-to-b before:from-orange-500 before:via-zinc-800 before:to-zinc-800">
                {filteredExperiences.map((exp, i) => {
                  const bullets = getEnrichedBullets(exp, i);
                  const tags = getTagsForExp(exp);
                  const isCurrent = (exp.period || '').toLowerCase().includes('currently') || (exp.period || '').toLowerCase().includes('present');

                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 30, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className="relative pl-6 sm:pl-8 group"
                    >
                      {/* Timeline Sequencer Node */}
                      <div className="absolute -left-[14px] sm:-left-[18px] top-3.5 w-6 h-6 rounded-full bg-zinc-950 border-2 border-orange-500/80 flex items-center justify-center shadow-[0_0_10px_rgba(249,115,22,0.4)] group-hover:scale-110 transition-transform">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                      </div>

                      {/* Card Container */}
                      <div className="border border-zinc-700 bg-zinc-900/50 hover:border-zinc-500 rounded-lg overflow-hidden transition-all shadow-md group-hover:shadow-orange-500/5">
                        {/* Terminal Top Bar */}
                        <div className="bg-zinc-800/80 px-4 py-2 border-b border-zinc-700/80 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
                          <div className="flex items-center gap-2 text-zinc-400">
                            <Terminal className="w-3.5 h-3.5 text-orange-400" />
                            <span className="font-bold text-zinc-300">SEQ_ID #0{i + 1}</span>
                            <span className="text-zinc-400">|</span>
                            <span className="text-emerald-400 font-semibold">200 OK</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {isCurrent ? (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[9.5px] font-bold uppercase flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                Active Engagement
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700 text-[9.5px] font-medium uppercase">
                                Concluded
                              </span>
                            )}
                            <div className="flex items-center gap-1 text-zinc-400 bg-zinc-950/70 border border-zinc-800 px-2 py-0.5 rounded text-[10px]">
                              <Clock className="w-3 h-3 text-zinc-500" />
                              <span>{exp.period}</span>
                            </div>
                          </div>
                        </div>

                        {/* Card Body */}
                        <div className="p-4 sm:p-5 flex flex-col gap-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <h4 className="text-base sm:text-lg font-bold text-zinc-100 font-sans tracking-tight">
                                {exp.role}
                              </h4>
                              <div className="flex items-center gap-2 font-mono text-xs text-orange-400 mt-1">
                                <Building2 className="w-3.5 h-3.5 text-orange-400/80" />
                                <span className="font-semibold">{exp.company}</span>
                              </div>
                            </div>
                          </div>

                          {/* Bullet Points / Scope items */}
                          <div className="space-y-2 pt-1 border-t border-zinc-800/60">
                            <span className="font-mono text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
                              Scope & Key Contributions
                            </span>
                            <ul className="space-y-2">
                              {bullets.map((desc, j) => {
                                if (!desc.trim()) {
                                  return <div key={j} className="h-2 w-full" />;
                                }
                                return (
                                  <li key={j} className="text-xs sm:text-[13px] text-zinc-300 flex items-start gap-2.5 leading-relaxed font-sans">
                                    <span className="text-orange-500 font-mono mt-0.5 text-xs font-bold shrink-0">▹</span>
                                    <span>{desc}</span>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>

                          {/* Tags */}
                          <div className="pt-2 border-t border-zinc-800/60 flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[9.5px] text-zinc-500 uppercase font-semibold mr-1">Skills:</span>
                            {tags.map((t) => (
                              <span
                                key={t}
                                className="font-mono text-[10px] px-2 py-0.5 rounded bg-zinc-950 text-zinc-400 border border-zinc-800 hover:border-zinc-700 transition-colors"
                              >
                                #{t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="border border-dashed border-zinc-800 rounded-lg p-8 text-center font-mono text-xs text-zinc-500 bg-zinc-950/40">
                No experience records matched "{searchQuery}".
              </div>
            )}
          </div>
        )}

        {/* Section 2: Certifications & Credentials Grid */}
        {(filterView === 'all' || filterView === 'certs') && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-orange-400" />
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Verified Certifications & Badges
                </h3>
              </div>
              <span className="font-mono text-[10px] text-zinc-500">
                {filteredCerts.length} credential{filteredCerts.length !== 1 ? 's' : ''} calibrated
              </span>
            </div>

            {filteredCerts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCerts.map((c, i) => {
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className="border border-zinc-700 bg-zinc-900/60 hover:border-zinc-500 rounded-lg p-5 relative overflow-hidden group transition-all flex flex-col justify-between shadow-md"
                    >
                      {/* Corner cyber accent */}
                      <div className="absolute top-0 right-0 w-16 h-16 bg-zinc-800/30 rotate-45 translate-x-8 -translate-y-8 group-hover:bg-orange-500/10 transition-colors" />

                      <div className="space-y-4">
                        {/* Status & Issuer */}
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            {c.status || '200 Verified'}
                          </span>
                          <span className="text-zinc-500 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800">
                            {c.year}
                          </span>
                        </div>

                        {/* Title & Preview Button */}
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <h4 className="font-sans font-bold text-sm sm:text-base text-zinc-100 leading-snug group-hover:text-orange-400 transition-colors">
                              {c.name}
                            </h4>
                            <div className="font-mono text-[11px] text-zinc-400 mt-1 flex items-center gap-1.5">
                              <ShieldCheck className="w-3.5 h-3.5 text-orange-400/80" />
                              <span>{c.issuer || 'Official Security Issuer'}</span>
                            </div>
                          </div>

                          {(() => {
                            const safeCertImg = getSafeMediaUrl(c.imageUrl);
                            if (!safeCertImg) return null;
                            return (
                              <button
                                onClick={() => {
                                  setSelectedImage(safeCertImg);
                                  setSelectedCertDetail(c);
                                }}
                                className="shrink-0 w-11 h-11 rounded-md border border-zinc-700 overflow-hidden bg-zinc-950 hover:border-orange-500 transition-all group/img relative shadow-inner"
                                title="Inspect certificate badge"
                              >
                                <img src={safeCertImg} alt={c.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity text-[9.5px] font-mono text-orange-400 font-bold">
                                  <Eye className="w-3.5 h-3.5" />
                                </div>
                              </button>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Score Calibration Meter */}
                      <div className="mt-5 pt-3 border-t border-zinc-800/80 space-y-2">
                        <div className="flex justify-between items-center font-mono text-[10px]">
                          <span className="text-zinc-500 uppercase tracking-wider">Calibration Score</span>
                          <span className="text-zinc-200 font-bold">{c.score || 100}% Verified</span>
                        </div>
                        <div className="h-1.5 bg-zinc-950 rounded-full border border-zinc-800 overflow-hidden">
                          <motion.div
                            className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-400"
                            initial={{ width: 0 }}
                            animate={{ width: `${c.score || 100}%` }}
                            transition={{ duration: 0.8, delay: i * 0.05 }}
                          />
                        </div>
                        {c.imageUrl && (
                          <button
                            onClick={() => {
                              setSelectedImage(c.imageUrl!);
                              setSelectedCertDetail(c);
                            }}
                            className="w-full mt-2 font-mono text-[10.5px] py-1.5 rounded bg-zinc-950 hover:bg-zinc-800 text-zinc-300 hover:text-orange-400 border border-zinc-800 hover:border-zinc-700 transition-all flex items-center justify-center gap-1.5"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View Credential Artifact</span>
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="border border-dashed border-zinc-800 rounded-lg p-8 text-center font-mono text-xs text-zinc-500 bg-zinc-950/40">
                No certifications matched "{searchQuery}".
              </div>
            )}
          </div>
        )}
      </div>

      {/* Enhanced Image Modal Preview */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => {
              setSelectedImage(null);
              setSelectedCertDetail(null);
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative max-w-4xl w-full max-h-[90vh] bg-zinc-900 border border-zinc-700 rounded-xl p-5 sm:p-6 shadow-2xl overflow-hidden flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-orange-400" />
                  <div>
                    <span className="font-mono text-xs text-orange-400 uppercase tracking-wider font-bold block">
                      Verified Credential Artifact
                    </span>
                    {selectedCertDetail && (
                      <span className="font-sans text-sm font-semibold text-zinc-200">
                        {selectedCertDetail.name} — {selectedCertDetail.issuer} ({selectedCertDetail.year})
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedImage(null);
                    setSelectedCertDetail(null);
                  }}
                  className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center font-mono text-xs border border-zinc-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Image Preview */}
              <div className="flex-1 overflow-auto max-h-[65vh] flex items-center justify-center bg-zinc-950/80 rounded-lg border border-zinc-800 p-2">
                {getSafeMediaUrl(selectedImage) ? (
                  <img
                    src={getSafeMediaUrl(selectedImage)!}
                    alt="Certificate Preview"
                    className="max-w-full max-h-[60vh] object-contain rounded shadow-lg mx-auto"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-red-400 font-mono text-xs p-4">Blocked unsafe certificate URL</div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800 font-mono text-[11px] text-zinc-500">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                  <span>Verified Security Artifact</span>
                </div>
                {getSafeMediaUrl(selectedImage) && (
                  <a
                    href={getSafeMediaUrl(selectedImage)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Full Resolution</span>
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
const TechCard = ({ tech, i }: { tech: any, i: number }) => {
  const name = tech?.name || 'Unknown';
  
  // Compute fallback sources
  const raw = name.toLowerCase();
  const clean = raw.replace(/[^a-z0-9]/g, '');
  const cleanPlus = raw.replace(/\+/g, 'plus').replace(/#/g, 'sharp').replace(/[^a-z0-9]/g, '');
  
  const map: Record<string, string> = {
    'nodejs': 'nodejs', 'node': 'nodejs', 'reactjs': 'react', 'java': 'java', 'js': 'javascript', 
    'ts': 'typescript', 'cpp': 'cplusplus', 'csharp': 'csharp', 'html': 'html5', 'css': 'css3',
    'postgres': 'postgresql', 'mongo': 'mongodb', 'k8s': 'kubernetes', 'aws': 'amazonwebservices',
    'vue': 'vuejs', 'angular': 'angularjs', 'golang': 'go', 'zap': 'owasp', 'owaspzap': 'owasp'
  };
  
  const deviconSlug = map[clean] || map[cleanPlus] || cleanPlus;
  
  let sources: string[] = [];
  if (clean === 'openai') {
    sources = [
      'https://upload.wikimedia.org/wikipedia/commons/0/04/ChatGPT_logo.svg',
      'https://upload.wikimedia.org/wikipedia/commons/4/4d/OpenAI_Logo.svg'
    ];
  } else if (clean === 'emailjs') {
    sources = [
      'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1MTAuODggNTEyIiBmaWxsPSIjRkY4NDM0Ij48cmVjdCB4PSIyNzAuNTciIHdpZHRoPSIyNDAuMzEiIGhlaWdodD0iMjQwLjMxIiByeD0iMjQiLz48cGF0aCBkPSJNMjE1LjEyIDI1NC43M1Y2OC41YTI5LjE2IDI5LjE2IDAgMCAwLTguNTUtMjAuNjQgMjkuMTkgMjkuMTkgMCAwIDAtNDEuMjggMEwxNi4xOCAxOTdhNTUuMjcgNTUuMjcgMCAwIDAgMCA3OC4xNGwyMjAuNzEgMjIwLjY4YTU1LjI3IDU1LjI3IDAgMCAwIDc4LjE0IDBsMTQ5LjExLTE0OS4xMWEyOS4xOSAyOS4xOSAwIDAgMCAwLTQxLjI4bC0xLjE0LTEuMTJhMjkuMTYgMjkuMTYgMCAwIDAtMjAuNjQtOC41NUgyNTYuMTVhNDEgNDEgMCAwIDEtNDEuMDMtNDEuMDN6Ii8+PC9zdmc+Cg==',
      'https://www.emailjs.com/logo.svg'
    ];
  } else if (clean === 'antigravity') {
    sources = [
      'data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjOEU3NUIyIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+R29vZ2xlIEdlbWluaTwvdGl0bGU+PHBhdGggZD0iTTExLjA0IDE5LjMyUTEyIDIxLjUxIDEyIDI0cTAtMi40OS45My00LjY4Ljk2LTIuMTkgMi41OC0zLjgxdDMuODEtMi41NVEyMS41MSAxMiAyNCAxMnEtMi40OSAwLTQuNjgtLjkzYTEyLjMgMTIuMyAwIDAgMS0zLjgxLTIuNTggMTIuMyAxMi4zIDAgMCAxLTIuNTgtMy44MVExMiAyLjQ5IDEyIDBxMCAyLjQ5LS45NiA0LjY4LS45MyAyLjE5LTIuNTUgMy44MWExMi4zIDEyLjMgMCAwIDEtMy44MSAyLjU4UTIuNDkgMTIgMCAxMnEyLjQ5IDAgNC42OC45NiAyLjE5LjkzIDMuODEgMi41NXQyLjU1IDMuODEiLz48L3N2Zz4=',
      'https://cdn.simpleicons.org/googlegemini'
    ];
  } else {
    sources = [
      `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${deviconSlug}/${deviconSlug}-original.svg`,
      `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${deviconSlug}/${deviconSlug}-plain.svg`,
      `https://cdn.simpleicons.org/${deviconSlug}`,
      `https://cdn.simpleicons.org/${deviconSlug}/white`
    ];
  }

  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    setCurrentIdx(0);
  }, [name]);

  const getBrandColor = (str: string) => {
    const colors = ['text-blue-400', 'text-yellow-400', 'text-emerald-400', 'text-purple-400', 'text-pink-400', 'text-orange-400', 'text-cyan-400', 'text-rose-400'];
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  const color = getBrandColor(name);
  const shortName = name.substring(0, 2).toUpperCase();

  const pureBlackLogos = ['github', 'nextjs', 'vercel', 'express', 'apple', 'mac', 'notion', 'prisma', 'shadcn', 'shadcnui', 'framer'];
  const isPureBlack = pureBlackLogos.includes(clean);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        delay: i * 0.15, 
        duration: 0.6, 
        ease: [0.16, 1, 0.3, 1] // Custom spring-like easing
      }}
      className="group relative bg-zinc-900/50 sm:bg-transparent border border-zinc-800/50 sm:border-transparent rounded-xl p-3 sm:p-0 flex sm:flex-col items-center gap-4 sm:gap-2 hover:z-[100]"
    >
      {/* The Logo Box */}
      <div className="w-14 h-14 sm:w-20 sm:h-20 bg-zinc-900/80 border border-zinc-800 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center shrink-0 sm:cursor-pointer shadow-lg sm:hover:shadow-orange-500/10 sm:hover:border-orange-500/50 transition-all duration-300 relative z-10">
        {currentIdx < sources.length ? (
          <img 
            src={sources[currentIdx]} 
            alt={name} 
            className={`w-7 h-7 sm:w-10 sm:h-10 opacity-90 sm:group-hover:opacity-100 sm:group-hover:scale-110 transition-all duration-300 ${isPureBlack ? 'invert opacity-80' : ''}`}
            style={!isPureBlack ? { filter: 'drop-shadow(0px 0px 2px rgba(255,255,255,0.2))' } : undefined}
            onError={() => setCurrentIdx(prev => prev + 1)}
          />
        ) : (
          <div className={`text-xl sm:text-2xl font-black ${color} opacity-90 sm:opacity-80 sm:group-hover:opacity-100 sm:group-hover:scale-110 transition-all duration-300`}>
            {shortName}
          </div>
        )}
      </div>

      <div className="hidden sm:block text-[11px] text-zinc-300 font-medium tracking-wide truncate w-full text-center px-1">
        {name}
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
        
      </div>

      {/* Desktop Hover Popover (Hidden on mobile) */}
      <div className="hidden sm:block absolute top-full left-1/2 -translate-x-1/2 mt-3 w-36 p-3 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible -translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-50 pointer-events-none">
        <div className="flex flex-col gap-1.5 text-center items-center justify-center">
          <h3 className="font-bold text-zinc-100 text-[13px] truncate w-full">{name}</h3>
          <span className="text-[9px] font-mono px-2 py-0.5 bg-orange-500/10 text-orange-400 rounded-full border border-orange-500/20">
            {tech?.exp || 'Active'}
          </span>
          <div className="mt-1 flex flex-col items-center">
            <div className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono mb-0.5">Confidence</div>
            <div className="text-[11px] text-emerald-400 font-medium">{tech?.status || 'Highly Proficient'}</div>
          </div>
        </div>
        {/* Tooltip Arrow */}
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-zinc-900 border-t border-l border-zinc-700 rotate-45"></div>
      </div>
    </motion.div>
  );
};

export function Tech() {
  const { data } = useData();
  const techStack = data?.techStack || [];

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Auto-categorization map
  const getAutoCategory = (name: string): string => {
    if (!name) return 'Other';
    const n = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    
    const categories: Record<string, string[]> = {
      'Coding': ['python', 'javascript', 'js', 'java', 'typescript', 'ts', 'c', 'cplusplus', 'cpp', 'csharp', 'go', 'golang', 'bash', 'rust', 'swift', 'php', 'ruby', 'kotlin', 'dart'],
      'Web Development': ['react', 'reactjs', 'nextjs', 'vuejs', 'vue', 'angularjs', 'angular', 'svelte', 'html5', 'html', 'css3', 'css', 'tailwindcss', 'tailwind', 'bootstrap', 'sass', 'nodejs', 'node', 'express', 'spring', 'django', 'flask', 'laravel', 'wordpress'],
      'Databases': ['postgresql', 'postgres', 'mongodb', 'mongo', 'mysql', 'redis', 'supabase', 'firebase', 'sqlite', 'oracle', 'mariadb'],
      'Cloud & DevOps': ['docker', 'kubernetes', 'k8s', 'amazonwebservices', 'aws', 'gcp', 'azure', 'linux', 'ubuntu', 'windows', 'apple', 'mac', 'git', 'github', 'gitlab', 'bitbucket', 'nginx', 'apache', 'vercel', 'netlify', 'cloudflare'],
      'Testing & Security': ['jest', 'cypress', 'selenium', 'playwright', 'mocha', 'chai', 'postman', 'swagger', 'owasp', 'zap', 'nmap', 'wireshark', 'metasploit', 'burpsuite'],
      'AI & ML': ['openai', 'antigravity', 'tensorflow', 'pytorch', 'keras', 'scikitlearn', 'pandas', 'numpy'],
      'Design & Tools': ['figma', 'framer', 'adobe', 'photoshop', 'illustrator', 'sketch', 'invision', 'emailjs', 'notion', 'slack', 'jira', 'trello']
    };

    for (const [cat, items] of Object.entries(categories)) {
      if (items.some(item => n.includes(item))) return cat;
    }
    
    return 'Other';
  };

  // Derive categories from techStack dynamically by combining manual and auto categories
  const processedTechStack = useMemo(() => {
    return techStack.map((t: any) => ({
      ...t,
      displayCategory: t.category && t.category.trim() !== '' ? t.category : getAutoCategory(t.name)
    }));
  }, [techStack]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    processedTechStack.forEach((t: any) => {
      cats.add(t.displayCategory);
    });
    // Ensure "Other" is at the end if it exists
    const catsArray = Array.from(cats).filter(c => c !== 'Other');
    if (cats.has('Other')) catsArray.push('Other');
    
    return ['All', ...catsArray];
  }, [processedTechStack]);

  const filteredTech = useMemo(() => {
    return processedTechStack.filter((tech: any) => {
      const matchSearch = (tech.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (tech.desc || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = selectedCategory === 'All' || tech.displayCategory === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [processedTechStack, searchTerm, selectedCategory]);

  return (
    <div className="p-4 sm:py-8 sm:px-16 lg:px-24 w-full min-h-full bg-transparent">
      <div className="w-full pb-48">
        <div className="mb-8 sm:mb-10 border-b border-zinc-800 pb-4 sm:pb-5">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            {/* Category Filters */}
            <div className="flex flex-wrap items-center gap-2">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-mono transition-all duration-300 ${
                    selectedCategory === cat
                      ? 'bg-orange-500/10 text-orange-400 border border-orange-500/30'
                      : 'bg-zinc-900/50 text-zinc-400 border border-zinc-800/50 hover:bg-zinc-800 hover:text-zinc-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Search Bar */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Search tools & stacks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-zinc-900/50 border border-zinc-800/50 rounded-lg pl-9 pr-4 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-orange-500/50 transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-9 2xl:grid-cols-11 gap-3 sm:gap-6">
          {filteredTech.map((tech: any, i: number) => (
            <TechCard key={i} tech={tech} i={i} />
          ))}
        </div>
        
        {filteredTech.length === 0 && techStack.length > 0 && (
          <div className="text-zinc-500 font-mono text-sm mt-8 text-center py-12 border border-dashed border-zinc-800 rounded-xl">
            No matching tech stack items found for your search.
          </div>
        )}
        
        {techStack.length === 0 && (
          <div className="text-zinc-500 font-mono text-sm mt-8">No tech stack items found. Add some in the Admin Panel.</div>
        )}
      </div>
    </div>
  );
}

export function Skills() {
  const { data } = useData();
  const skillPositions = data?.skillPositions || [];
  
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [isTerminalMaximized, setIsTerminalMaximized] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState<any[]>([]);
  const [filterText, setFilterText] = useState('');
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
    setOutput([]);
    
    let currentIdx = 0;
    
    // Initial commands
    setOutput([
      { type: 'command', text: 'user@portfolio:~/skills$ python3 skill.py' },
    ]);

    const delay = 400; // Elegant line-by-line reveal for terminal
    
    setTimeout(() => {
      const interval = setInterval(() => {
        if (currentIdx >= skillPositions.length) {
          clearInterval(interval);
          setIsRunning(false);
          setOutput(prev => [...prev, { type: 'success', text: '\n[+] Execution completed. All skills loaded successfully.' }]);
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
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-0 sm:p-2 w-full flex flex-col h-[calc(100dvh-94px)] sm:h-[calc(100vh-84px)] min-h-[460px]">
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
              <span onClick={runCode} className={`cursor-pointer ${isRunning ? 'opacity-50 pointer-events-none' : 'hover:text-zinc-200'}`}>Run</span>
            </div>
          </div>
          <div className="text-zinc-400 text-[10px] sm:text-xs font-medium truncate">skill.py - Portfolio - Visual Studio Code</div>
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
                <div className="flex items-center gap-1.5 px-10 py-1 cursor-pointer text-[11px] sm:text-[12px] text-zinc-300 bg-[#37373d]">
                  <FileCode size={14} className="text-yellow-400" />
                  <span>skill.py</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Editor Area */}
          <div className="flex flex-col flex-1 min-w-0 bg-[#1e1e1e] relative">
            
            {/* Editor Tabs */}
            <div className="flex h-8 sm:h-9 bg-[#2d2d2d] border-b border-zinc-800 overflow-x-auto no-scrollbar select-none">
              <div className="flex items-center gap-2 px-4 py-1.5 sm:py-2 text-[11px] sm:text-[12px] min-w-max border-r border-zinc-800 cursor-pointer transition-colors bg-[#1e1e1e] border-t-2 border-t-blue-500 text-zinc-300">
                <FileCode size={14} className="text-yellow-400" />
                skill.py
                <X size={14} className="ml-2 hover:bg-zinc-700 rounded-md p-0.5" />
              </div>
            </div>

            {/* Breadcrumbs */}
            <div className="flex items-center gap-1.5 px-4 h-6 sm:h-7 text-[10px] sm:text-xs text-zinc-500 border-b border-zinc-800/50">
              <span>portfolio</span>
              <ChevronRight size={10}  />
              <span>skills</span>
              <ChevronRight size={10}  />
              <FileCode size={10} className="text-yellow-400" />
              <span className="text-zinc-400">skill.py</span>
            </div>

            {/* Code Content */}
            <div className="flex-1 overflow-auto relative p-3 sm:p-4 font-mono text-[11px] sm:text-[12px] leading-relaxed">
              <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-10 flex gap-2">
                  <button 
                    onClick={runCode}
                    disabled={isRunning}
                    className="flex items-center gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Play size={12}  className="text-emerald-400 fill-emerald-400" />
                    <span className="text-[10px] sm:text-xs font-sans">Run Code</span>
                  </button>
                </div>

              <div className="flex">
                <div className="flex flex-col text-right pr-3 sm:pr-4 text-zinc-400 select-none">
                  {[...Array(20)].map((_, i) => <div key={i}>{i+1}</div>)}
                </div>
                
                <div className="text-zinc-300 whitespace-pre">
                    <span className="text-[#c586c0]">import</span> <span className="text-[#9cdcfe]">time</span>{'\n'}
                    <span className="text-[#c586c0]">import</span> <span className="text-[#9cdcfe]">json</span>{'\n'}
                    <span className="text-[#c586c0]">from</span> <span className="text-[#9cdcfe]">portfolio.core</span> <span className="text-[#c586c0]">import</span> <span className="text-[#4ec9b0]">SecurityProfile</span>{'\n'}
                    {'\n'}
                    <span className="text-[#569cd6]">def</span> <span className="text-[#dcdcaa]">load_skills</span>():{'\n'}
                    {'    '}<span className="text-[#6a9955]"># Initialize the security profile matrix</span>{'\n'}
                    {'    '}profile = <span className="text-[#4ec9b0]">SecurityProfile</span>(){'\n'}
                    {'    '}skills = profile.<span className="text-[#dcdcaa]">get_skills_matrix</span>(){'\n'}
                    {'\n'}
                    {'    '}<span className="text-[#569cd6]">print</span>(<span className="text-[#ce9178]">f"[*] Initializing Security Audit..."</span>){'\n'}
                    {'    '}<span className="text-[#9cdcfe]">time</span>.<span className="text-[#dcdcaa]">sleep</span>(<span className="text-[#b5cea8]">0.5</span>){'\n'}
                    {'\n'}
                    {'    '}<span className="text-[#c586c0]">for</span> skill <span className="text-[#c586c0]">in</span> skills:{'\n'}
                    {'        '}profile.<span className="text-[#dcdcaa]">analyze</span>(skill){'\n'}
                    {'        '}<span className="text-[#569cd6]">print</span>(<span className="text-[#ce9178]">f"  - Loaded module: {'{'}skill['name']{'}'} ({'{'}skill['rating']{'}'})"</span>){'\n'}
                    {'        '}<span className="text-[#9cdcfe]">time</span>.<span className="text-[#dcdcaa]">sleep</span>(<span className="text-[#b5cea8]">0.15</span>){'\n'}
                    {'\n'}
                    {'    '}<span className="text-[#569cd6]">return</span> skills{'\n'}
                    {'\n'}
                    <span className="text-[#c586c0]">if</span> <span className="text-[#9cdcfe]">__name__</span> == <span className="text-[#ce9178]">"__main__"</span>:{'\n'}
                    {'    '}<span className="text-[#dcdcaa]">load_skills</span>(){'\n'}
                  </div>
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
                    <div className="flex gap-2 text-zinc-400 items-center">
                      <div className="flex items-center bg-[#252526] px-2 py-1 rounded border border-zinc-700/50 mr-2">
                        <Search size={10} className="text-zinc-500 mr-1.5 shrink-0" />
                        <input
                          type="text"
                          placeholder="Filter output..."
                          value={filterText}
                          onChange={(e) => setFilterText(e.target.value)}
                          className="bg-transparent border-none outline-none text-[10px] leading-tight text-zinc-300 w-24 sm:w-32 placeholder-zinc-500"
                        />
                        {filterText && <X size={10} className="text-zinc-500 hover:text-zinc-300 cursor-pointer ml-1" onClick={() => setFilterText('')} />}
                      </div>
                      <button onClick={() => setIsTerminalMaximized(!isTerminalMaximized)} className="hover:text-zinc-200 cursor-pointer">
                        {isTerminalMaximized ? <Minimize2 size={12}  /> : <Maximize2 size={12}  />}
                      </button>
                      <X size={12}  className="hover:text-zinc-200 cursor-pointer" onClick={() => { setTerminalOpen(false); setIsTerminalMaximized(false); }} />
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-3 sm:p-4 font-mono text-[11px] sm:text-[12px] text-zinc-300">
                    {output.length === 0 && !isRunning ? (
                      <div className="text-zinc-500 italic">No output yet. Click 'Run Code' to execute skill.py...</div>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {output.filter((out) => {
                          if (!filterText) return true;
                          const search = filterText.toLowerCase();
                          if (out.type === 'command' || out.type === 'success') return out.text?.toLowerCase().includes(search);
                          if (out.type === 'output' && out.skill) {
                            return (
                              out.skill.name?.toLowerCase().includes(search) ||
                              out.skill.rating?.toLowerCase().includes(search) ||
                              out.skill.status?.toLowerCase().includes(search)
                            );
                          }
                          return false;
                        }).map((out, i) => (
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
                                <span className={`px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold uppercase tracking-wider shrink-0 ml-2 sm:ml-4 ${
                                  out.skill.rating?.toLowerCase().includes('strong') || out.skill.rating?.toLowerCase().includes('critical') 
                                    ? 'bg-red-500/20 text-red-400'
                                    : out.skill.rating?.toLowerCase().includes('good') || out.skill.rating?.toLowerCase().includes('high')
                                      ? 'bg-orange-500/20 text-orange-400'
                                      : 'bg-emerald-500/20 text-emerald-400'
                                }`}>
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
            <div className="flex items-center gap-1 cursor-pointer hover:bg-zinc-900/10 px-1 rounded">
              <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" viewBox="0 0 16 16" fill="currentColor"><path fillRule="evenodd" clipRule="evenodd" d="M10.07 14.93L15 10v-4L10.07 1.07 8.66 2.5l3.8 3.8-9.45-.02v2l9.45.01-3.8 3.8 1.41 1.43V14.93z" /></svg>
              main*
            </div>
            <div className="flex items-center gap-1 sm:gap-2 hover:bg-zinc-900/10 px-1 rounded cursor-pointer">
              <span className="flex items-center"><X size={10}  className="mr-0.5 sm:mr-1" />0</span>
              <span className="flex items-center">⚠ 0</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 hidden sm:flex">
            <span className="hover:bg-zinc-900/10 px-1 rounded cursor-pointer">Ln 17, Col 21</span>
            <span className="hover:bg-zinc-900/10 px-1 rounded cursor-pointer">Spaces: 4</span>
            <span className="hover:bg-zinc-900/10 px-1 rounded cursor-pointer">UTF-8</span>
            <span className="hover:bg-zinc-900/10 px-1 rounded cursor-pointer">Python 3.10.12</span>
            <span className="hover:bg-zinc-900/10 px-1 rounded cursor-pointer">Prettier</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
