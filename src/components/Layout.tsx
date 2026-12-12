import { Search, Home, Settings, Moon, Sun, Check, Monitor, Volume2, VolumeX, Menu, X, Github, Instagram, Mail, MessageCircle, Twitter, Linkedin } from 'lucide-react';
import { TabId } from '../types';
import { useData } from '../context/DataContext';
import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { getSafeHttpUrl } from '../utils/url';
import { supabase, isSupabaseConfigured } from '../supabase';
import { isSoundEnabled, setSoundEnabled, playGearRotateSound, playCyberClick } from '../utils/cyberAudio';

export function Toolbar({ 
  activeTab, 
  setActiveTab, 
  onOpenCmdk,
  isMobileMenuOpen,
  setIsMobileMenuOpen
}: { 
  activeTab: TabId, 
  setActiveTab: (id: TabId) => void,
  onOpenCmdk: () => void,
  isMobileMenuOpen: boolean,
  setIsMobileMenuOpen: (val: boolean) => void
}) {
  const [showSettings, setShowSettings] = useState(false);
  const [gearRotation, setGearRotation] = useState(0);
  const [isSettingsHovered, setIsSettingsHovered] = useState(false);
  const [homeAnim, setHomeAnim] = useState(false);
  const [searchAnim, setSearchAnim] = useState(false);
  const [themeMode, setThemeMode] = useState<'dark'|'light'>(() => {
    return (localStorage.getItem('app_themeMode') as 'dark'|'light') || 'dark';
  });
  const [zoomLevel, setZoomLevel] = useState<number>(() => {
    const saved = localStorage.getItem('app_zoomLevel');
    return saved ? parseFloat(saved) : 1;
  });
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const settingsRef = useRef<HTMLDivElement>(null);

  const handleSoundToggle = (next: boolean) => {
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playCyberClick();
  };

  // Apply saved theme and zoom on mount
  useEffect(() => {
    handleThemeChange(themeMode, false);
    handleZoomChange(zoomLevel, false);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setShowSettings(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSettings(false);
    };
    if (showSettings) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showSettings]);

  const handleThemeChange = (mode: 'dark'|'light', save = true) => {
    setThemeMode(mode);
    if (save) localStorage.setItem('app_themeMode', mode);
    
    if (mode === 'light') {
      document.documentElement.style.filter = "invert(1) hue-rotate(180deg)";
      document.documentElement.style.backgroundColor = '#09090b'; // Tailwind zinc-950 equivalent to ensure inversion works smoothly on the root
      document.documentElement.classList.add('theme-light');
    } else {
      document.documentElement.style.filter = "";
      document.documentElement.style.backgroundColor = '';
      document.documentElement.classList.remove('theme-light');
    }
  };

  const handleZoomChange = (zoom: number, save = true) => {
    setZoomLevel(zoom);
    if (save) localStorage.setItem('app_zoomLevel', zoom.toString());
    (document.body.style as any).zoom = zoom.toString();
  };

  const tabs: {id: TabId, label: string}[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'target', label: 'About' },
    { id: 'comparer', label: 'Education' },
    { id: 'intruder', label: 'Skill & Tech' },
    { id: 'decoder', label: 'Tech Stacks' },
    { id: 'repeater', label: 'Projects' },
    { id: 'sequencer', label: 'Experience' },
    { id: 'proxy', label: 'Findings' },
    { id: 'extender', label: 'Blog' },
    { id: 'contact', label: 'Contact' },
    { id: 'askai', label: 'AskAI' },
  ];

  return (
    <div className="sticky top-0 z-40 bg-zinc-900 border-b border-zinc-800 flex items-center px-4 h-[52px] gap-2 sm:gap-4 w-full">
      <button 
        onClick={() => setIsMobileMenuOpen(true)} 
        className="sm:hidden w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40 rounded transition-all focus:outline-none shrink-0"
        title="Open navigation menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      <div className="flex items-center gap-2 font-mono font-bold text-sm tracking-wide whitespace-nowrap shrink-0 text-zinc-100 select-none">
        <span 
          className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.2)] animate-pulse cursor-pointer relative z-10" 
          onDoubleClick={() => setActiveTab('admin')}
          
        />
        <span
          onClick={() => {
            playCyberClick();
            setActiveTab('dashboard');
          }}
          className="cursor-pointer"
        >GOWTHAM.SEC</span>
      </div>
      
      <div className="hidden sm:block flex-1 min-w-0 overflow-x-auto overflow-y-hidden hide-scrollbar px-1 sm:px-2">
        <div className="flex gap-0.5 font-mono text-[11px] sm:text-xs items-center w-max">
          {tabs.map((tab) => (
            <div key={tab.id} className="flex items-center">
              {tab.id === 'contact' && <div className="w-px h-3 sm:h-4 bg-zinc-700 mx-1 sm:mx-1.5 shrink-0" />}
              <button
                onClick={() => setActiveTab(tab.id)}
                className={`px-2 py-1.5 sm:px-2.5 sm:py-2 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'text-orange-400 border-orange-400 font-semibold' 
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 ml-auto text-zinc-400">
        <button 
          onClick={() => {
            setHomeAnim(true);
            setTimeout(() => setHomeAnim(false), 320);
            setActiveTab('dashboard');
          }} 
          className="group hidden sm:flex w-8 h-8 items-center justify-center hover:text-orange-400 hover:bg-zinc-800/40 rounded-md transition-all active:scale-95 focus:outline-none" 
          title="Home"
        >
          <Home
            className={`w-[18px] h-[18px] transition-transform duration-300 ease-out ${
              homeAnim
                ? '-translate-y-1 scale-125 text-orange-400'
                : 'group-hover:-translate-y-0.5 group-hover:scale-110'
            }`}
          />
        </button>
        
        <button 
          onClick={() => {
            setSearchAnim(true);
            setTimeout(() => setSearchAnim(false), 280);
            onOpenCmdk();
          }} 
          className="group w-8 h-8 flex items-center justify-center hover:text-orange-400 hover:bg-zinc-800/40 rounded-md transition-all active:scale-95 focus:outline-none" 
          title="Search sections"
        >
          <Search
            className={`w-[18px] h-[18px] transition-transform duration-300 ease-out ${
              searchAnim
                ? 'scale-125 rotate-12 text-orange-400'
                : 'group-hover:scale-110 group-hover:-rotate-12'
            }`}
          />
        </button>
        
        <a 
          href="#contact" 
          data-cyber-click="true"
          onClick={(e) => { e.preventDefault(); setActiveTab('contact'); }}
          className="flex h-[26px] sm:h-8 relative items-center justify-center p-[1px] sm:p-0.5 overflow-hidden text-xs font-mono font-medium rounded-full group bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.4)] hover:shadow-[0_0_30px_rgba(249,115,22,0.75)] transition-all duration-300 transform hover:-translate-y-0.5 hover:scale-105 active:scale-95"
          title="Hire Me / Get in Touch"
        >
          <span className="w-full h-full relative overflow-hidden px-2.5 sm:px-4 transition-all ease-in duration-150 bg-zinc-950 rounded-full group-hover:bg-zinc-900 font-bold tracking-wider uppercase text-[9px] sm:text-[11px] flex items-center justify-center gap-1 text-orange-400 group-hover:text-orange-300">
            <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-orange-400/20 to-transparent" />
            <span className="inline-block transition-transform duration-300 ease-out group-hover:scale-125 group-hover:rotate-12">⚡</span>
            <span className="mt-[1px] relative">Hire Me</span>
          </span>
        </a>

        {/* Mobile Drawer Navigation Backdrop & Sidebar (portaled above Toolbar stacking context) */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {isMobileMenuOpen && (
                <>
                  <motion.div
                    key="mobile-nav-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="no-global-scroll fixed inset-0 z-[110] bg-zinc-950/35 backdrop-blur-md sm:hidden"
                  />

                  <motion.div
                    key="mobile-nav-drawer"
                    initial={{ x: '-100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '-100%' }}
                    transition={{ type: 'spring', stiffness: 380, damping: 36 }}
                    className="fixed top-0 bottom-0 left-0 z-[115] w-[280px] bg-zinc-950/92 backdrop-blur-xl border-r border-zinc-800/80 p-5 flex flex-col justify-between sm:hidden text-left shadow-2xl"
                  >
                    <div className="flex flex-col">
                      {/* Header */}
                      <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-4">
                        <div className="flex items-center gap-2 font-mono font-bold text-sm tracking-wide text-zinc-100">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.2)] animate-pulse" />
                          <span>GOWTHAM.SEC</span>
                        </div>
                        <button
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="p-1 text-zinc-400 hover:text-orange-400 transition-colors focus:outline-none"
                          title="Close menu"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Diagnostic Console Subtitle */}
                      <div className="bg-zinc-900/50 border border-zinc-800 rounded px-2.5 py-1.5 font-mono text-[10px] text-zinc-500 mb-4 flex items-center justify-between">
                        <span className="text-zinc-500">SYSTEM CONSOLE: ACTIVE</span>
                        <span className="text-emerald-400 animate-pulse">● ONLINE</span>
                      </div>

                      {/* Navigation Tab Links with Index indicators */}
                      <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[60vh] hide-scrollbar pr-1">
                        {tabs.map((tab, idx) => {
                          const isActive = activeTab === tab.id;
                          const stepNumber = String(idx + 1).padStart(2, '0');
                          return (
                            <button
                              key={tab.id}
                              onClick={() => {
                                setActiveTab(tab.id);
                                setIsMobileMenuOpen(false);
                              }}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded font-mono text-xs transition-all text-left ${
                                isActive
                                  ? 'bg-orange-500/10 text-orange-400 border-l-2 border-orange-500 font-bold'
                                  : 'text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200 border-l-2 border-transparent'
                              }`}
                            >
                              <span className={isActive ? 'text-orange-500' : 'text-zinc-400'}>
                                [{stepNumber}]
                              </span>
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer Contact Promo inside Mobile Drawer */}
                    <div className="border-t border-zinc-800 pt-4 mt-auto">
                      <a
                        href="#contact"
                        data-cyber-click="true"
                        onClick={(e) => {
                          e.preventDefault();
                          setActiveTab('contact');
                          setIsMobileMenuOpen(false);
                        }}
                        className="w-full relative inline-flex items-center justify-center p-0.5 overflow-hidden text-xs font-mono font-medium rounded-md group bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-white shadow-[0_0_15px_rgba(249,115,22,0.3)]"
                      >
                        <span className="w-full text-center relative px-4 py-2 transition-all ease-in duration-75 bg-zinc-950 rounded-md group-hover:bg-zinc-900 font-bold tracking-wider uppercase text-[11px] flex items-center justify-center gap-1.5 text-orange-400 group-hover:text-orange-300">
                          <span>⚡</span>
                          <span>Hire Me / Contact</span>
                        </span>
                      </a>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>,
            document.documentElement
          )}

        <div className="relative" ref={settingsRef}>
          <button 
            data-cyber-sound="custom"
            onClick={() => {
              playGearRotateSound('click');
              setShowSettings((prev) => !prev);
              setGearRotation((prev) => prev + 180);
            }}
            onMouseEnter={() => {
              setIsSettingsHovered(true);
              playGearRotateSound('hover');
            }}
            onMouseLeave={() => setIsSettingsHovered(false)}
            className={`w-8 h-8 flex items-center justify-center hover:text-orange-400 hover:bg-zinc-800/40 rounded-md transition-all focus:outline-none ${showSettings ? 'text-orange-400 bg-zinc-800/40' : 'text-zinc-400'}`} 
            title="Settings"
          >
            <Settings
              className="w-[18px] h-[18px] transition-transform duration-500 ease-out"
              style={{ transform: `rotate(${gearRotation + (isSettingsHovered ? 90 : 0)}deg)` }}
            />
          </button>
          
          <AnimatePresence>
            {showSettings && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.94, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: -6 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="absolute right-0 top-[120%] mt-2 w-72 bg-zinc-950/95 backdrop-blur-2xl border border-zinc-800/90 rounded-2xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)] z-50 text-[13px] font-sans ring-1 ring-white/[0.06] origin-top-right overflow-hidden"
              >
                <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />

                <div className="px-3.5 py-2.5 border-b border-zinc-800/70 bg-zinc-900/40 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Monitor className="w-3.5 h-3.5 text-orange-400" />
                    <span className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-zinc-300">
                      Display Settings
                    </span>
                  </div>
                  {(themeMode !== 'dark' || zoomLevel !== 1 || !soundOn) && (
                    <button
                      type="button"
                      onClick={() => {
                        handleThemeChange('dark');
                        handleZoomChange(1);
                        handleSoundToggle(true);
                      }}
                      className="font-mono text-[10px] text-zinc-400 hover:text-orange-400 transition-colors underline underline-offset-2"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="p-3 space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between px-0.5 mb-2">
                      <span className="text-[10px] font-mono text-zinc-500 font-bold uppercase tracking-widest">
                        Appearance
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500 capitalize">
                        {themeMode}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        type="button"
                        onClick={() => handleThemeChange('dark')}
                        className={`group flex items-center justify-between px-3 py-2.5 rounded-xl border transition-all duration-200 active:scale-[0.98] ${
                          themeMode === 'dark'
                            ? 'bg-orange-500/12 border-orange-500/50 text-orange-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                            : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:bg-zinc-800/60 hover:border-zinc-700 hover:text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Moon className={`w-4 h-4 transition-transform duration-200 group-hover:-rotate-12 ${themeMode === 'dark' ? 'text-orange-400' : 'text-zinc-500'}`} />
                          <span className="text-xs font-semibold">Dark</span>
                        </div>
                        {themeMode === 'dark' && <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                      </button>

                      <button 
                        type="button"
                        onClick={() => handleThemeChange('light')}
                        className={`group flex items-center justify-between px-3 py-2.5 rounded-xl border transition-all duration-200 active:scale-[0.98] ${
                          themeMode === 'light'
                            ? 'bg-orange-500/12 border-orange-500/50 text-orange-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                            : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:bg-zinc-800/60 hover:border-zinc-700 hover:text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Sun className={`w-4 h-4 transition-transform duration-300 group-hover:rotate-45 ${themeMode === 'light' ? 'text-orange-400' : 'text-zinc-500'}`} />
                          <span className="text-xs font-semibold">Light</span>
                        </div>
                        {themeMode === 'light' && <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                      </button>
                    </div>
                  </div>

                  <div className="h-px w-full bg-gradient-to-r from-transparent via-zinc-800/90 to-transparent" />

                  <div>
                    <div className="flex items-center justify-between px-0.5 mb-2">
                      <span className="text-[10px] font-mono text-zinc-500 font-bold uppercase tracking-widest">
                        Zoom Level
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-orange-400 font-semibold">
                        {Math.round(zoomLevel * 100)}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { label: 'Small', value: 0.9, extra: '90%' },
                        { label: 'Normal', value: 1, extra: '100%' },
                        { label: 'Medium', value: 1.1, extra: '110%' },
                        { label: 'Large', value: 1.2, extra: '120%' },
                      ].map((item) => {
                        const isActive = zoomLevel === item.value;
                        return (
                          <button 
                            type="button"
                            key={item.value}
                            onClick={() => handleZoomChange(item.value)}
                            className={`flex items-center justify-between px-2.5 py-2 rounded-xl border transition-all duration-200 active:scale-[0.98] ${
                              isActive
                                ? 'bg-orange-500/12 border-orange-500/50 text-orange-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                                : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:bg-zinc-800/60 hover:border-zinc-700 hover:text-zinc-200'
                            }`}
                          >
                            <div className="flex flex-col items-start leading-tight">
                              <span className={`text-xs ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
                              <span className={`font-mono text-[10px] mt-0.5 ${isActive ? 'text-orange-400/80' : 'text-zinc-500'}`}>
                                {item.extra}
                              </span>
                            </div>
                            {isActive && <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="h-px w-full bg-gradient-to-r from-transparent via-zinc-800/90 to-transparent" />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {soundOn ? (
                        <Volume2 className="w-3.5 h-3.5 text-orange-400" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
                      )}
                      <span className="text-[10px] font-mono text-zinc-500 font-bold uppercase tracking-widest">
                        Cyber Audio
                      </span>
                    </div>
                    <button
                      type="button"
                      data-cyber-sound="custom"
                      onClick={() => handleSoundToggle(!soundOn)}
                      className={`px-2.5 py-1 rounded-lg border font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${
                        soundOn
                          ? 'bg-orange-500/12 border-orange-500/50 text-orange-400'
                          : 'bg-zinc-900/60 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {soundOn ? 'On' : 'Muted'}
                    </button>
                  </div>
                </div>

                <div className="px-3.5 py-2 border-t border-zinc-800/70 bg-zinc-900/40 flex items-center justify-between font-mono text-[10px] text-zinc-500">
                  <span>Saved locally</span>
                  <span>Esc to close</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ activeTab, setActiveTab }: { activeTab: TabId, setActiveTab: (id: TabId) => void }) {
  const { data } = useData();
  const { contactInfo, socialLinks } = data;
  const navItems: {id: TabId, label: string, count?: number}[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'target', label: 'About' },
    { id: 'comparer', label: 'Education' },
    { id: 'intruder', label: 'Skill & Tech' },
    { id: 'decoder', label: 'Tech Stacks' },
    { id: 'repeater', label: 'Projects', count: 8 },
    { id: 'sequencer', label: 'Experience', count: 6 },
    { id: 'proxy', label: 'Findings', count: 6 },
    { id: 'extender', label: 'Blog' },
    { id: 'contact', label: 'Contact' },
    { id: 'askai', label: 'AskAI' },
  ];

  return (
    <div className="w-[210px] shrink-0 bg-zinc-900 border-r border-zinc-800 py-4 sticky top-[52px] h-[calc(100vh-52px)] overflow-y-auto font-mono text-xs hidden md:block">
      <div className="px-4 py-2 font-semibold flex gap-2 items-center">
        <span className="text-orange-400 text-[10px]">▼</span> your-domain.com
      </div>
      
      {navItems.map(item => (
        <button
          key={item.id}
          onClick={() => setActiveTab(item.id)}
          className={`w-full text-left px-4 py-1.5 pl-[22px] border-l-2 transition-colors flex justify-between items-center ${
            activeTab === item.id 
              ? 'text-orange-400 border-orange-400 bg-zinc-800' 
              : 'text-zinc-400 border-transparent hover:bg-zinc-800 hover:text-zinc-200'
          }`}
        >
          <span>/ {item.label}</span>
          {item.count && <span className="text-zinc-500 text-[10px]">{item.count}</span>}
        </button>
      ))}

      <div className="text-zinc-500 text-[10px] tracking-widest px-4 pt-4 pb-1.5 uppercase">Scope</div>
      {(data.socialLinks || []).map((social, i) => {
        const safeUrl = getSafeHttpUrl(social.url);
        return (
          <div key={i} className="px-4 py-1.5 pl-[22px] text-zinc-400 cursor-default truncate hover:text-zinc-200 transition-colors">
            {safeUrl ? (
              <a href={safeUrl} target="_blank" rel="noopener noreferrer">{social.platform}</a>
            ) : (
              <span>{social.platform}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function StatusBar({ interceptOn, setInterceptOn }: { interceptOn: boolean, setInterceptOn: (val: boolean) => void }) {
  const [visitCount, setVisitCount] = useState<number | string>('...');
  const [lastReq, setLastReq] = useState('—');
  const [hostname, setHostname] = useState('localhost');
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setHostname(window.location.hostname);
    }

    const incrementVisit = async () => {
      try {
        const response = await fetch('/api/visit', { method: 'POST' });
        if (response.ok) {
          const json = await response.json();
          if (typeof json?.visits === 'number') {
            setVisitCount(json.visits);
            return;
          }
        }
      } catch {
        // Ignore API failure and fall back to read-only Supabase counter
      }

      if (isSupabaseConfigured) {
        try {
          const { data: row, error } = await supabase
            .from('portfolio')
            .select('content')
            .eq('id', 999)
            .single();
          if (!error && typeof row?.content?.visits === 'number') {
            setVisitCount(row.content.visits);
            return;
          }
        } catch {
          // Ignore Supabase read failure
        }
      }

      setVisitCount(1000);
    };
    
    incrementVisit();

    const paths = ["/target/about","/proxy/findings","/repeater/projects","/sequencer/certifications","/decoder/tech-stack","/comparer/education","/extensions/blog"];
    const interval = setInterval(() => {
      const p = paths[Math.floor(Math.random()*paths.length)];
      setLastReq(`GET ${p} · 200`);
    }, 4200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="status-bar-scroll fixed bottom-0 left-0 right-0 min-h-[42px] sm:min-h-[30px] sm:h-[30px] pb-[env(safe-area-inset-bottom)] bg-zinc-900/95 backdrop-blur-md border-t border-zinc-800 flex items-center justify-between gap-2 sm:gap-5 px-2.5 sm:px-4 font-mono text-[10px] text-zinc-400 z-50 overflow-x-auto whitespace-nowrap touch-pan-x scrollbar-hide select-none">
      <div className="flex items-center gap-2 sm:gap-5 shrink-0">
        <button 
          type="button"
          onClick={() => setInterceptOn(!interceptOn)}
          className="hidden sm:flex items-center gap-1.5 hover:text-zinc-200 transition-colors shrink-0"
        >
          <span className={interceptOn ? "text-emerald-400" : "text-zinc-400"}>●</span>
          Intercept: {interceptOn ? 'ON' : 'OFF'}
        </button>
        <div className="flex items-center gap-1 shrink-0">Visits: <span className="text-zinc-200 font-semibold">{visitCount}</span></div>
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">Last: <span className="text-zinc-200">{lastReq}</span></div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="hidden sm:inline">Scope:</span>{' '}
          <a
            href={`https://${hostname}`}
            target="_blank"
            rel="noreferrer"
            title={hostname}
            className="hover:text-zinc-200 transition-colors underline decoration-zinc-700 underline-offset-2 hover:decoration-zinc-400 whitespace-nowrap shrink-0"
          >
            {hostname}
          </a>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-1.5 sm:gap-4 text-zinc-400 shrink-0">
        <span className="hidden lg:inline text-zinc-500">Portfolio UI — built for {hostname}</span>
        <div className="flex items-center gap-0.5 sm:gap-3 sm:border-l sm:border-zinc-800 sm:pl-4">
          <a href="mailto:gowthamgowtham7672@gmail.com" target="_blank" rel="noreferrer" className="p-1 sm:p-0.5 rounded hover:bg-zinc-800/80 hover:text-[#EA4335] transition-colors flex items-center justify-center" title="Email" aria-label="Email">
            <Mail className="w-3.5 h-3.5" />
          </a>
          <a href="https://in.linkedin.com/in/gowtham-s-528631249" target="_blank" rel="noreferrer" className="p-1 sm:p-0.5 rounded hover:bg-zinc-800/80 hover:text-[#0A66C2] transition-colors flex items-center justify-center" title="LinkedIn" aria-label="LinkedIn">
            <Linkedin className="w-3.5 h-3.5" />
          </a>
          <a href="https://github.com/sGowthamhacker/" target="_blank" rel="noreferrer" className="p-1 sm:p-0.5 rounded hover:bg-zinc-800/80 hover:text-white transition-colors flex items-center justify-center" title="GitHub" aria-label="GitHub">
            <Github className="w-3.5 h-3.5" />
          </a>
          <a href="https://x.com/hackers_00?t=7NOXZfGHFA37-FPR-iaraA&s=09" target="_blank" rel="noreferrer" className="p-1 sm:p-0.5 rounded hover:bg-zinc-800/80 hover:text-[#1DA1F2] transition-colors flex items-center justify-center" title="X (Twitter)" aria-label="X (Twitter)">
            <Twitter className="w-3.5 h-3.5" />
          </a>
          <a href="https://www.instagram.com/gow.tham__rk?utm_source=qr&igsh=NWpveGJ6eXZ0bWM3" target="_blank" rel="noreferrer" className="p-1 sm:p-0.5 rounded hover:bg-zinc-800/80 hover:text-[#E1306C] transition-colors flex items-center justify-center" title="Instagram" aria-label="Instagram">
            <Instagram className="w-3.5 h-3.5" />
          </a>
          <a href="https://wa.me/919346082957" target="_blank" rel="noreferrer" className="p-1 sm:p-0.5 rounded hover:bg-zinc-800/80 hover:text-[#25D366] transition-colors flex items-center justify-center" title="WhatsApp" aria-label="WhatsApp">
            <MessageCircle className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
