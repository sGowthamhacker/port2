import { useState, useEffect, useRef } from 'react';
import { TabId } from './types';
import { Toolbar, StatusBar } from './components/Layout';
import { CommandPalette } from './components/CommandPalette';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Dashboard, About, Findings, Contact } from './panels/CorePanels';
import { Skills, Projects, Certs, Tech } from './panels/ToolPanels';
import { Education, Blog } from './panels/MiscPanels';
import { AdminPanel } from './panels/AdminPanel';
import { motion, AnimatePresence } from 'motion/react';

const TAB_ORDER: TabId[] = [
  'dashboard',
  'target',
  'comparer',
  'intruder',
  'decoder',
  'repeater',
  'sequencer',
  'proxy',
  'extender',
  'contact',
  'admin'
];

type TransitionStyle = 'dynamic-slide' | 'fade-up' | 'fade-down' | 'zoom-scale' | 'cyber-flip' | 'random';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    const hash = window.location.hash.replace('#', '') as TabId;
    return hash || 'dashboard';
  });
  const [prevTab, setPrevTab] = useState<TabId>('dashboard');
  const [transitionStyle, setTransitionStyle] = useState<TransitionStyle>('random');

  useEffect(() => {
    // If there is no hash on mount, initialize to #dashboard
    if (!window.location.hash) {
      window.location.hash = 'dashboard';
    }

    const handleHashChange = () => {
      const hash = (window.location.hash.replace('#', '') || 'dashboard') as TabId;
      if (hash !== activeTab) {
        setPrevTab(activeTab);
        setActiveTab(hash);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activeTab]);

  const handleTabChange = (tab: TabId) => {
    if (tab !== activeTab) {
      setPrevTab(activeTab);
      setActiveTab(tab);
      window.location.hash = tab;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const [interceptOn, setInterceptOn] = useState(true);
  const [isCmdkOpen, setIsCmdkOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState<{ intent: 'next' | 'prev' | null, percent: number }>({ intent: null, percent: 0 });

  // Scroll-to-navigate feature
  const lastTransitionTime = useRef(0);
  const scrollAccumulator = useRef(0);
  const lastWheelTime = useRef(0);
  const scrollFadeTimeout = useRef<any>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    const processScroll = (deltaY: number, thresholdMultiplier: number = 1.0) => {
      // Ignore if a modal/cmdk is open or if we're currently in the Admin panel which has lots of horizontal scrolling elements
      if (isCmdkOpen || activeTab === 'admin') return;
      
      const now = Date.now();
      
      // Reset accumulator if user stops scrolling for a bit
      if (now - lastWheelTime.current > 400) {
        scrollAccumulator.current = 0;
        setScrollProgress({ intent: null, percent: 0 });
      }
      lastWheelTime.current = now;

      // 1.2s cooldown to prevent multiple rapid page skips
      if (now - lastTransitionTime.current < 1200) return;

      if (scrollFadeTimeout.current) clearTimeout(scrollFadeTimeout.current);

      const isScrollingDown = deltaY > 0;
      const isScrollingUp = deltaY < 0;

      const atBottom = Math.ceil(window.innerHeight + window.scrollY) >= document.body.offsetHeight - 10;
      const atTop = window.scrollY <= 10;
      const hasVerticalScrollbar = document.body.scrollHeight > window.innerHeight;
      const scrollThreshold = window.innerHeight * thresholdMultiplier;

      if ((!hasVerticalScrollbar || atBottom) && isScrollingDown) {
        scrollAccumulator.current += deltaY;
        const currentIdx = TAB_ORDER.indexOf(activeTab);
        const nextTab = TAB_ORDER[currentIdx + 1];
        
        if (currentIdx < TAB_ORDER.length - 1 && nextTab !== 'admin') {
          const pct = Math.min(100, Math.max(0, Math.round((scrollAccumulator.current / scrollThreshold) * 100)));
          setScrollProgress({ intent: 'next', percent: pct });

          if (scrollAccumulator.current > scrollThreshold) {
            lastTransitionTime.current = now;
            scrollAccumulator.current = 0;
            setScrollProgress({ intent: null, percent: 0 });
            handleTabChange(nextTab);
          }
        }
      } else if ((!hasVerticalScrollbar || atTop) && isScrollingUp) {
        scrollAccumulator.current += Math.abs(deltaY);
        const currentIdx = TAB_ORDER.indexOf(activeTab);
        
        if (currentIdx > 0) {
          const pct = Math.min(100, Math.max(0, Math.round((scrollAccumulator.current / scrollThreshold) * 100)));
          setScrollProgress({ intent: 'prev', percent: pct });

          if (scrollAccumulator.current > scrollThreshold) {
            lastTransitionTime.current = now;
            scrollAccumulator.current = 0;
            setScrollProgress({ intent: null, percent: 0 });
            handleTabChange(TAB_ORDER[currentIdx - 1]);
          }
        }
      } else {
        scrollAccumulator.current = 0;
        setScrollProgress({ intent: null, percent: 0 });
      }

      if (scrollAccumulator.current > 0) {
        scrollFadeTimeout.current = setTimeout(() => {
          scrollAccumulator.current = 0;
          setScrollProgress({ intent: null, percent: 0 });
        }, 600);
      }
    };

    const handleWheel = (e: WheelEvent) => {
      processScroll(e.deltaY, 1.0);
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartY.current === null) return;
      const currentY = e.touches[0].clientY;
      const deltaY = touchStartY.current - currentY;
      touchStartY.current = currentY;
      // Use a smaller threshold (0.4) for touch so swiping to next page feels responsive
      processScroll(deltaY, 0.4); 
    };

    const handleTouchEnd = () => {
      touchStartY.current = null;
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [activeTab, isCmdkOpen]);

  const getSlideDirection = () => {
    const prevIdx = TAB_ORDER.indexOf(prevTab);
    const currIdx = TAB_ORDER.indexOf(activeTab);
    return currIdx >= prevIdx ? 1 : -1;
  };

  // Define transition variants based on selected style
  const getVariants = () => {
    const direction = getSlideDirection();
    const style = transitionStyle === 'random' 
      ? (['dynamic-slide', 'fade-up', 'fade-down', 'zoom-scale', 'cyber-flip'][Math.floor(Math.random() * 5)] as TransitionStyle)
      : transitionStyle;

    switch (style) {
      case 'dynamic-slide':
        return {
          initial: { opacity: 0, x: direction * 150, y: 0, scale: 0.98, rotateY: direction * -10 },
          animate: { opacity: 1, x: 0, y: 0, scale: 1, rotateY: 0 },
          exit: { opacity: 0, x: direction * -150, y: 0, scale: 0.98, rotateY: direction * 10 }
        };
      case 'fade-up':
        return {
          initial: { opacity: 0, y: 80, x: 0, scale: 0.97 },
          animate: { opacity: 1, y: 0, x: 0, scale: 1 },
          exit: { opacity: 0, y: -80, x: 0, scale: 0.97 }
        };
      case 'fade-down':
        return {
          initial: { opacity: 0, y: -80, x: 0, scale: 0.97 },
          animate: { opacity: 1, y: 0, x: 0, scale: 1 },
          exit: { opacity: 0, y: 80, x: 0, scale: 0.97 }
        };
      case 'zoom-scale':
        return {
          initial: { opacity: 0, scale: 0.85, y: 0, x: 0 },
          animate: { opacity: 1, scale: 1, y: 0, x: 0 },
          exit: { opacity: 0, scale: 1.15, y: 0, x: 0 }
        };
      case 'cyber-flip':
        return {
          initial: { opacity: 0, rotateX: 75, transformOrigin: 'top center', y: 40 },
          animate: { opacity: 1, rotateX: 0, transformOrigin: 'top center', y: 0 },
          exit: { opacity: 0, rotateX: -75, transformOrigin: 'bottom center', y: -40 }
        };
      default:
        return {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -20 }
        };
    }
  };

  const renderActivePanel = () => {
    switch (activeTab) {
      case 'dashboard': return <ErrorBoundary fallbackTitle="HTTP 500: Dashboard Interrupted"><Dashboard setActiveTab={setActiveTab} /></ErrorBoundary>;
      case 'target': return <ErrorBoundary fallbackTitle="HTTP 500: Target Panel Interrupted"><About /></ErrorBoundary>;
      case 'proxy': return <ErrorBoundary fallbackTitle="HTTP 500: Proxy Intercept Interrupted"><Findings /></ErrorBoundary>;
      case 'intruder': return <ErrorBoundary fallbackTitle="HTTP 500: Intruder Skills Interrupted"><Skills /></ErrorBoundary>;
      case 'repeater': return <ErrorBoundary fallbackTitle="HTTP 500: Repeater Projects Interrupted"><Projects /></ErrorBoundary>;
      case 'sequencer': return <ErrorBoundary fallbackTitle="HTTP 500: Sequencer Certs Interrupted"><Certs /></ErrorBoundary>;
      case 'decoder': return <ErrorBoundary fallbackTitle="HTTP 500: Decoder Tech Stack Interrupted"><Tech /></ErrorBoundary>;
      case 'comparer': return <ErrorBoundary fallbackTitle="HTTP 500: Comparer Experience Interrupted"><Education /></ErrorBoundary>;
      case 'extender': return <ErrorBoundary fallbackTitle="HTTP 500: Extender Blog Interrupted"><Blog /></ErrorBoundary>;
      case 'contact': return <ErrorBoundary fallbackTitle="HTTP 500: Contact Interface Interrupted"><Contact /></ErrorBoundary>;
      case 'admin': return <ErrorBoundary fallbackTitle="HTTP 500: Admin Panel Interrupted"><AdminPanel /></ErrorBoundary>;
      default: return <ErrorBoundary fallbackTitle="HTTP 500: Dashboard Interrupted"><Dashboard setActiveTab={setActiveTab} /></ErrorBoundary>;
    }
  };

  const stylesList: { value: TransitionStyle; label: string; desc: string }[] = [
    { value: 'dynamic-slide', label: 'Dynamic Slide', desc: 'Slides left/right based on tab order' },
    { value: 'fade-up', label: 'Slide Up', desc: 'Page slides up elegantly from bottom' },
    { value: 'fade-down', label: 'Slide Down', desc: 'Page slides down from top' },
    { value: 'zoom-scale', label: 'Zoom Matrix', desc: 'Sleek cinematic zoom & scale fade' },
    { value: 'cyber-flip', label: '3D Cyber Flip', desc: 'Innovative vertical 3D terminal rotation' },
    { value: 'random', label: 'Random Mix', desc: 'Shuffles all transition styles' }
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 font-body flex flex-col pb-[34px] perspective-1000 overflow-x-hidden">
      <Toolbar 
        activeTab={activeTab} 
        setActiveTab={handleTabChange} 
        onOpenCmdk={() => setIsCmdkOpen(true)}
      />
      
      <main className="flex-1 w-full overflow-x-hidden relative min-h-[calc(100vh-86px)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={getVariants()}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'spring', damping: 25, stiffness: 140, mass: 0.9 }}
            className="w-full min-h-full"
          >
            {renderActivePanel()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Scroll Navigation Indicator */}
      <AnimatePresence>
        {scrollProgress.intent && scrollProgress.percent > 0 && (
          <motion.div
            initial={{ opacity: 0, y: scrollProgress.intent === 'next' ? 20 : -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`fixed left-1/2 -translate-x-1/2 z-[100] pointer-events-none flex items-center gap-3 px-4 py-2.5 bg-zinc-950/90 backdrop-blur-md border border-orange-500/30 rounded-full shadow-[0_0_20px_rgba(249,115,22,0.15)] ${
              scrollProgress.intent === 'next' ? 'bottom-20' : 'top-20'
            }`}
          >
            <div className="flex items-center gap-2">
              {scrollProgress.intent === 'prev' && <span className="text-orange-400 font-bold">↑</span>}
              <span className="font-mono text-xs font-bold text-zinc-200 uppercase tracking-wider">
                {scrollProgress.intent === 'next' ? 'Next Page' : 'Previous'}
              </span>
              {scrollProgress.intent === 'next' && <span className="text-orange-400 font-bold">↓</span>}
            </div>
            <div className="w-24 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-orange-500 rounded-full transition-all duration-75 ease-out"
                style={{ width: `${scrollProgress.percent}%` }}
              />
            </div>
            <span className="font-mono text-[10px] font-bold text-orange-400 w-8 text-right">
              {scrollProgress.percent}%
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <CommandPalette 
        isOpen={isCmdkOpen} 
        onClose={() => setIsCmdkOpen(false)} 
        onSelect={handleTabChange} 
      />
      
      <StatusBar interceptOn={interceptOn} setInterceptOn={setInterceptOn} />
    </div>
  );
}
