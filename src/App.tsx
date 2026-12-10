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
import { useHistoryModal } from './hooks/useHistoryModal';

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
      window.history.replaceState(null, '', '#dashboard');
    }

    const handleHashChange = () => {
      const hash = (window.location.hash.replace('#', '') || 'dashboard') as TabId;
      if (hash !== activeTab) {
        setPrevTab(activeTab);
        setActiveTab(hash);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activeTab]);

  const handleTabChange = (tab: TabId) => {
    if (tab !== activeTab) {
      setPrevTab(activeTab);
      setActiveTab(tab);
      
      // If navigating while a modal is open in history (like mobile menu),
      // replace the modal's history entry rather than pushing on top of it.
      // This prevents the user from having to press back multiple times.
      if (window.history.state && Object.keys(window.history.state).length > 0) {
        window.history.replaceState(null, '', `#${tab}`);
      } else {
        window.location.hash = tab;
      }
      
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const [interceptOn, setInterceptOn] = useState(true);
  const [isCmdkOpen, setIsCmdkOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  useHistoryModal({ isOpen: isMobileMenuOpen, setIsOpen: setIsMobileMenuOpen, modalName: "mobileMenu" });
  useHistoryModal({ isOpen: isCmdkOpen, setIsOpen: setIsCmdkOpen, modalName: "cmdk" });
  const [scrollProgress, setScrollProgress] = useState<{ intent: 'next' | 'prev' | null, percent: number }>({ intent: null, percent: 0 });

  // Scroll-to-navigate feature (persistent refs prevent listener teardown mid-gesture)
  const activeTabRef = useRef<TabId>(activeTab);
  activeTabRef.current = activeTab;
  const isCmdkOpenRef = useRef<boolean>(isCmdkOpen);
  isCmdkOpenRef.current = isCmdkOpen;
  const isMobileMenuOpenRef = useRef<boolean>(isMobileMenuOpen);
  isMobileMenuOpenRef.current = isMobileMenuOpen;
  const handleTabChangeRef = useRef<(tab: TabId) => void>(handleTabChange);
  handleTabChangeRef.current = handleTabChange;

  const lastTransitionTime = useRef(0);
  const scrollAccumulator = useRef(0);
  const scrollFadeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchGesture = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastY: number;
    lastTs: number;
    velocityY: number;
    bottomAnchorY: number | null;
    topAnchorY: number | null;
    lockedIntent: 'next' | 'prev' | null;
    isHorizontal: boolean;
    percent: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    lastY: 0,
    lastTs: 0,
    velocityY: 0,
    bottomAnchorY: null,
    topAnchorY: null,
    lockedIntent: null,
    isHorizontal: false,
    percent: 0
  });

  useEffect(() => {
    scrollAccumulator.current = 0;
    setScrollProgress({ intent: null, percent: 0 });
  }, [activeTab]);

  useEffect(() => {
    const canScrollElement = (el: HTMLElement | null, deltaY: number): boolean => {
      while (el && el !== document.body && el !== document.documentElement) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        const isScrollable = overflowY === 'auto' || overflowY === 'scroll';
        const isTextarea = el.tagName.toLowerCase() === 'textarea';

        // Require > 8px vertical overflow so horizontal overflow-x-auto containers
        // with subpixel/scrollbar height variance don't block global vertical navigation.
        if ((isScrollable || isTextarea) && el.scrollHeight > el.clientHeight + 8) {
          if (deltaY > 0) {
            if (Math.ceil(el.scrollTop + el.clientHeight) < el.scrollHeight - 4) return true;
          } else if (deltaY < 0) {
            if (el.scrollTop > 4) return true;
          }
        }
        el = el.parentElement;
      }
      return false;
    };

    const getScrollMetrics = () => {
      const scrollingEl = document.scrollingElement || document.documentElement;
      const scrollTop = Math.max(window.scrollY || 0, scrollingEl?.scrollTop || 0);
      const clientHeight = scrollingEl?.clientHeight || 0;
      const innerHeight = window.innerHeight || 0;
      const viewportHeight = Math.max(clientHeight, innerHeight);
      const docHeight = Math.max(
        scrollingEl?.scrollHeight || 0,
        document.documentElement.scrollHeight || 0,
        document.body.scrollHeight || 0
      );
      const atBottom = Math.ceil(scrollTop + viewportHeight) >= docHeight - 24;
      const atTop = scrollTop <= 16;
      const hasVerticalScrollbar = docHeight > viewportHeight + 6;
      return { scrollTop, viewportHeight, docHeight, atBottom, atTop, hasVerticalScrollbar };
    };

    const isNavigationBlocked = (targetEl: HTMLElement | null) => {
      if (
        isCmdkOpenRef.current ||
        isMobileMenuOpenRef.current ||
        activeTabRef.current === 'admin' ||
        document.querySelector('.no-global-scroll')
      ) {
        return true;
      }
      if (targetEl?.closest('.status-bar-scroll')) return true;
      return false;
    };

    const triggerTabNavigation = (tab: TabId) => {
      lastTransitionTime.current = Date.now();
      scrollAccumulator.current = 0;
      touchGesture.current.active = false;
      touchGesture.current.lockedIntent = null;
      touchGesture.current.percent = 0;
      setScrollProgress({ intent: null, percent: 0 });
      handleTabChangeRef.current(tab);
    };

    const handleWheel = (e: WheelEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (isNavigationBlocked(targetEl)) return;

      const rawDeltaY = e.deltaY;
      if (rawDeltaY === 0) return;

      if (canScrollElement(targetEl, rawDeltaY)) {
        scrollAccumulator.current = 0;
        setScrollProgress({ intent: null, percent: 0 });
        return;
      }

      const now = Date.now();
      if (now - lastTransitionTime.current < 1000) return;

      if (scrollFadeTimeout.current) clearTimeout(scrollFadeTimeout.current);

      const deltaY = Math.min(Math.abs(rawDeltaY), 80) * Math.sign(rawDeltaY);
      const { viewportHeight, atBottom, atTop, hasVerticalScrollbar } = getScrollMetrics();
      const scrollThreshold = viewportHeight * 1.5;
      const DEAD_ZONE = 70;
      const currentTab = activeTabRef.current;
      const currentIdx = TAB_ORDER.indexOf(currentTab);

      if (deltaY > 0) {
        if (!hasVerticalScrollbar || atBottom) {
          scrollAccumulator.current += deltaY;
          const nextTab = TAB_ORDER[currentIdx + 1];

          if (currentIdx >= 0 && currentIdx < TAB_ORDER.length - 1 && nextTab !== 'admin') {
            const activeScroll = Math.max(0, scrollAccumulator.current - DEAD_ZONE);
            const pct = Math.min(100, Math.max(0, Math.round((activeScroll / scrollThreshold) * 100)));

            setScrollProgress(activeScroll > 0 ? { intent: 'next', percent: pct } : { intent: null, percent: 0 });

            if (activeScroll >= scrollThreshold) {
              triggerTabNavigation(nextTab);
              return;
            }
          }
        } else {
          scrollAccumulator.current = 0;
          setScrollProgress({ intent: null, percent: 0 });
        }
      } else if (deltaY < 0) {
        if (!hasVerticalScrollbar || atTop) {
          scrollAccumulator.current += Math.abs(deltaY);

          if (currentIdx > 0) {
            const activeScroll = Math.max(0, scrollAccumulator.current - DEAD_ZONE);
            const pct = Math.min(100, Math.max(0, Math.round((activeScroll / scrollThreshold) * 100)));

            setScrollProgress(activeScroll > 0 ? { intent: 'prev', percent: pct } : { intent: null, percent: 0 });

            if (activeScroll >= scrollThreshold) {
              triggerTabNavigation(TAB_ORDER[currentIdx - 1]);
              return;
            }
          }
        } else {
          scrollAccumulator.current = 0;
          setScrollProgress({ intent: null, percent: 0 });
        }
      }

      if (scrollAccumulator.current > 0) {
        scrollFadeTimeout.current = setTimeout(() => {
          scrollAccumulator.current = 0;
          setScrollProgress({ intent: null, percent: 0 });
        }, 450);
      }
    };

    const resetTouchGesture = (clearProgress = true) => {
      touchGesture.current.active = false;
      touchGesture.current.bottomAnchorY = null;
      touchGesture.current.topAnchorY = null;
      touchGesture.current.lockedIntent = null;
      touchGesture.current.isHorizontal = false;
      touchGesture.current.velocityY = 0;
      touchGesture.current.percent = 0;
      if (clearProgress) {
        setScrollProgress({ intent: null, percent: 0 });
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        resetTouchGesture();
        return;
      }

      const targetEl = e.target as HTMLElement | null;
      if (isNavigationBlocked(targetEl)) {
        resetTouchGesture(false);
        return;
      }

      if (scrollFadeTimeout.current) {
        clearTimeout(scrollFadeTimeout.current);
        scrollFadeTimeout.current = null;
      }

      const touch = e.touches[0];
      const { atBottom, atTop, hasVerticalScrollbar } = getScrollMetrics();

      touchGesture.current = {
        active: true,
        startX: touch.clientX,
        startY: touch.clientY,
        lastY: touch.clientY,
        lastTs: performance.now(),
        velocityY: 0,
        bottomAnchorY: !hasVerticalScrollbar || atBottom ? touch.clientY : null,
        topAnchorY: !hasVerticalScrollbar || atTop ? touch.clientY : null,
        lockedIntent: null,
        isHorizontal: false,
        percent: 0
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      const g = touchGesture.current;
      if (!g.active || e.touches.length !== 1) return;

      const targetEl = e.target as HTMLElement | null;
      if (isNavigationBlocked(targetEl)) {
        resetTouchGesture();
        return;
      }

      if (Date.now() - lastTransitionTime.current < 900) return;

      const touch = e.touches[0];
      const currentX = touch.clientX;
      const currentY = touch.clientY;
      const nowPerf = performance.now();
      const frameDeltaY = g.lastY - currentY; // > 0 when finger swipes UP (toward next page)
      const dt = Math.max(1, nowPerf - g.lastTs);
      if (Math.abs(frameDeltaY) > 0.5) {
        g.velocityY = frameDeltaY / dt;
      }
      g.lastY = currentY;
      g.lastTs = nowPerf;

      const totalDX = g.startX - currentX;
      const totalDY = g.startY - currentY;

      if (!g.lockedIntent && !g.isHorizontal && Math.abs(totalDX) > 22 && Math.abs(totalDX) > Math.abs(totalDY) * 1.25) {
        g.isHorizontal = true;
      }
      if (g.isHorizontal) return;

      if (canScrollElement(targetEl, frameDeltaY !== 0 ? frameDeltaY : totalDY)) {
        g.bottomAnchorY = null;
        g.topAnchorY = null;
        if (g.lockedIntent) {
          g.lockedIntent = null;
          g.percent = 0;
          setScrollProgress({ intent: null, percent: 0 });
        }
        return;
      }

      const { viewportHeight, atBottom, atTop, hasVerticalScrollbar } = getScrollMetrics();
      const DEAD_ZONE = 10;
      const touchThreshold = Math.min(120, Math.max(75, viewportHeight * 0.13));
      const currentIdx = TAB_ORDER.indexOf(activeTabRef.current);
      const nextTab = TAB_ORDER[currentIdx + 1];
      const canGoNext = currentIdx >= 0 && currentIdx < TAB_ORDER.length - 1 && nextTab !== 'admin';
      const canGoPrev = currentIdx > 0;

      // Update anchor points dynamically if the finger reaches bottom/top mid-swipe
      if (!hasVerticalScrollbar || atBottom) {
        if (g.bottomAnchorY === null) g.bottomAnchorY = currentY;
      } else {
        g.bottomAnchorY = null;
      }

      if (!hasVerticalScrollbar || atTop) {
        if (g.topAnchorY === null) g.topAnchorY = currentY;
      } else {
        g.topAnchorY = null;
      }

      // Check Next Page intent (finger pulling UP while at bottom)
      if (canGoNext && g.bottomAnchorY !== null && (g.lockedIntent === 'next' || (!g.lockedIntent && totalDY > 6))) {
        const pullDist = Math.max(0, g.bottomAnchorY - currentY);
        if (pullDist > DEAD_ZONE) {
          g.lockedIntent = 'next';
          const pct = Math.min(100, Math.max(1, Math.round(((pullDist - DEAD_ZONE) / touchThreshold) * 100)));
          g.percent = pct;
          setScrollProgress({ intent: 'next', percent: pct });

          if (pct >= 100) {
            triggerTabNavigation(nextTab);
          }
          return;
        } else if (g.lockedIntent === 'next') {
          g.percent = 0;
          setScrollProgress({ intent: null, percent: 0 });
          if (currentY > g.bottomAnchorY + 8) {
            g.lockedIntent = null;
          }
          return;
        }
      }

      // Check Previous Page intent (finger pulling DOWN while at top)
      if (canGoPrev && g.topAnchorY !== null && (g.lockedIntent === 'prev' || (!g.lockedIntent && totalDY < -6))) {
        const pullDist = Math.max(0, currentY - g.topAnchorY);
        if (pullDist > DEAD_ZONE) {
          g.lockedIntent = 'prev';
          const pct = Math.min(100, Math.max(1, Math.round(((pullDist - DEAD_ZONE) / touchThreshold) * 100)));
          g.percent = pct;
          setScrollProgress({ intent: 'prev', percent: pct });

          if (pct >= 100) {
            triggerTabNavigation(TAB_ORDER[currentIdx - 1]);
          }
          return;
        } else if (g.lockedIntent === 'prev') {
          g.percent = 0;
          setScrollProgress({ intent: null, percent: 0 });
          if (currentY < g.topAnchorY - 8) {
            g.lockedIntent = null;
          }
          return;
        }
      }

      if (g.lockedIntent) {
        g.lockedIntent = null;
        g.percent = 0;
        setScrollProgress({ intent: null, percent: 0 });
      }
    };

    const handleTouchEnd = () => {
      const g = touchGesture.current;
      if (!g.active) return;

      const intent = g.lockedIntent;
      const pct = g.percent;
      const vel = g.velocityY;
      const currentIdx = TAB_ORDER.indexOf(activeTabRef.current);

      if (intent && Date.now() - lastTransitionTime.current >= 900) {
        const isFastFlickNext = intent === 'next' && vel > 0.6 && pct >= 35;
        const isFastFlickPrev = intent === 'prev' && vel < -0.6 && pct >= 35;
        const isStrongPull = pct >= 65;

        if (intent === 'next' && (isStrongPull || isFastFlickNext)) {
          const nextTab = TAB_ORDER[currentIdx + 1];
          if (currentIdx >= 0 && currentIdx < TAB_ORDER.length - 1 && nextTab !== 'admin') {
            triggerTabNavigation(nextTab);
            return;
          }
        } else if (intent === 'prev' && (isStrongPull || isFastFlickPrev)) {
          if (currentIdx > 0) {
            triggerTabNavigation(TAB_ORDER[currentIdx - 1]);
            return;
          }
        }
      }

      resetTouchGesture();
    };

    const handleTouchCancel = () => {
      resetTouchGesture();
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchCancel, { passive: true });

    return () => {
      if (scrollFadeTimeout.current) clearTimeout(scrollFadeTimeout.current);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchCancel);
    };
  }, []);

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
      case 'dashboard': return <ErrorBoundary fallbackTitle="HTTP 500: Dashboard Interrupted"><Dashboard setActiveTab={handleTabChange} /></ErrorBoundary>;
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
      default: return <ErrorBoundary fallbackTitle="HTTP 500: Dashboard Interrupted"><Dashboard setActiveTab={handleTabChange} /></ErrorBoundary>;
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
    <div className="min-h-screen bg-zinc-950 text-zinc-200 font-body flex flex-col pb-[34px] perspective-1000 overflow-x-clip">
      <Toolbar 
        activeTab={activeTab} 
        setActiveTab={handleTabChange} 
        onOpenCmdk={() => setIsCmdkOpen(true)}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />
      
      <main className="flex-1 w-full overflow-x-clip relative min-h-[calc(100vh-86px)]">
        <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo({ top: 0, behavior: 'auto' })}>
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
            className={`fixed left-1/2 -translate-x-1/2 z-[100] pointer-events-none flex items-center gap-3 px-4 py-2.5 bg-zinc-950/90 backdrop-blur-md border border-orange-500/30 rounded-full shadow-[0_0_20px_rgba(249,115,22,0.15)] whitespace-nowrap ${
              scrollProgress.intent === 'next' ? 'bottom-16 sm:bottom-20' : 'top-20'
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
                className="h-full bg-orange-500 rounded-full"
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
      
      <div className={isCmdkOpen || isMobileMenuOpen ? "hidden md:block" : "block"}>
        <StatusBar interceptOn={interceptOn} setInterceptOn={setInterceptOn} />
      </div>
    </div>
  );
}
