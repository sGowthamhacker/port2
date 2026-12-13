import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { Folder, FolderOpen, ChevronDown, Linkedin, Github, Twitter, Instagram, MessageCircle, Lock, KeyRound, Send, CheckCircle2, X, Network, Activity, ShieldCheck } from 'lucide-react';
import { useData } from '../context/DataContext';
import { Signature } from '../components/Signature';
import { DocumentViewer } from '../components/DocumentViewer';
import { FindingKeychain } from '../components/FindingKeychain';
import { useHistoryModal } from '../hooks/useHistoryModal';
import { getSafeHttpUrl, getSafeMediaUrl } from '../utils/url';
import { playCyberSuccessSound } from '../utils/cyberAudio';
import { getAppZoom } from '../utils/viewportScale';

export const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <div className="font-mono text-[11px] text-orange-400 tracking-[1.5px] uppercase mb-4 flex gap-2">
    <span className="text-zinc-500">//</span> {children}
  </div>
);

// High-level creative deciphering terminal text animation component
export const DecryptedText = ({ text, delay = 0, speed = 25, increment = 0.35, resolvedClassName = "text-zinc-100", scrambledClassName = "text-orange-500/80 font-mono font-bold animate-pulse" }: { text: string; delay?: number; speed?: number; increment?: number; resolvedClassName?: string; scrambledClassName?: string }) => {
  const [charsList, setCharsList] = useState<string[]>(text.split(''));
  const [progress, setProgress] = useState(0);
  
  useEffect(() => {
    let timer: NodeJS.Timeout;
    const chars = 'ABCDEFGHJKMNPQRSTWXYZabcdefghijkmnopqrstwxyz23456789@#$%&*+=?';
    let iteration = 0;
    
    const startTimeout = setTimeout(() => {
      timer = setInterval(() => {
        setCharsList(
          text
            .split('')
            .map((char, index) => {
              if (char === ' ') return ' ';
              if (index < Math.floor(iteration)) {
                return text[index];
              }
              return chars[Math.floor(Math.random() * chars.length)];
            })
        );
        setProgress(iteration);
        
        if (iteration >= text.length) {
          clearInterval(timer);
          setCharsList(text.split(''));
        }
        iteration += increment; // Slower incremental decoding speed
      }, speed);
    }, delay);

    return () => {
      clearTimeout(startTimeout);
      clearInterval(timer);
    };
  }, [text, delay, speed]);

  // Group chars into words to prevent awkward line breaks on mobile
  const words: { isSpace: boolean; items: { char: string; index: number }[] }[] = [];
  let currentWord: { char: string; index: number }[] = [];
  
  charsList.forEach((char, index) => {
    if (char === ' ') {
      if (currentWord.length > 0) {
        words.push({ isSpace: false, items: currentWord });
        currentWord = [];
      }
      words.push({ isSpace: true, items: [{ char, index }] });
    } else {
      currentWord.push({ char, index });
    }
  });
  if (currentWord.length > 0) {
    words.push({ isSpace: false, items: currentWord });
  }

  return (
    <span className="tracking-wide select-none block sm:inline">
      {words.map((word, wIdx) => (
        <span key={wIdx} className={word.isSpace ? 'inline' : 'inline-block whitespace-nowrap'}>
          {word.items.map(({ char, index }) => {
            const isDecoded = index < Math.floor(progress) || progress >= text.length;
            const isS = char === 'S' || char === 's';
            const isGowthamS = text.trim() === 'Gowtham S';
            const isLastS = isS && index === text.length - 1;

            if (isLastS && isDecoded && isGowthamS) {
              return (
                <motion.span
                  key={index}
                  className={`inline-block group relative transition-all duration-150 cursor-help ${
                    isDecoded 
                      ? resolvedClassName 
                      : scrambledClassName
                  }`}
                  whileHover={{ scale: 1.2 }}
                >
                  {char}
                  {/* Dropdown Card Tag */}
                  <span className="absolute top-full right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 mt-2 px-3 py-2 bg-zinc-900/95 border border-emerald-500/30 rounded-md shadow-[0_4px_20px_rgba(16,185,129,0.15)] text-[10px] text-emerald-300 opacity-0 group-hover:opacity-100 group-active:opacity-100 transform origin-top-right sm:origin-top -translate-y-2 group-hover:translate-y-0 group-active:translate-y-0 scale-95 group-hover:scale-100 group-active:scale-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-50 flex items-center gap-2 backdrop-blur-md">
                     <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                     <span><strong className="text-emerald-400">S</strong>ecurity • <strong className="text-emerald-400">S</strong>ecure • <strong className="text-emerald-400">S</strong>afe</span>
                  </span>
                </motion.span>
              );
            }

            return (
              <span
                key={index}
                className={`transition-all duration-150 ${
                  isDecoded 
                    ? resolvedClassName 
                    : scrambledClassName
                }`}
              >
                {char}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
};

export function Dashboard({ setActiveTab }: { setActiveTab?: (id: any) => void }) {
  const { data } = useData();
  const dashboardInfo = data?.dashboardInfo || {} as any;
  const dashboardStats = data?.dashboardStats || [];
  
  const [viewResumeModalOpen, setViewResumeModalOpen] = useState(false);
  useHistoryModal({ isOpen: viewResumeModalOpen, setIsOpen: setViewResumeModalOpen, modalName: "resumeView" });

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-10 w-full">
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 mt-2 w-full items-start">
        <div className="w-full lg:flex-1">
          <div className="flex flex-row items-center gap-4 sm:gap-6 mb-6">
            {getSafeMediaUrl(dashboardInfo.avatarUrl) && (
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 shrink-0">
                <img 
                  src={getSafeMediaUrl(dashboardInfo.avatarUrl)!} 
                  alt="Profile" 
                  className="w-full h-full object-cover rounded-2xl border border-zinc-800 shadow-xl hover:border-zinc-600 transition-colors duration-300"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
            <div className="flex flex-col items-start">
              <h1 className="font-sans text-3xl sm:text-4xl md:text-5xl font-bold leading-tight mb-2 text-zinc-100 break-words text-left">
                <DecryptedText text={dashboardInfo.name || "Gowtham S"} delay={100} speed={30} increment={0.2} />
              </h1>
              {dashboardInfo.role && (
                <div className="font-mono text-[13px] sm:text-sm text-orange-400 break-words">
                  <DecryptedText text={dashboardInfo.role} delay={450} speed={15} />
                </div>
              )}
            </div>
          </div>
          <p className="text-zinc-400 text-[15.5px] leading-[1.8] mb-8 font-body whitespace-pre-line text-justify md:text-left">
            {dashboardInfo.intro}
          </p>
          <div className="flex gap-3 flex-wrap">
            <button 
              onClick={() => setActiveTab?.('proxy')}
              className="font-mono text-xs font-bold px-4 py-2.5 rounded border border-orange-500 bg-orange-500 text-zinc-950 hover:bg-orange-400 transition-colors"
            >
              View findings
            </button>
            <button 
              onClick={() => setActiveTab?.('repeater')}
              className="font-mono text-xs font-bold px-4 py-2.5 rounded border border-zinc-700 hover:border-zinc-500 text-zinc-200 transition-colors"
            >
              See projects
            </button>
            <button 
              onClick={() => setActiveTab?.('contact')}
              className="font-mono text-xs font-bold px-4 py-2.5 rounded border border-zinc-700 hover:border-zinc-500 text-zinc-200 transition-colors"
            >
              Contact
            </button>
          </div>
        </div>
        
        <div className="w-full lg:flex-1 flex flex-col gap-6 max-w-full">
          <div className="bg-[#111111] border border-zinc-800/50 rounded-xl overflow-hidden shadow-2xl">

          <div className="bg-[#1a1a1a] px-4 py-3 border-b border-zinc-800/50 flex justify-between items-center">
            {/* Window Controls */}
            <div className="flex gap-2 shrink-0">
              <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]"></div>
            </div>
            {/* Title Bar */}
            <span className="font-mono text-[10px] sm:text-[11.5px] text-zinc-500 font-medium truncate ml-2">
              {dashboardInfo.host}/whoami
            </span>
          </div>
          <pre className="p-4 sm:p-6 font-mono text-[11px] sm:text-[13px] leading-loose text-zinc-200 overflow-x-hidden whitespace-pre-wrap break-words bg-[#0c0c0e]">
            <span className="text-[#34d399] font-bold">GET</span> <span className="text-zinc-100 break-all">/whoami HTTP/1.1</span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Host:</span> <span className="text-zinc-100 font-medium break-all">{dashboardInfo.host}</span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Role:</span> <span className="text-zinc-100 font-medium">{dashboardInfo.role}</span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Platforms:</span> <span className="text-zinc-100 font-medium">{dashboardInfo.platforms}</span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Focus:</span> <span className="text-zinc-100 font-medium">{dashboardInfo.focus}</span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Experience:</span> <span className="text-zinc-100 font-medium">{dashboardInfo.experience}</span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Location:</span> <span className="text-zinc-100 font-medium">{dashboardInfo.location}</span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Availability:</span> <span className="text-zinc-100 font-medium">{dashboardInfo.availability}</span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Resume:</span> <span className="text-zinc-100 font-medium break-all relative group/resume inline-flex items-center gap-2">
              {getSafeMediaUrl(dashboardInfo.resume, { allowDataPdf: true }) ? (
                <>
                  <a href={getSafeMediaUrl(dashboardInfo.resume, { allowDataPdf: true })!} download="Gowtham_Resume" className="text-orange-400 hover:text-orange-300 underline decoration-orange-500/30 underline-offset-2 transition-colors inline-block break-all">
                    [Download]
                  </a>
                  <button 
                    onClick={() => setViewResumeModalOpen(true)}
                    className="text-emerald-400 hover:text-emerald-300 underline decoration-emerald-500/30 underline-offset-2 transition-colors inline-block"
                  >
                    [View File]
                  </button>

                  {/* Desktop Hover Popup */}
                  <div className="absolute left-1/2 bottom-full mb-2 -translate-x-1/2 sm:left-full sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:ml-4 sm:translate-x-0 hidden md:group-hover/resume:block z-50 transition-opacity duration-300 animate-in fade-in zoom-in-95 pointer-events-none">
                    <div className="w-[300px] h-[400px] lg:w-[450px] lg:h-[550px] bg-zinc-950 border border-emerald-500/30 rounded-lg shadow-[0_0_30px_rgba(16,185,129,0.15)] overflow-hidden flex flex-col">
                      <div className="bg-zinc-900/80 px-3 py-2 border-b border-zinc-800 flex justify-between items-center text-xs text-zinc-400 font-mono backdrop-blur-sm">
                        <span>Resume Preview</span>
                        <span className="text-emerald-400 font-bold">Gowtham_Resume</span>
                      </div>
                      <div className="flex-1 w-full bg-zinc-900/50 p-1">
                        <DocumentViewer url={dashboardInfo.resume || ''} />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                dashboardInfo.resume
              )}
            </span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Contact:</span>{' '}
            <span 
              id="email-hover-element" 
              className="group/email-element relative inline-flex flex-wrap items-center gap-2.5 align-middle transition-all duration-300 w-full sm:w-auto mt-1 sm:mt-0"
            >
              <a 
                href={`mailto:${encodeURIComponent(dashboardInfo?.contact || 'gowthamgowtham7672@gmail.com')}`}
                className="group/mail relative inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 hover:border-orange-400 text-orange-400 hover:text-orange-300 font-bold transition-all duration-300 hover:shadow-[0_0_14px_rgba(249,115,22,0.4)] break-all w-fit"
                title="Send direct email"
              >
                <span className="relative break-all">
                  {dashboardInfo?.contact || 'gowthamgowtham7672@gmail.com'}
                  {/* Absolutely positioned underline with 300ms transition duration triggered via group-hover */}
                  <span className="absolute left-0 -bottom-0.5 w-0 h-[1.5px] bg-gradient-to-r from-orange-400 to-amber-300 group-hover/email-element:w-full transition-all duration-300 ease-out pointer-events-none" />
                </span>
              </a>

              {/* Crystal "Hire Me" Badge with 300ms transition effect on hover */}
              <button
                onClick={() => setActiveTab?.('contact')}
                type="button"
                className="group/hire relative inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tracking-wide uppercase text-emerald-300 bg-gradient-to-r from-emerald-950/80 via-teal-900/60 to-emerald-950/80 border border-emerald-400/40 hover:border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)] hover:shadow-[0_0_20px_rgba(52,211,153,0.5)] backdrop-blur-md transition-all duration-300 opacity-100 sm:opacity-0 translate-x-0 sm:-translate-x-3 pointer-events-auto sm:pointer-events-none group-hover/email-element:opacity-100 group-hover/email-element:translate-x-0 group-hover/email-element:pointer-events-auto group-hover/email-element:border-emerald-300 group-hover/email-element:shadow-[0_0_18px_rgba(52,211,153,0.45)] hover:!scale-105 active:scale-95 cursor-pointer overflow-hidden mt-1 sm:mt-0"
              >
                {/* Slow crystal gleam shimmer */}
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-300/20 to-transparent -translate-x-full group-hover/hire:translate-x-full group-hover/email-element:translate-x-full transition-transform duration-700 ease-in-out pointer-events-none" />
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 duration-1000" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                </span>
                <span className="relative font-bold text-emerald-200 group-hover/hire:text-white transition-colors duration-300">
                  Hire Me
                </span>
                <span className="text-[10px] text-emerald-400/80 group-hover/hire:text-emerald-200 transition-colors">✨</span>
              </button>
            </span>{'\n'}
            <span className="text-[#38bdf8] font-semibold">Status:</span> <span className="text-[#34d399] font-bold">{dashboardInfo.status}</span>
          </pre>
          </div>
          
          <div className="flex flex-wrap border border-zinc-800 rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-zinc-800">
            {(dashboardStats || []).map((s,i) => {
              const angleType = i % 3;
              let initProps = { opacity: 0, x: 0, y: 25, scale: 0.92, rotate: 0 };
              if (angleType === 0) {
                initProps = { opacity: 0, x: -30, y: -15, scale: 0.93, rotate: -2 };
              } else if (angleType === 2) {
                initProps = { opacity: 0, x: 30, y: -15, scale: 0.93, rotate: 2 };
              } else {
                initProps = { opacity: 0, x: 0, y: 30, scale: 0.91, rotate: 0 };
              }
              return (
                <motion.div 
                  key={i} 
                  initial={initProps}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                  transition={{ delay: i * 0.1, type: "spring", stiffness: 120, damping: 14 }}
                  className="flex-1 min-w-[120px] p-4 bg-zinc-900"
                >
                  <div className="font-mono text-2xl font-bold text-orange-400">{s.n}</div>
                  <div className="font-mono text-[10px] text-zinc-500 tracking-wider uppercase mt-1">{s.l}</div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {viewResumeModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-12 bg-black/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-5xl h-full max-h-[90vh] bg-zinc-950 border border-emerald-500/30 rounded-xl shadow-[0_0_50px_rgba(16,185,129,0.15)] flex flex-col overflow-hidden relative"
            >
              <div className="flex justify-between items-center px-4 py-3 border-b border-zinc-800 bg-zinc-900/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400 font-mono text-sm">
                    R
                  </div>
                  <div>
                    <h3 className="font-mono text-sm text-zinc-200 font-bold">Gowtham_Resume</h3>
                    <p className="font-mono text-[10px] text-zinc-500">Document Preview</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getSafeMediaUrl(dashboardInfo.resume, { allowDataPdf: true }) && (
                    <a 
                      href={getSafeMediaUrl(dashboardInfo.resume, { allowDataPdf: true })!} 
                      download="Gowtham_Resume" 
                      className="px-3 py-1.5 bg-orange-500 hover:bg-orange-400 text-zinc-950 font-mono text-xs font-bold rounded transition-colors"
                    >
                      Download
                    </a>
                  )}
                  <button 
                    onClick={() => setViewResumeModalOpen(false)}
                    className="p-2 text-zinc-400 hover:text-white transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
                </div>
              </div>
              <div className="flex-1 w-full bg-zinc-900/50 p-2 sm:p-4 overflow-hidden">
                {getSafeMediaUrl(dashboardInfo.resume) && (dashboardInfo.resume?.startsWith('data:image') || dashboardInfo.resume?.match(/\.(jpg|jpeg|png|gif|webp)(\?|$)/i)) ? (
                  <img src={getSafeMediaUrl(dashboardInfo.resume)!} alt="Resume" className="w-full h-full object-contain force-white-bg rounded" />
                ) : (
                  <DocumentViewer url={dashboardInfo.resume || ''} />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

type Endpoint = {
  id: string;
  method: string;
  url: string;
  status: string;
  length: number;
  mime: string;
  request: string;
  response: string;
};

type TreePath = {
  id: string;
  label: string;
  endpoints: Endpoint[];
};

export function About() {
  const { data } = useData();
  const aboutInfo = data?.aboutInfo || {} as any;
  const achievements = data?.achievements || [];
  
  const siteMapData = React.useMemo<Record<string, TreePath>>(() => ({
    'about_me': {
      id: 'about_me',
      label: '/about_me',
      endpoints: [
        {
          id: 'bio',
          method: 'GET',
          url: '/about_me/bio',
          status: "200 OK",
          length: 382,
          mime: 'text/plain',
          request: `GET /about_me/bio HTTP/1.1\nHost: gowthamsecs.vercel.app\nUser-Agent: Talent-Scout/v2.1\nAccept: text/plain\nX-Request-Intent: Hire`,
          response: `HTTP/1.1 200 OK\nContent-Type: text/plain\nServer: Node.js\nX-Status: Open-to-work\n\n${aboutInfo.bio || ''}`
        },
        {
          id: 'contact',
          method: 'GET',
          url: '/about_me/contact',
          status: "202 Accepted",
          length: 340,
          mime: 'application/json',
          request: `GET /about_me/contact HTTP/1.1\nHost: gowthamsecs.vercel.app\nUser-Agent: PostmanRuntime/7.28.4\nAccept: application/json\nX-Action: Message`,
          response: `HTTP/1.1 202 Accepted\nContent-Type: application/json\nServer: SendGrid-Proxy\nX-Response-Time: 45ms\n\n{\n  "location": "${aboutInfo.location || ''}",\n  "status": "${aboutInfo.status || ''}",\n  "availability": "${aboutInfo.availability || ''}"\n}`
        }
      ]
    },
    'achievements': {
      id: 'achievements',
      label: '/achievements',
      endpoints: (achievements || []).map((a: any, i: number) => ({
        id: `achievement_${i}`,
        method: 'GET',
        url: `/achievements/${a?.title ? a.title.replace(/\s+/g, '-').toLowerCase() : i}`,
        status: "200 OK",
        length: 120,
        mime: 'text/plain',
        request: `GET /achievements/${i} HTTP/1.1\nHost: gowthamsecs.vercel.app\nUser-Agent: Talent-Scout/v2.1\nAccept: text/plain`,
        response: `HTTP/1.1 200 OK\n\n${a?.title || ''}\n\n${a?.detail || ''}`
      }))
    }
  }), [aboutInfo, achievements]);

  const [activePath, setActivePath] = useState<string>('about_me');
  const [activeEndpointId, setActiveEndpointId] = useState<string>('bio');
  const [inspectorTab, setInspectorTab] = useState<'request' | 'response'>('request');
  const [sendState, setSendState] = useState<'waiting'|'sending'|'sent'>('waiting');

  const activePathData = siteMapData[activePath];
  const activeEndpoint = activePathData?.endpoints.find(e => e.id === activeEndpointId) || activePathData?.endpoints[0];

  useEffect(() => {
    if (activePathData && activePathData.endpoints.length > 0) {
       setActiveEndpointId(activePathData.endpoints[0].id);
    }
  }, [activePath, activePathData]);

  useEffect(() => {
    setSendState('waiting');
    setInspectorTab('request');
  }, [activeEndpointId]);

  const handleSend = () => {
    if (sendState === 'sending') return;
    setSendState('sending');
    setTimeout(() => {
      setSendState('sent');
      setInspectorTab('response');
    }, 600);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 sm:p-6 md:p-10 w-full flex flex-col h-full">
      {/* 3-pane Layout */}
      <div className="flex flex-col md:flex-row gap-4 md:h-[calc(100vh-220px)] md:min-h-[500px] h-auto">
         {/* Left pane: Site Map Tree */}
         <div className="w-full md:w-[260px] h-[150px] md:h-auto border border-zinc-800 bg-[#0a0a0a] rounded-xl flex flex-col shrink-0 shadow-xl overflow-hidden">
           <div className="bg-[#111] border-b border-zinc-800 px-3 py-2 font-mono text-[11px] text-zinc-400 uppercase tracking-wider">
             Site map
           </div>
           <div className="p-3 font-mono text-[12px] overflow-y-auto scrollbar-hide select-none flex-1">
              <div className="flex items-center gap-2 text-zinc-200 mb-1">
                <span className="text-[10px]">▼</span> <span className="text-zinc-100 font-bold">https://gowthamsecs.vercel.app</span>
              </div>
              <div className="pl-4 flex flex-col gap-1 border-l border-zinc-800/80 ml-[5px]">
                {(Object.values(siteMapData) as TreePath[]).map((pathNode) => (
                  <div
                    key={pathNode.id}
                    onClick={() => setActivePath(pathNode.id)}
                    className={`flex items-center gap-2 cursor-pointer px-2 py-1.5 rounded-sm relative transition-colors ${activePath === pathNode.id ? 'bg-zinc-800/80 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50'}`}
                  >
                    <span className="absolute -left-[5px] w-2.5 border-t border-zinc-800/80"></span>
                    {activePath === pathNode.id ? <FolderOpen size={14} className="ml-1 text-orange-400" /> : <Folder size={14} className="ml-1 text-zinc-500" />} {pathNode.label}
                  </div>
                ))}
              </div>
           </div>
         </div>

         {/* Right side: Top (List) and Bottom (Inspector) */}
         <div className="flex-1 flex flex-col gap-4 min-w-0 h-auto">
           {/* Top: Endpoints Table */}
           <div className="flex-1 min-h-[150px] md:min-h-[200px] border border-zinc-800 bg-[#0a0a0a] rounded-xl flex flex-col shadow-xl overflow-hidden">
             <div className="overflow-x-auto overflow-y-auto scrollbar-hide flex-1">
               <table className="w-full text-left font-mono text-[11.5px] whitespace-nowrap">
                 <thead className="bg-[#111] text-zinc-400 sticky top-0 border-b border-zinc-800">
                   <tr>
                     <th className="px-4 py-2 font-normal">Method</th>
                     <th className="px-4 py-2 font-normal">URL</th>
                     <th className="px-4 py-2 font-normal">Status</th>
                     <th className="px-4 py-2 font-normal">Length</th>
                     <th className="px-4 py-2 font-normal">MIME type</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-zinc-900">
                   {activePathData?.endpoints.map((ep) => (
                     <tr 
                       key={ep.id}
                       onClick={() => setActiveEndpointId(ep.id)}
                       className={`cursor-pointer transition-colors ${activeEndpointId === ep.id ? 'bg-zinc-800/80' : 'hover:bg-zinc-900/50'}`}
                     >
                       <td className={`px-4 py-2 font-bold ${ep.method === 'GET' ? 'text-emerald-400' : 'text-orange-400'}`}>{ep.method}</td>
                       <td className={`px-4 py-2 ${activeEndpointId === ep.id ? 'text-orange-100' : 'text-zinc-300'}`}>{ep.url}</td>
                       <td className={`px-4 py-2 ${String(ep.status).startsWith('2') ? 'text-emerald-400' : (String(ep.status).startsWith('3') ? 'text-blue-400' : 'text-orange-400')}`}>{ep.status}</td>
                       <td className="px-4 py-2 text-zinc-400">{ep.length}</td>
                       <td className="px-4 py-2 text-zinc-400">{ep.mime}</td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
           </div>

           {/* Bottom: Inspector */}
           <div className="h-[300px] border border-zinc-800 bg-[#0a0a0a] rounded-xl flex flex-col shadow-xl overflow-hidden">
             <div className="flex border-b border-zinc-800 bg-[#111] items-center">
               <button
                 onClick={() => setInspectorTab('request')}
                 className={`px-4 py-2 text-[11.5px] font-mono tracking-wide border-b-2 transition-colors ${inspectorTab === 'request' ? 'text-orange-400 border-orange-500 bg-zinc-800/80' : 'text-zinc-400 border-transparent hover:text-zinc-200'}`}
               >
                 Request
               </button>
               <button
                 onClick={() => { if (sendState === 'sent') setInspectorTab('response'); }}
                 className={`px-4 py-2 text-[11.5px] font-mono tracking-wide border-b-2 transition-colors ${inspectorTab === 'response' ? 'text-orange-400 border-orange-500 bg-zinc-800/80' : sendState === 'sent' ? 'text-zinc-400 border-transparent hover:text-zinc-200' : 'text-zinc-400 border-transparent cursor-not-allowed'}`}
               >
                 Response
               </button>
               <div className="ml-auto px-3 py-1.5 flex items-center gap-4">
                 <span className="text-[10px] font-mono text-zinc-500"><span className="uppercase">Target:</span> gowthamsecs.vercel.app</span>
                 <button 
                   onClick={handleSend}
                   disabled={sendState === 'sending'}
                   className="font-mono text-[10.5px] px-3 py-1 rounded bg-orange-500 text-zinc-950 font-bold hover:bg-orange-400 transition-colors disabled:opacity-50"
                 >
                   {sendState === 'sending' ? 'Sending...' : 'Send ▸'}
                 </button>
               </div>
             </div>
             <div className="flex-1 overflow-auto p-4 font-mono text-[12.5px] leading-relaxed text-zinc-300 whitespace-pre-wrap break-words scrollbar-hide">
               {activeEndpoint ? (
                 inspectorTab === 'request' ? (
                   <div>
                     <span className="text-emerald-400 font-bold">{activeEndpoint.request.split(' ')[0]}</span> {activeEndpoint.request.split('\n')[0].split(' ').slice(1).join(' ')}<br/>
                     {activeEndpoint.request.split('\n').slice(1).map((line, i) => (
                       <React.Fragment key={i}>
                         <span className="text-blue-400 font-bold">{line.split(':')[0]}:</span>
                         <span className="text-zinc-100">{line.split(':').slice(1).join(':')}</span>
                         <br/>
                       </React.Fragment>
                     ))}
                   </div>
                 ) : sendState === 'sent' ? (
                   <div>
                     <span className={`font-bold ${String(activeEndpoint.status).startsWith('2') ? 'text-emerald-400' : (String(activeEndpoint.status).startsWith('3') ? 'text-blue-400' : 'text-orange-400')}`}>{activeEndpoint.response.split('\n')[0]}</span><br/>
                     {activeEndpoint.response.split('\n\n')[0].split('\n').slice(1).map((line, i) => (
                       <React.Fragment key={i}>
                         <span className="text-blue-400 font-bold">{line.split(':')[0]}:</span>
                         <span className="text-zinc-100">{line.split(':').slice(1).join(':')}</span>
                         <br/>
                       </React.Fragment>
                     ))}
                     <br/><br/>
                     <div className={activeEndpoint.mime === 'application/json' ? 'text-orange-300' : 'text-zinc-300'}>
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
                         {activeEndpoint.response.split('\n\n').slice(1).join('\n\n')}
                       </ReactMarkdown>
                     </div>
                   </div>
                 ) : (
                   <span className="text-zinc-500 italic">Click Send to fetch response.</span>
                 )
               ) : (
                 <span className="text-zinc-400">No endpoint selected</span>
               )}
             </div>
           </div>
         </div>
      </div>
    </motion.div>
  );
}

export function Findings() {
  const { data: { findings } } = useData();
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredDesc, setHoveredDesc] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const hoverTimer = React.useRef<NodeJS.Timeout | null>(null);
  const [isKeyArmed, setIsKeyArmed] = useState(false);
  const [hoveredLockId, setHoveredLockId] = useState<string | null>(null);
  const [accessRequestFinding, setAccessRequestFinding] = useState<any>(null);
  const [reqForm, setReqForm] = useState({ name: '', email: '', message: '' });
  const [reqStatus, setReqStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [reqError, setReqError] = useState('');
  const [reqVerifyState, setReqVerifyState] = useState<'idle' | 'verifying' | 'verified'>('idle');
  const [reqCaptchaToken, setReqCaptchaToken] = useState<string | null>(null);
  const reqVerifyTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const [requestNotice, setRequestNotice] = useState<string | null>(null);

  useHistoryModal({ isOpen: !!selectedArticle, setIsOpen: (open) => !open && setSelectedArticle(null), modalName: "article" });
  useHistoryModal({ isOpen: !!accessRequestFinding, setIsOpen: (open) => !open && setAccessRequestFinding(null), modalName: "findingAccessRequest" });

  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  const getFindingId = (f: any) =>
    `${f?.title || f?.label || 'untitled'}::${f?.org || ''}::${f?.date || ''}`;

  const isFindingLocked = (f: any) => Boolean(f?.locked);

  const lockedCount = useMemo(
    () => findings.filter((f: any) => Boolean(f?.locked)).length,
    [findings]
  );

  const handleOpenAccessRequest = (findingId: string) => {
    setIsKeyArmed(false);
    setHoveredLockId(null);
    const matched = findings.find((item: any) => getFindingId(item) === findingId) as any;
    if (!matched || !isFindingLocked(matched)) return;

    const reportTitle = matched.title || matched.label || 'Untitled Report';
    const reportOrg = matched.org || 'Private Program';
    setReqForm((prev) => ({
      name: prev.name,
      email: prev.email,
      message: `Hi Gowtham, I would like to request access to the confidential finding report "${reportTitle}" (${reportOrg}).`,
    }));
    if (reqVerifyTimerRef.current) {
      clearTimeout(reqVerifyTimerRef.current);
      reqVerifyTimerRef.current = null;
    }
    setReqVerifyState('idle');
    setReqCaptchaToken(null);
    setReqStatus('idle');
    setReqError('');
    setAccessRequestFinding(matched);
  };

  const handleSubmitAccessRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessRequestFinding || reqStatus === 'sending') return;

    const cleanName = reqForm.name.trim();
    const cleanEmail = reqForm.email.trim();
    const cleanMsg = reqForm.message.trim();

    if (!cleanName || !cleanEmail || !cleanMsg) {
      setReqError('Please fill in your name, email, and message.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setReqError('Please enter a valid email address.');
      return;
    }

    if (reqVerifyState !== 'verified' || !reqCaptchaToken) {
      setReqError('Please verify that you are human');
      return;
    }

    const reportTitle = accessRequestFinding.title || accessRequestFinding.label || 'Untitled Report';
    const reportOrg = accessRequestFinding.org || 'Private Program';
    const reportDate = accessRequestFinding.date || 'Recent';
    const reportSeverity = accessRequestFinding.severity || 'Medium';

    const formattedMessage = [
      '[NDA Report Access Request]',
      `Finding: ${reportTitle}`,
      `Organization: ${reportOrg}`,
      `Severity: ${reportSeverity}`,
      `Date: ${reportDate}`,
      '',
      cleanMsg,
    ].join('\n');

    setReqError('');
    setReqStatus('sending');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          message: formattedMessage,
          captcha_token: reqCaptchaToken,
          finding_title: reportTitle,
          timestamp: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        playCyberSuccessSound();
        setReqStatus('sent');
        setRequestNotice('Request sent to Connect');
      } else {
        const resJson = await response.json().catch(() => ({}));
        setReqStatus('error');
        setReqError(resJson.error || 'Failed to send request. Please try again.');
      }
    } catch {
      setReqStatus('error');
      setReqError('Network error while sending request. Please try again.');
    }
  };

  useEffect(() => {
    if (!accessRequestFinding || reqStatus !== 'sent') return;
    const t = setTimeout(() => {
      setAccessRequestFinding(null);
    }, 3500);
    return () => clearTimeout(t);
  }, [accessRequestFinding, reqStatus]);

  useEffect(() => {
    if (!accessRequestFinding && reqVerifyTimerRef.current) {
      clearTimeout(reqVerifyTimerRef.current);
      reqVerifyTimerRef.current = null;
    }
  }, [accessRequestFinding]);

  useEffect(() => {
    if (!requestNotice) return;
    const t = setTimeout(() => setRequestNotice(null), 2800);
    return () => clearTimeout(t);
  }, [requestNotice]);

  useEffect(() => {
    if (!isKeyArmed && !accessRequestFinding) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (accessRequestFinding && reqStatus !== 'sending') {
        setAccessRequestFinding(null);
      } else if (isKeyArmed) {
        setIsKeyArmed(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isKeyArmed, accessRequestFinding, reqStatus]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const filteredFindings = findings.filter((f: any) => 
    (f.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
    (f.org || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (f.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredFindings.length / ITEMS_PER_PAGE) || 1;
  const paginatedFindings = filteredFindings.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleRowMouseEnter = (text: string, e: React.MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      setHoveredDesc(text);
    }, 1500);
  };

  const handleRowMouseMove = (e: React.MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleRowMouseLeave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setHoveredDesc(null);
  };

  const getSeverityBadge = (sev: string) => {
    switch (sev.toLowerCase()) {
      case 'critical':
        return <span className="inline-block px-1.5 py-0.5 border border-red-500/30 bg-red-500/10 text-red-500 text-[9px] uppercase tracking-wider">Critical</span>;
      case 'high':
        return <span className="inline-block px-1.5 py-0.5 border border-orange-500/30 bg-orange-500/10 text-orange-500 text-[9px] uppercase tracking-wider">High</span>;
      case 'medium':
        return <span className="inline-block px-1.5 py-0.5 border border-yellow-500/30 bg-yellow-500/10 text-yellow-500 text-[9px] uppercase tracking-wider">Medium</span>;
      default:
        return <span className="inline-block px-1.5 py-0.5 border border-blue-500/30 bg-blue-500/10 text-blue-400 text-[9px] uppercase tracking-wider">{sev}</span>;
    }
  };

  const renderAccessRequestModal = () => {
    if (typeof document === 'undefined') return null;

    return createPortal(
      <AnimatePresence>
        {accessRequestFinding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (reqStatus !== 'sending') setAccessRequestFinding(null);
            }}
            className="no-global-scroll fixed inset-0 z-[140] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-xl shadow-[0_24px_80px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[90dvh]"
            >
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-zinc-800 bg-zinc-900/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-mono text-sm font-bold text-zinc-100 truncate">
                      Request Confidential Report
                    </h3>
                    <p className="font-mono text-[10px] text-zinc-400 truncate">
                      Sent directly to Connect · Shared personally after review
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (reqStatus !== 'sending') setAccessRequestFinding(null);
                  }}
                  aria-label="Close request modal"
                  className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto space-y-4">
                {/* Locked Finding Summary */}
                <div className="p-3.5 rounded-lg bg-zinc-900/60 border border-zinc-800 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      {getSeverityBadge(accessRequestFinding.severity || 'Medium')}
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-red-500/30 bg-red-500/10 text-red-400 font-mono text-[9px] uppercase tracking-wider">
                        <Lock className="w-2.5 h-2.5" /> NDA Locked
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-zinc-500">
                      {accessRequestFinding.date || 'Recent'}
                    </span>
                  </div>
                  <div className="font-mono text-xs sm:text-sm font-bold text-zinc-100 leading-snug break-words">
                    {accessRequestFinding.title || accessRequestFinding.label || 'Untitled Report'}
                  </div>
                  <div className="font-mono text-[11px] text-zinc-400">
                    Target: <span className="text-zinc-300">{accessRequestFinding.org || 'Private Program'}</span>
                  </div>
                </div>

                {reqStatus === 'sent' ? (
                  <div className="pt-5 pb-4 px-5 rounded-lg border border-orange-500/30 bg-zinc-900/60 text-center space-y-3 relative overflow-hidden">
                    <div className="w-11 h-11 mx-auto rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-mono text-xs sm:text-sm font-bold text-emerald-300 uppercase tracking-wider">
                        Request Sent to Connect
                      </h4>
                      <p className="font-mono text-[11px] text-zinc-400 leading-relaxed max-w-sm mx-auto">
                        This report stays locked publicly and will be shared with you personally after review.
                      </p>
                    </div>

                    {/* Identity Verified Signature Animation */}
                    <div className="pt-2 flex flex-col items-center justify-center">
                      <span className="font-mono text-[9px] uppercase tracking-widest text-orange-500 border-b border-zinc-700/70 pb-1 mb-1">
                        Request Accepted &amp; Identity Verified
                      </span>
                      <div className="w-[180px] h-[68px] relative">
                        <Signature
                          key="access-request-accepted"
                          once={false}
                          inView={false}
                          className="drop-shadow-[0_0_8px_rgba(249,115,22,0.45)]"
                          color="#fb923c"
                        />
                      </div>
                    </div>

                    <div className="font-mono text-[9.5px] text-zinc-500 uppercase tracking-wider">
                      Closing automatically after verification...
                    </div>
                    <motion.div
                      initial={{ scaleX: 1 }}
                      animate={{ scaleX: 0 }}
                      transition={{ duration: 3.5, ease: 'linear' }}
                      style={{ transformOrigin: 'left' }}
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-500 to-emerald-400"
                    />
                  </div>
                ) : (
                  <form onSubmit={handleSubmitAccessRequest} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-mono text-[10px] text-zinc-400 tracking-widest uppercase mb-1.5">
                          Your Name
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={100}
                          autoFocus
                          value={reqForm.name}
                          onChange={(e) => setReqForm((p) => ({ ...p, name: e.target.value }))}
                          placeholder="Full name"
                          className="w-full bg-zinc-900/90 border border-zinc-700 focus:border-orange-500 rounded-md px-3 py-2 text-xs font-mono text-zinc-100 outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[10px] text-zinc-400 tracking-widest uppercase mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={reqForm.email}
                          onChange={(e) => setReqForm((p) => ({ ...p, email: e.target.value }))}
                          placeholder="you@company.com"
                          className="w-full bg-zinc-900/90 border border-zinc-700 focus:border-orange-500 rounded-md px-3 py-2 text-xs font-mono text-zinc-100 outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] text-zinc-400 tracking-widest uppercase mb-1.5">
                        Message / Reason for Access
                      </label>
                      <textarea
                        required
                        maxLength={4500}
                        rows={4}
                        value={reqForm.message}
                        onChange={(e) => setReqForm((p) => ({ ...p, message: e.target.value }))}
                        placeholder="Share your role or why you'd like to review this report..."
                        className="w-full bg-zinc-900/90 border border-zinc-700 focus:border-orange-500 rounded-md px-3 py-2 text-xs font-mono text-zinc-100 outline-none transition-colors resize-y min-h-[96px]"
                      />
                    </div>

                    {reqError && (
                      <div className="px-3 py-2 rounded-md border border-red-500/40 bg-red-950/30 font-mono text-[11px] text-red-400">
                        {reqError}
                      </div>
                    )}

                    <div className="flex flex-row justify-between items-center gap-2 sm:gap-4 pt-1 w-full">
                      {/* Verify Human (Captcha Style - matches Contact page) */}
                      <button
                        type="button"
                        onClick={() => {
                          if (reqVerifyState !== 'idle') return;
                          setReqError('');
                          setReqVerifyState('verifying');
                          if (reqVerifyTimerRef.current) clearTimeout(reqVerifyTimerRef.current);
                          reqVerifyTimerRef.current = setTimeout(() => {
                            setReqVerifyState('verified');
                            const generatedToken = `gs-sec-${Math.random().toString(36).substring(2, 15)}-${Date.now()}`;
                            setReqCaptchaToken(generatedToken);
                            playCyberSuccessSound();
                          }, 1200);
                        }}
                        className={`flex items-center gap-2 sm:gap-3 cursor-pointer group bg-zinc-900 border rounded px-2.5 sm:px-3 py-2 transition-colors ${
                          reqVerifyState === 'verified'
                            ? 'border-orange-500/50'
                            : 'border-zinc-800 hover:border-zinc-700'
                        }`}
                      >
                        <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-sm border bg-zinc-950 border-zinc-700 flex items-center justify-center shrink-0 shadow-inner">
                          {reqVerifyState === 'idle' && (
                            <div className="w-full h-full group-hover:bg-zinc-800 transition-colors" />
                          )}
                          {reqVerifyState === 'verifying' && (
                            <svg className="animate-spin w-3 h-3 sm:w-3.5 sm:h-3.5 text-orange-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                          )}
                          {reqVerifyState === 'verified' && (
                            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <span className={`font-mono whitespace-nowrap text-[9.5px] sm:text-[11px] uppercase tracking-wider ${reqVerifyState === 'verified' ? 'text-orange-500' : 'text-zinc-500 group-hover:text-zinc-400'} transition-colors`}>
                          {reqVerifyState === 'verifying' ? 'Verifying...' : 'Verify Human'}
                        </span>
                      </button>

                      {/* Submit Button */}
                      <button
                        type="submit"
                        disabled={reqStatus === 'sending' || reqVerifyState !== 'verified'}
                        className={`inline-flex items-center gap-1.5 font-mono whitespace-nowrap text-[9.5px] sm:text-[11px] font-bold px-3 py-2 sm:px-4 sm:py-2.5 rounded border transition-colors ${
                          reqVerifyState === 'verified'
                            ? 'border-orange-500 bg-orange-500 text-zinc-950 hover:bg-orange-400 cursor-pointer'
                            : 'border-zinc-700 bg-zinc-800 text-zinc-500 cursor-not-allowed'
                        }`}
                      >
                        <Send className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>{reqStatus === 'sending' ? 'Transmitting...' : 'Send request ▸'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    );
  };

  if (selectedArticle) {
    const selectedId = getFindingId(selectedArticle);
    const selectedIsLocked = isFindingLocked(selectedArticle);
    const isDropTarget = hoveredLockId === selectedId;

    return (
      <>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative p-6 md:p-10 w-full flex flex-col min-h-[calc(100vh-86px)] bg-black no-global-scroll">
          <FindingKeychain
            isKeyArmed={isKeyArmed}
            onToggleArm={() => setIsKeyArmed((prev) => !prev)}
            lockedCount={lockedCount}
            onUnlockTarget={handleOpenAccessRequest}
            onHoverTargetChange={setHoveredLockId}
            unlockNotice={requestNotice}
          />

          <div className="mb-8 flex flex-col gap-4 pr-20 sm:pr-28">
            <button 
              onClick={() => setSelectedArticle(null)}
              className="group self-start text-[10px] font-mono font-bold text-zinc-400 hover:text-orange-400 uppercase tracking-widest transition-all duration-300 flex items-center gap-2.5 mb-4 px-3 py-2 bg-zinc-900/50 hover:bg-orange-500/10 border border-zinc-800 hover:border-orange-500/30 rounded-md"
            >
              <span className="text-zinc-500 group-hover:text-orange-500 transition-colors text-lg leading-none -mt-0.5">&larr;</span>
              <span>Back to Findings</span>
            </button>
            
            <div className="flex flex-wrap gap-2 mb-2">
              {getSeverityBadge(selectedArticle.severity || 'Medium')}
              <span className="inline-block px-1.5 py-0.5 border border-orange-500/30 bg-orange-500/10 text-orange-500 text-[9px] uppercase tracking-wider">CVSS {selectedArticle.cvss || 'N/A'}</span>
              <span className="inline-block px-1.5 py-0.5 border border-zinc-500/30 bg-zinc-800 text-zinc-300 text-[9px] uppercase tracking-wider">{selectedArticle.org || 'Unknown'}</span>
            </div>

            <h2 className="text-3xl md:text-4xl font-mono font-bold text-zinc-100 tracking-tighter">
              {selectedArticle.title || "Untitled Report"}
            </h2>
            
            <div className="flex items-center gap-4 text-zinc-500 font-mono text-[10px] uppercase pb-6 border-b border-zinc-800/80">
              <span>Date: {selectedArticle.date || "Recent"}</span>
              <span className={String(selectedArticle.reward || '').includes('$') ? 'text-emerald-400 font-bold bounty-shine' : 'text-orange-500'}>
                Reward: {selectedArticle.reward || "Swag"}
              </span>
            </div>
          </div>

          <div className="w-full">
            {selectedIsLocked ? (
              <div
                data-locked-finding-id={selectedId}
                onClick={() => {
                  if (isKeyArmed) handleOpenAccessRequest(selectedId);
                }}
                className={`flex flex-col items-center justify-center py-20 px-4 text-center border border-dashed mt-8 mb-8 transition-all duration-200 ${
                  isDropTarget
                    ? 'border-emerald-400 bg-emerald-950/25 shadow-[0_0_35px_rgba(52,211,153,0.2)] scale-[1.01]'
                    : isKeyArmed
                      ? 'border-orange-400/70 bg-orange-950/15 cursor-pointer hover:border-emerald-400 hover:bg-emerald-950/20'
                      : 'border-red-900/50 bg-red-950/10'
                }`}
              >
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center mb-6 transition-colors ${
                    isDropTarget
                      ? 'bg-emerald-500/20 border border-emerald-400/50'
                      : isKeyArmed
                        ? 'bg-orange-500/15 border border-orange-400/40 animate-pulse'
                        : 'bg-red-500/10'
                  }`}
                >
                  {isDropTarget ? (
                    <KeyRound className="w-8 h-8 text-emerald-400" />
                  ) : (
                    <Lock className={`w-8 h-8 ${isKeyArmed ? 'text-orange-400' : 'text-red-500'}`} />
                  )}
                </div>
                <h3 className={`font-mono text-2xl font-bold tracking-widest uppercase mb-4 ${isDropTarget ? 'text-emerald-400' : 'text-red-500'}`}>
                  {isDropTarget ? 'Release Key to Request Access' : 'Classified Report'}
                </h3>
                <p className="font-mono text-zinc-400 max-w-md mx-auto text-sm leading-relaxed mb-6">
                  ERROR: HTTP 403 FORBIDDEN.<br/><br/>
                  This vulnerability report is currently under a Non-Disclosure Agreement (NDA) or the affected organization has not authorized public disclosure.
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-zinc-800 bg-zinc-950/90 font-mono text-[11px] text-zinc-400">
                  <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                  <span>
                    {isKeyArmed
                      ? 'Key armed — tap here or drop key to request this report'
                      : 'Drag the top-right keychain key here (or click the key) to request access'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="markdown-body font-mono text-zinc-200 text-[14px] leading-relaxed 
                [&>h2]:text-xl [&>h2]:font-bold [&>h2]:text-orange-400 [&>h2]:mb-6 [&>h2]:mt-12 [&>h2]:uppercase [&>h2]:border-b [&>h2]:border-zinc-800 [&>h2]:pb-2
                [&>h3]:text-lg [&>h3]:font-bold [&>h3]:text-orange-500 [&>h3]:mb-4 [&>h3]:mt-8
                [&>p]:mb-6 
                [&>ul]:list-square [&>ul]:pl-6 [&>ul]:mb-6 [&>li]:mb-2 [&>li::marker]:text-orange-500
                [&>pre]:bg-black [&>pre]:border [&>pre]:border-orange-900/50 [&>pre]:p-5 [&>pre]:overflow-x-auto [&>pre]:my-8 [&>pre]:font-mono [&>pre]:text-[12px] [&>pre]:text-orange-300 [&>pre]:shadow-[0_0_15px_rgba(249,115,22,0.05)]
                [&>code]:bg-zinc-900 [&>code]:text-orange-400 [&>code]:px-1.5 [&>code]:py-0.5 [&>code]:border [&>code]:border-zinc-800 [&>code]:font-mono [&>code]:text-[12px]
                [&>blockquote]:border-l-2 [&>blockquote]:border-orange-500 [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:text-zinc-500
                [&>a]:text-orange-400 [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-orange-300
              ">
                {selectedArticle.content ? (
                  <ReactMarkdown>{selectedArticle.content}</ReactMarkdown>
                ) : (
                  <p>No detailed writeup available for this finding.</p>
                )}
              </div>
            )}
            
            <div className="mt-20 pt-8 border-t border-zinc-900 font-mono text-[10px] text-zinc-400 text-center uppercase tracking-widest">
              EOF (End of File)
            </div>
          </div>
        </motion.div>
        {renderAccessRequestModal()}
      </>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative p-6 md:p-10 w-full flex flex-col min-h-0 bg-black min-h-[calc(100vh-86px)]">
      <FindingKeychain
        isKeyArmed={isKeyArmed}
        onToggleArm={() => setIsKeyArmed((prev) => !prev)}
        lockedCount={lockedCount}
        onUnlockTarget={handleOpenAccessRequest}
        onHoverTargetChange={setHoveredLockId}
        unlockNotice={requestNotice}
      />

      {/* Terminal Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-3">
          <h2 className="text-3xl font-mono font-bold text-zinc-100 uppercase tracking-tighter pr-20 sm:pr-28">
            My Findings
          </h2>
          <div className="font-mono text-xs max-w-2xl leading-relaxed mt-3 flex flex-col gap-1.5 p-3 bg-zinc-900/40 border-l-2 border-orange-500 rounded-r-md">
            <span className="text-zinc-400">
              <span className="text-orange-500 font-bold mr-2">&gt;</span>
              Indexing discovered vulnerabilities, technical writeups, and proof-of-concept exploits.
            </span>
            <span className="text-zinc-300">
              <span className="text-orange-500 font-bold mr-2">&gt;</span>
              These are some of <strong className="text-orange-500"><DecryptedText text="my favorite findings" delay={200} speed={25} resolvedClassName="text-orange-500" scrambledClassName="text-zinc-400 font-mono font-bold animate-pulse" /></strong> out of the <strong className="text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded border border-orange-500/20">100+</strong> I have found.
            </span>
          </div>
        </div>
        <div className="w-full md:w-64">
          <input 
            type="text"
            placeholder="search findings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#050505] border border-zinc-800 focus:border-orange-500 text-zinc-300 font-mono text-xs px-3 py-2 outline-none transition-colors"
          />
        </div>
      </div>

      {/* Desktop/Tablet View - Table */}
      <div className="hidden lg:block w-full overflow-x-auto border border-zinc-800 bg-[#050505]">
        <table className="w-full text-left font-mono text-xs whitespace-nowrap">
          <thead className="text-[10px] text-zinc-500 uppercase tracking-widest bg-zinc-900 border-b border-zinc-800">
            <tr>
              <th className="px-4 py-3 border-r border-zinc-800 text-center w-12">#</th>
              <th className="px-4 py-3 border-r border-zinc-800">Date</th>
              <th className="px-4 py-3 border-r border-zinc-800 w-1/3">Title</th>
              <th className="px-4 py-3 border-r border-zinc-800">Org Name</th>
              <th className="px-4 py-3 border-r border-zinc-800 text-center">Severity</th>
              <th className="px-4 py-3 border-r border-zinc-800 text-center">CVSS</th>
              <th className="px-4 py-3 border-r border-zinc-800 text-right">Reward</th>
              <th className="px-4 py-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {paginatedFindings.map((f: any, i: number) => {
              const actualIndex = (currentPage - 1) * ITEMS_PER_PAGE + i;
              const date = f.date || "Recent";
              const title = f.title || f.label || "Untitled Report";
              const org = f.org || "Private Program";
              const severity = f.severity || "Medium";
              const cvss = f.cvss || "N/A";
              const reward = f.reward || "Swag";
              const descText = f.description ? f.description : (f.content ? f.content.substring(0, 150).replace(/[#*`\n]/g, ' ').replace(/\s+/g, ' ').trim() + "..." : "No detailed description available.");

              const findingId = getFindingId(f);
              const rowLocked = isFindingLocked(f);
              const isDropTarget = hoveredLockId === findingId;

              return (
                <React.Fragment key={i}>
                  <tr 
                    data-locked-finding-id={rowLocked ? findingId : undefined}
                    className={`transition-colors group ${
                      isDropTarget
                        ? 'bg-emerald-500/15 ring-1 ring-inset ring-emerald-400/70'
                        : isKeyArmed && rowLocked
                          ? 'bg-orange-500/5 hover:bg-emerald-500/10'
                          : 'hover:bg-zinc-900/50'
                    }`}
                  >
                    <td className="px-4 py-4 border-r border-zinc-800 text-zinc-400 text-center group-hover:text-orange-500 transition-colors">
                      {(actualIndex + 1).toString().padStart(2, '0')}
                    </td>
                    <td className="px-4 py-4 border-r border-zinc-800 text-zinc-500">
                      {date}
                    </td>
                    <td className="px-4 py-4 border-r border-zinc-800 text-zinc-300 font-bold group-hover:text-orange-400 transition-colors truncate max-w-xs">
                      {title}
                    </td>
                    <td className="px-4 py-4 border-r border-zinc-800 text-zinc-400 truncate max-w-[150px]">
                      {org}
                    </td>
                    <td className="px-4 py-4 border-r border-zinc-800 text-center">
                      {getSeverityBadge(severity)}
                    </td>
                    <td className="px-4 py-4 border-r border-zinc-800 text-zinc-400 text-center">
                      {cvss}
                    </td>
                    <td className={`px-4 py-4 border-r border-zinc-800 font-bold text-right tracking-wider ${String(reward).includes('$') ? 'text-emerald-400 bounty-shine' : 'text-orange-500 group-hover:text-orange-400'}`}>
                      {reward}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <button 
                        onClick={() => {
                          if (rowLocked && isKeyArmed) {
                            handleOpenAccessRequest(findingId);
                          } else {
                            setSelectedArticle(f);
                          }
                        }}
                        className={`text-[9px] font-mono font-bold uppercase tracking-widest px-2.5 py-1.5 border transition-colors ${
                          isDropTarget
                            ? 'text-emerald-300 border-emerald-400 bg-emerald-500/20 shadow-[0_0_12px_rgba(52,211,153,0.4)]'
                            : rowLocked
                              ? isKeyArmed
                                ? 'text-amber-300 border-amber-500/60 bg-amber-500/15 hover:bg-emerald-500/20 hover:text-emerald-300 hover:border-emerald-400 animate-pulse'
                                : 'text-red-500 border-red-900/50 bg-red-950/10 hover:bg-red-950/30'
                              : 'text-orange-500 border-orange-900/50 bg-orange-950/10 hover:bg-orange-950/30'
                        }`}
                      >
                        {isDropTarget
                          ? 'Request 🔑'
                          : rowLocked
                            ? isKeyArmed
                              ? 'Request 🔑'
                              : 'Locked 🔒'
                            : 'View ▸'}
                      </button>
                    </td>
                  </tr>
                  <tr className="border-b border-zinc-900 bg-black/40 relative z-0 hover:z-50 cursor-crosshair">
                    <td colSpan={8} className="p-0 max-w-0 relative">
                      <div 
                        className="flex w-full relative items-center gap-3 px-4 py-2 opacity-80 hover:opacity-100 transition-opacity group/row"
                        onMouseEnter={(e) => handleRowMouseEnter(descText, e)}
                        onMouseMove={handleRowMouseMove}
                        onMouseLeave={handleRowMouseLeave}
                      >
                        <span className="text-[9px] text-zinc-500 uppercase tracking-widest shrink-0 font-mono">
                          <span className="text-orange-500 mr-2">↳</span> DESC:
                        </span>
                        <div 
                          className="flex-1 overflow-hidden relative group"
                          style={{ WebkitMaskImage: 'linear-gradient(to right, transparent, black 15px, black calc(100% - 15px), transparent)', maskImage: 'linear-gradient(to right, transparent, black 15px, black calc(100% - 15px), transparent)' }}
                        >
                          <div className="animate-marquee whitespace-nowrap text-[10px] text-white font-bold font-mono inline-block">
                            {[...Array(10)].map((_, idx) => (
                              <span key={idx} className="pr-16">{descText}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
            {filteredFindings.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-zinc-400 uppercase tracking-widest text-[10px]">
                  ERROR: NO_RECORDS_FOUND
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile View - Cards */}
      <div className="lg:hidden flex flex-col gap-4">
        {paginatedFindings.map((f: any, i: number) => {
          const actualIndex = (currentPage - 1) * ITEMS_PER_PAGE + i;
          const date = f.date || "Recent";
          const title = f.title || f.label || "Untitled Report";
          const org = f.org || "Private Program";
          const severity = f.severity || "Medium";
          const cvss = f.cvss || "N/A";
          const reward = f.reward || "Swag";
          const descText = f.description ? f.description : (f.content ? f.content.substring(0, 150).replace(/[#*`\n]/g, ' ').replace(/\s+/g, ' ').trim() + "..." : "No detailed description available.");

          const findingId = getFindingId(f);
          const cardLocked = isFindingLocked(f);
          const isDropTarget = hoveredLockId === findingId;

          return (
            <div
              key={i}
              data-locked-finding-id={cardLocked ? findingId : undefined}
              className={`bg-[#050505] border rounded-lg overflow-hidden flex flex-col transition-all duration-200 ${
                isDropTarget
                  ? 'border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.28)] scale-[1.01]'
                  : isKeyArmed && cardLocked
                    ? 'border-orange-500/60'
                    : 'border-zinc-800'
              }`}
            >
              <div className="p-4 border-b border-zinc-800 flex flex-col gap-3">
                <div className="flex justify-between items-start gap-3">
                  <div className="font-mono text-zinc-300 font-bold text-sm leading-snug break-words">{title}</div>
                  <div className="shrink-0">{getSeverityBadge(severity)}</div>
                </div>
                
                <div className="grid grid-cols-2 gap-y-2 gap-x-4 font-mono text-[11px]">
                  <div className="flex flex-col gap-1">
                    <span className="text-zinc-400 uppercase tracking-widest text-[9px]">Target</span>
                    <span className="text-zinc-400 truncate">{org}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-zinc-400 uppercase tracking-widest text-[9px]">Date</span>
                    <span className="text-zinc-400">{date}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-zinc-400 uppercase tracking-widest text-[9px]">CVSS</span>
                    <span className="text-zinc-400">{cvss}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-zinc-400 uppercase tracking-widest text-[9px]">Reward</span>
                    <span className={`font-bold ${String(reward).includes('$') ? 'text-emerald-400 bounty-shine' : 'text-orange-500'}`}>{reward}</span>
                  </div>
                </div>
              </div>
              
              <div className="px-4 py-3 bg-zinc-950/50 border-b border-zinc-800">
                <p className="font-mono text-[10px] text-zinc-500 leading-relaxed line-clamp-3">
                  <span className="text-orange-500 font-bold mr-1">↳</span>
                  {descText}
                </p>
              </div>

              <div className="p-3">
                <button 
                  onClick={() => {
                    if (cardLocked && isKeyArmed) {
                      handleOpenAccessRequest(findingId);
                    } else {
                      setSelectedArticle(f);
                    }
                  }}
                  className={`w-full text-[10px] font-mono font-bold uppercase tracking-widest py-2.5 border rounded-md transition-colors ${
                    isDropTarget
                      ? 'text-emerald-300 border-emerald-400 bg-emerald-500/20'
                      : cardLocked
                        ? isKeyArmed
                          ? 'text-amber-300 border-amber-500/60 bg-amber-500/15 animate-pulse'
                          : 'text-red-500 border-red-900/50 bg-red-950/10 hover:bg-red-950/30'
                        : 'text-orange-500 border-orange-900/50 bg-orange-950/10 hover:bg-orange-950/30'
                  }`}
                >
                  {isDropTarget
                    ? 'Release Key to Request 🔑'
                    : cardLocked
                      ? isKeyArmed
                        ? 'Tap to Request 🔑'
                        : 'Locked 🔒'
                      : 'View Report ▸'}
                </button>
              </div>
            </div>
          );
        })}
        {filteredFindings.length === 0 && (
          <div className="p-12 border border-zinc-800 bg-[#050505] rounded-lg text-center text-zinc-400 uppercase tracking-widest text-[10px] font-mono">
            ERROR: NO_RECORDS_FOUND
          </div>
        )}
      </div>
      
      <div className="mt-8 flex flex-col items-center gap-4">
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-xs">
            <button 
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 border border-zinc-800 rounded hover:border-orange-500/50 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-400 hover:text-orange-400 transition-colors bg-zinc-950"
            >
              PREV
            </button>
            <div className="flex items-center gap-1">
              {[...Array(totalPages)].map((_, p) => (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p + 1)}
                  className={`w-8 h-8 flex items-center justify-center border rounded transition-colors ${
                    currentPage === p + 1 
                      ? 'border-orange-500/50 text-orange-400 bg-orange-500/10' 
                      : 'border-zinc-800 text-zinc-500 hover:border-orange-500/30 hover:text-zinc-300 bg-zinc-950'
                  }`}
                >
                  {p + 1}
                </button>
              ))}
            </div>
            <button 
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 border border-zinc-800 rounded hover:border-orange-500/50 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-400 hover:text-orange-400 transition-colors bg-zinc-950"
            >
              NEXT
            </button>
          </div>
        )}
        
        <div className="w-full pt-4 border-t border-zinc-900 font-mono text-[10px] text-zinc-400 uppercase tracking-widest flex items-center justify-between">
           <span>EOF (End of File)</span>
           <span>Total Findings: {filteredFindings.length}</span>
        </div>
      </div>

      {/* Fixed Mouse-Tracking Tooltip Overlay with Delay */}
      {hoveredDesc && (() => {
        const z = getAppZoom();
        const x = mousePos.x / z;
        const y = mousePos.y / z;
        return (
          <div 
            className="fixed z-[9999] pointer-events-none w-max max-w-[90vw] md:max-w-5xl bg-[#050505] border border-zinc-700/80 shadow-[0_0_80px_rgba(0,0,0,0.9)] p-4 rounded-md text-left"
            style={{ 
              left: 0, 
              top: 0,
              transform: `translate(clamp(16px, ${x + 16}px, calc(100vw / ${z} - 100% - 16px)), clamp(16px, ${y + 16}px, calc(100vh / ${z} - 100% - 16px)))`,
            }}
          >
          <div className="text-orange-400 font-bold mb-2 uppercase tracking-widest text-[10px] flex items-center gap-2 border-b border-zinc-800/80 pb-2">
            <span className="w-2 h-2 rounded-full bg-orange-500/20 flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-orange-500 animate-pulse"></span>
            </span>
            Full Description
          </div>
          <div className="text-[11px] text-zinc-300 font-mono leading-relaxed whitespace-pre-wrap break-words">
            {hoveredDesc}
          </div>
          </div>
        );
      })()}

      {renderAccessRequestModal()}
    </motion.div>
  );
}

export function Contact() {
  const { data } = useData();
  const { contactInfo, socialLinks } = data;
  const [form, setForm] = useState({name:'', email:'', message:''});
  const [status, setStatus] = useState<'draft'|'sending...'|'202 Accepted'|'error'>('draft');
  const [autoReplied, setAutoReplied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [verifyState, setVerifyState] = useState<'idle'|'verifying'|'verified'>('idle');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  
  const rawRequest = `POST /api/contact HTTP/1.1\nHost: ${typeof window !== 'undefined' ? window.location.host : 'localhost:3000'}\nUser-Agent: Secure-Form-Client/v1.0\nContent-Type: application/json\nX-CSRF-Token: a94a8fe5ccb19ba61c4c08\n${captchaToken ? `X-Captcha-Token: ${captchaToken}\n` : ''}\n{\n  "name": "${form.name}",\n  "email": "${form.email}",\n  "message": "${form.message.replace(/\n/g, '\\n')}"\n}`;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setErrorMessage('Please provide name, email, and message');
      return;
    }
    
    if (verifyState !== 'verified' || !captchaToken) {
      setErrorMessage('Please verify that you are human');
      return;
    }

    setErrorMessage('');
    setAutoReplied(false);
    setStatus('sending...');

    const submissionPayload = {
      name: form.name.trim(),
      email: form.email.trim(),
      message: form.message.trim(),
      captcha_token: captchaToken,
      timestamp: new Date().toISOString(),
    };

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(submissionPayload)
      });

      if (response.ok) {
        const resJson = await response.json().catch(() => ({}));
        playCyberSuccessSound();
        setAutoReplied(Boolean(resJson?.autoReplied));
        setStatus('202 Accepted');
      } else {
        const resJson = await response.json().catch(() => ({}));
        setStatus('error');
        setErrorMessage(resJson.error || 'Failed to send inquiry. Please try again.');
      }
    } catch {
      setStatus('error');
      setErrorMessage('Network error while submitting inquiry. Please try again.');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 md:p-10 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-2">
        <div className="border border-zinc-700 rounded-xl bg-zinc-900 p-5">
          <form onSubmit={handleSend} className="space-y-3 mb-4">
            <div>
              <label className="block font-mono text-[10px] text-zinc-500 tracking-widest uppercase mb-1.5">Name</label>
              <input 
                type="text" 
                required
                value={form.name} 
                onChange={e=>{setForm({...form,name:e.target.value}); setStatus('draft');}} 
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-orange-500 rounded p-2.5 text-[13px] text-zinc-100 outline-none transition-colors" 
                placeholder="Your name" 
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] text-zinc-500 tracking-widest uppercase mb-1.5">Email</label>
              <input 
                type="email" 
                required
                value={form.email} 
                onChange={e=>{setForm({...form,email:e.target.value}); setStatus('draft');}} 
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-orange-500 rounded p-2.5 text-[13px] text-zinc-100 outline-none transition-colors" 
                placeholder="you@example.com" 
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] text-zinc-500 tracking-widest uppercase mb-1.5">Message</label>
              <textarea 
                required
                value={form.message} 
                onChange={e=>{setForm({...form,message:e.target.value}); setStatus('draft');}} 
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-orange-500 rounded p-2.5 text-[13px] text-zinc-100 outline-none transition-colors min-h-[120px] resize-y" 
                placeholder="What do you want to work on?" 
              />
            </div>

            {errorMessage && (
              <div className="font-mono text-xs text-red-400">
                {errorMessage}
              </div>
            )}
               
            <div className="flex flex-row justify-between items-center gap-2 sm:gap-4 mt-2 w-full">
              {/* Verify Human (Captcha Style) */}
              <button 
                type="button"
                onClick={() => {
                  if (verifyState !== 'idle') return;
                  setVerifyState('verifying');
                  setTimeout(() => {
                    setVerifyState('verified');
                    const generatedToken = `gs-sec-${Math.random().toString(36).substring(2,15)}-${Date.now()}`;
                    setCaptchaToken(generatedToken);
                    playCyberSuccessSound();
                  }, 1200);
                }}
                className={`flex items-center gap-2 sm:gap-3 cursor-pointer group bg-zinc-950 border rounded px-2 sm:px-3 py-2 sm:py-2.5 transition-colors ${verifyState === 'verified' ? 'border-orange-500/50' : 'border-zinc-800 hover:border-zinc-700'}`}
              >
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-sm border bg-zinc-900 border-zinc-700 flex items-center justify-center shrink-0 shadow-inner">
                  {verifyState === 'idle' && (
                     <div className="w-full h-full group-hover:bg-zinc-800 transition-colors" />
                  )}
                  {verifyState === 'verifying' && (
                     <svg className="animate-spin w-3 h-3 sm:w-3.5 sm:h-3.5 text-orange-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                       <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                       <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                     </svg>
                  )}
                  {verifyState === 'verified' && (
                     <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                       <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                     </svg>
                  )}
                </div>
                <span className={`font-mono whitespace-nowrap text-[9px] sm:text-[11px] uppercase tracking-wider sm:tracking-widest ${verifyState === 'verified' ? 'text-orange-500' : 'text-zinc-500 group-hover:text-zinc-400'} transition-colors`}>
                  {verifyState === 'verifying' ? 'Verifying...' : 'Verify Human'}
                </span>
              </button>

              {/* Submit Button */}
              <button 
                type="submit"
                disabled={status === 'sending...' || status === '202 Accepted' || verifyState !== 'verified'}
                className={`font-mono whitespace-nowrap text-[9px] sm:text-[11px] font-bold px-3 py-2 sm:px-4 sm:py-2.5 rounded border transition-colors ${
                  status === '202 Accepted' 
                    ? 'border-orange-500 bg-orange-500/10 text-orange-500 cursor-default'
                    : verifyState === 'verified' 
                      ? 'border-orange-500 bg-orange-500 text-zinc-950 hover:bg-orange-400 cursor-pointer' 
                      : 'border-zinc-700 bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                {status === 'sending...' ? 'Transmitting...' : status === '202 Accepted' ? 'Request Sent ✓' : 'Send request ▸'}
              </button>
            </div>

            {status === '202 Accepted' && (
              <div className="font-mono text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded px-3 py-2">
                {autoReplied
                  ? 'Message received. Check your inbox for a quick reply.'
                  : 'Message received. Gowtham will review your inquiry and reply soon.'}
              </div>
            )}
          </form>
          
          <div className="mt-5 pt-3 border-t border-zinc-800/50 space-y-2 font-mono text-xs">
            {(socialLinks || []).map((social, i) => {
              const safeUrl = getSafeHttpUrl(social.url);
              return (
                <div key={i} className="flex justify-between items-center pb-2 border-b border-zinc-800/50">
                  <span className="text-zinc-500">{social.platform}</span>
                  {safeUrl ? (
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="text-zinc-200 hover:text-orange-400 transition-colors truncate max-w-[200px] sm:max-w-none text-right">{social.url}</a>
                  ) : (
                    <span className="text-zinc-400 truncate max-w-[200px] sm:max-w-none text-right">{social.url}</span>
                  )}
                </div>
              );
            })}
            <div className="flex justify-between items-center"><span className="text-zinc-500">Email</span><a href={`mailto:${encodeURIComponent(contactInfo.email || '')}`} className="text-zinc-200 hover:text-orange-400 transition-colors truncate max-w-[200px] sm:max-w-none text-right">{contactInfo.email}</a></div>
          </div>
        </div>
        
        <div className="flex flex-col gap-5">
          <div className="border border-zinc-700 rounded-xl bg-zinc-900 flex flex-col overflow-hidden shrink-0">
            <div className="bg-zinc-800/80 px-3 py-2 border-b border-zinc-700 font-mono text-[10.5px] text-zinc-500 uppercase tracking-wider flex justify-between items-center">
              <span>Raw request</span>
              <span className={status==='202 Accepted'?'text-emerald-400':status==='sending...'?'text-amber-400':status==='error'?'text-red-400':'text-zinc-500'}>{status}</span>
            </div>
            <pre className="p-4 font-mono text-xs leading-relaxed text-zinc-400 flex-1 whitespace-pre-wrap break-all relative">
              <div>POST /api/contact HTTP/1.1</div>
              <div>Host: {typeof window !== 'undefined' ? window.location.host : 'localhost:3000'}</div>
              <div>User-Agent: Secure-Form-Client/v1.0</div>
              <div>Content-Type: application/json</div>
              <div>X-CSRF-Token: a94a8fe5ccb19ba61c4c08</div>
              {captchaToken && (
                <div className="text-orange-400">X-Captcha-Token: {captchaToken}</div>
              )}
              <br />
              <div>{"{"}</div>
              <div>{`  "name": "${form.name}",`}</div>
              <div className="inline-block cursor-crosshair transition-all duration-300 transform hover:scale-105 origin-left">
                {`  "email": `}
                <span className="text-orange-400 font-bold underline decoration-dashed decoration-orange-500/50 hover:text-orange-300">
                  {`"${form.email || 'you@example.com'}"`}
                </span>
                {`,`}
              </div>
              <div>{`  "message": "${form.message.replace(/\n/g, '\\\\n')}"`}</div>
              {captchaToken && (
                <div>{`  "captcha_token": "${captchaToken}"`}</div>
              )}
              <div>{"}"}</div>
            </pre>
          </div>
          
          {/* Signature Block */}
          <div className="flex flex-col items-end justify-end w-full -mt-4 relative z-10 opacity-90 hover:opacity-100 transition-opacity pr-2">
            <span className={`font-mono text-[9px] uppercase tracking-widest border-b border-zinc-700/50 pb-1 mb-1 transition-colors ${status === '202 Accepted' ? 'text-orange-500' : 'text-zinc-500'}`}>
              {status === '202 Accepted' ? 'Request Accepted & Identity Verified' : 'Identity Verified'}
            </span>
            <div className="w-[160px] h-[60px] relative -mr-3">
              <Signature
                key={status === '202 Accepted' ? 'accepted' : 'default'}
                once={false}
                inView={false}
                className={status === '202 Accepted' ? "drop-shadow-[0_0_8px_rgba(249,115,22,0.4)]" : "drop-shadow-md"}
                color="#fb923c"
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Helpers
function Badge({ sev }: { sev: 'crit'|'high'|'med'|'info' }) {
  const map = {
    crit: { l: 'Critical', c: 'bg-red-500/10 text-red-500 border-red-500/30' },
    high: { l: 'High', c: 'bg-orange-500/10 text-orange-500 border-orange-500/30' },
    med: { l: 'Medium', c: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' },
    info: { l: 'Info', c: 'bg-blue-500/10 text-blue-400 border-blue-500/30' }
  };
  const b = map[sev];
  return <span className={`inline-block px-2 py-0.5 rounded-[3px] text-[10px] font-bold tracking-wider border ${b.c}`}>{b.l}</span>;
}

const ExpandableRow: React.FC<{ render: (open:boolean)=>React.ReactNode, children: React.ReactNode }> = ({ render, children }) => {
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
}
