import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { TabId } from './types';
import { Toolbar, StatusBar } from './components/Layout';
import { CommandPalette } from './components/CommandPalette';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Dashboard, About, Findings, Contact } from './panels/CorePanels';
import { Skills, Projects, Certs, Tech } from './panels/ToolPanels';
import { Education, Blog } from './panels/MiscPanels';
import { AdminPanel } from './panels/AdminPanel';
import { AskAI } from './panels/AskAIPanel';
import { motion, AnimatePresence } from 'motion/react';
import { useHistoryModal } from './hooks/useHistoryModal';
import { installGlobalCyberClickAudio } from './utils/cyberAudio';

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
  'askai',
  'admin'
];

const TAB_LABELS: Record<TabId, string> = {
  dashboard: 'Dashboard',
  target: 'About Me',
  comparer: 'Education',
  intruder: 'Skills',
  decoder: 'Tech Stack',
  repeater: 'Projects',
  sequencer: 'Certs & Exp',
  proxy: 'Findings',
  extender: 'Blog',
  contact: 'Contact',
  askai: 'AskAI',
  admin: 'Admin'
};

type TransitionStyle = 'dynamic-slide' | 'fade-up' | 'fade-down' | 'zoom-scale' | 'cyber-flip' | 'random';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    const hash = window.location.hash.replace('#', '') as TabId;
    return hash || 'dashboard';
  });
  const [prevTab, setPrevTab] = useState<TabId>('dashboard');
  const [transitionStyle, setTransitionStyle] = useState<TransitionStyle>('random');

  useEffect(() => {
    return installGlobalCyberClickAudio();
  }, []);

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
  const [showBottomScroller, setShowBottomScroller] = useState(true);
  const showBottomScrollerRef = useRef(showBottomScroller);
  showBottomScrollerRef.current = showBottomScroller;
  const bottomScrollerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastWindowScrollY = useRef(0);

  const scheduleBottomScrollerHide = useCallback((durationMs = 3000) => {
    if (bottomScrollerTimer.current) {
      clearTimeout(bottomScrollerTimer.current);
    }
    if (!showBottomScrollerRef.current) {
      setShowBottomScroller(true);
    }
    bottomScrollerTimer.current = setTimeout(() => {
      setShowBottomScroller(false);
    }, durationMs);
  }, []);

  useEffect(() => {
    lastWindowScrollY.current = window.scrollY || 0;
    scheduleBottomScrollerHide(3000);
    return () => {
      if (bottomScrollerTimer.current) {
        clearTimeout(bottomScrollerTimer.current);
      }
    };
  }, [activeTab, scheduleBottomScrollerHide]);

  useEffect(() => {
    const handleWindowScroll = () => {
      if (activeTab === 'admin') return;
      const scrollingEl = document.scrollingElement || document.documentElement;
      const scrollTop = Math.max(window.scrollY || 0, scrollingEl?.scrollTop || 0);
      if (Math.abs(scrollTop - lastWindowScrollY.current) < 6) return;
      lastWindowScrollY.current = scrollTop;
      scheduleBottomScrollerHide(3000);
    };
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleWindowScroll);
  }, [activeTab, scheduleBottomScrollerHide]);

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
    pullStartTs: number;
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
    pullStartTs: 0,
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
        const minOverflowThreshold = isTextarea
          ? 8
          : el.scrollWidth > el.clientWidth
            ? 28
            : 20;

        if ((isScrollable || isTextarea) && el.scrollHeight > el.clientHeight + minOverflowThreshold) {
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
        document.documentElement.scrollHeight || 0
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
      if (targetEl?.closest('.status-bar-scroll') || targetEl?.closest('[data-keychain-interactive]')) {
        return true;
      }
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
        pullStartTs: performance.now(),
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

      if (!g.lockedIntent && !g.isHorizontal && Math.abs(totalDX) > 34 && Math.abs(totalDX) > Math.abs(totalDY) * 1.75) {
        g.isHorizontal = true;
      }
      if (g.isHorizontal) return;

      if (!g.lockedIntent && canScrollElement(targetEl, frameDeltaY !== 0 ? frameDeltaY : totalDY)) {
        g.bottomAnchorY = null;
        g.topAnchorY = null;
        return;
      }

      const { scrollTop, viewportHeight, docHeight, atBottom, atTop, hasVerticalScrollbar } = getScrollMetrics();
      const DEAD_ZONE = 6;
      const effectiveViewportHeight = window.visualViewport?.height || viewportHeight;
      const touchThreshold = Math.min(105, Math.max(70, effectiveViewportHeight * 0.12));
      const currentIdx = TAB_ORDER.indexOf(activeTabRef.current);
      const nextTab = TAB_ORDER[currentIdx + 1];
      const canGoNext = currentIdx >= 0 && currentIdx < TAB_ORDER.length - 1 && nextTab !== 'admin';
      const canGoPrev = currentIdx > 0;

      // Update anchor points dynamically without breaking locked gestures due to mobile toolbar resize
      if (!hasVerticalScrollbar || atBottom) {
        if (g.bottomAnchorY === null) {
          g.bottomAnchorY = currentY;
          g.pullStartTs = nowPerf;
        }
      } else if (g.lockedIntent !== 'next' || scrollTop < docHeight - viewportHeight - 56) {
        g.bottomAnchorY = null;
      }

      if (!hasVerticalScrollbar || atTop) {
        if (g.topAnchorY === null) {
          g.topAnchorY = currentY;
          g.pullStartTs = nowPerf;
        }
      } else if (g.lockedIntent !== 'prev' || scrollTop > 48) {
        g.topAnchorY = null;
      }

      // Check Next Page intent (finger pulling UP while at bottom)
      if (canGoNext && g.bottomAnchorY !== null && (g.lockedIntent === 'next' || (!g.lockedIntent && totalDY > 4))) {
        const pullDist = Math.max(0, g.bottomAnchorY - currentY);
        if (pullDist > DEAD_ZONE) {
          if (g.lockedIntent !== 'next') {
            g.lockedIntent = 'next';
            g.pullStartTs = nowPerf;
          }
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
          if (currentY > g.bottomAnchorY + 12) {
            g.lockedIntent = null;
          }
          return;
        }
      }

      // Check Previous Page intent (finger pulling DOWN while at top)
      if (canGoPrev && g.topAnchorY !== null && (g.lockedIntent === 'prev' || (!g.lockedIntent && totalDY < -4))) {
        const pullDist = Math.max(0, currentY - g.topAnchorY);
        if (pullDist > DEAD_ZONE) {
          if (g.lockedIntent !== 'prev') {
            g.lockedIntent = 'prev';
            g.pullStartTs = nowPerf;
          }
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
          if (currentY < g.topAnchorY - 12) {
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
      const elapsed = Math.max(16, performance.now() - g.pullStartTs);
      const avgPullDist =
        intent === 'next' && g.bottomAnchorY !== null
          ? Math.max(0, g.bottomAnchorY - g.lastY)
          : intent === 'prev' && g.topAnchorY !== null
            ? Math.max(0, g.lastY - g.topAnchorY)
            : 0;
      const avgVel = avgPullDist / elapsed;
      const currentIdx = TAB_ORDER.indexOf(activeTabRef.current);

      if (intent && Date.now() - lastTransitionTime.current >= 900) {
        const isFastFlickNext = intent === 'next' && (vel > 0.42 || avgVel > 0.25) && pct >= 30;
        const isFastFlickPrev = intent === 'prev' && (vel < -0.42 || avgVel > 0.25) && pct >= 30;
        const isStrongPull = pct >= 50;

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

  // Memoize page transition variants per tab transition so scroll progress updates don't re-roll random styles
  const activeVariants = useMemo(() => {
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
  }, [activeTab, prevTab, transitionStyle]);

  const currentTabIdx = TAB_ORDER.indexOf(activeTab);
  const publicTabsCount = TAB_ORDER.length - 1; // exclude admin
  const prevTabId = currentTabIdx > 0 ? TAB_ORDER[currentTabIdx - 1] : null;
  const nextTabId = currentTabIdx >= 0 && currentTabIdx < TAB_ORDER.length - 1 && TAB_ORDER[currentTabIdx + 1] !== 'admin'
    ? TAB_ORDER[currentTabIdx + 1]
    : null;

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
      case 'askai': return <ErrorBoundary fallbackTitle="HTTP 500: AskAI Agent Interrupted"><AskAI setActiveTab={handleTabChange} /></ErrorBoundary>;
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
    <div className="min-h-screen bg-zinc-950 text-zinc-200 font-body flex flex-col pb-[42px] sm:pb-[30px] perspective-1000 overflow-x-clip">
      <Toolbar 
        activeTab={activeTab} 
        setActiveTab={handleTabChange} 
        onOpenCmdk={() => setIsCmdkOpen(true)}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />
      
      <main className="group/main flex-1 w-full overflow-x-clip relative min-h-[calc(100dvh-94px)] sm:min-h-[calc(100vh-82px)] flex flex-col">
        <div className="flex-1 w-full">
          <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo({ top: 0, behavior: 'auto' })}>
            <motion.div
              key={activeTab}
              variants={activeVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ type: 'spring', damping: 25, stiffness: 140, mass: 0.9 }}
              className="w-full min-h-full"
            >
              {renderActivePanel()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Fixed auto-hiding bottom scroller navigation (never shifts layout or flickers) */}
        <AnimatePresence>
          {activeTab !== 'admin' && showBottomScroller && !scrollProgress.intent && !isCmdkOpen && !isMobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              aria-label="Page scroller navigation"
              className="sm:hidden group-has-[.no-global-scroll]/main:hidden fixed bottom-[50px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-xl z-[45]"
            >
              <div
                onMouseEnter={() => {
                  if (bottomScrollerTimer.current) clearTimeout(bottomScrollerTimer.current);
                }}
                onMouseLeave={() => scheduleBottomScrollerHide(3000)}
                onTouchStart={() => {
                  if (bottomScrollerTimer.current) clearTimeout(bottomScrollerTimer.current);
                }}
                onTouchEnd={() => scheduleBottomScrollerHide(3000)}
                className="flex items-center justify-between gap-2 sm:gap-4 px-3 py-2 bg-zinc-950/90 backdrop-blur-md border border-zinc-800 rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.6)] font-mono text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => prevTabId && handleTabChange(prevTabId)}
                  disabled={!prevTabId}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5 shrink-0 ${
                    prevTabId
                      ? 'border-zinc-700 bg-zinc-900/80 text-zinc-200 hover:border-orange-500/50 hover:text-orange-400 active:scale-95 cursor-pointer'
                      : 'border-zinc-800/50 bg-zinc-900/30 text-zinc-600 cursor-not-allowed'
                  }`}
                >
                  <span>↑</span>
                  <span>Prev</span>
                  {prevTabId && <span className="hidden sm:inline text-zinc-400">· {TAB_LABELS[prevTabId]}</span>}
                </button>

                <div className="flex flex-col items-center justify-center min-w-0 flex-1 px-1">
                  <span className="text-[10px] text-zinc-400 truncate max-w-full">
                    {String(currentTabIdx + 1).padStart(2, '0')} / {String(publicTabsCount).padStart(2, '0')} · {TAB_LABELS[activeTab]}
                  </span>
                  <div className="w-full max-w-[140px] h-1 bg-zinc-800 rounded-full overflow-hidden mt-1.5">
                    <div
                      className="h-full bg-orange-500 rounded-full transition-[width] duration-75"
                      style={{ width: `${Math.max(8, Math.round(((currentTabIdx + 1) / publicTabsCount) * 100))}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => nextTabId && handleTabChange(nextTabId)}
                  disabled={!nextTabId}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5 shrink-0 ${
                    nextTabId
                      ? 'border-orange-500/40 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 hover:border-orange-500 active:scale-95 cursor-pointer'
                      : 'border-zinc-800/50 bg-zinc-900/30 text-zinc-600 cursor-not-allowed'
                  }`}
                >
                  {nextTabId && <span className="hidden sm:inline text-orange-300/80">{TAB_LABELS[nextTabId]} ·</span>}
                  <span>Next</span>
                  <span>↓</span>
                </button>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </main>

      {/* Scroll Navigation Indicator */}
      <AnimatePresence>
        {scrollProgress.intent && scrollProgress.percent > 0 && (
          <motion.div
            initial={{ opacity: 0, y: scrollProgress.intent === 'next' ? 20 : -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`fixed left-1/2 -translate-x-1/2 z-[60] pointer-events-none flex items-center gap-3 px-4 py-2 bg-zinc-950/95 backdrop-blur-md border border-orange-500/40 rounded-full shadow-[0_0_20px_rgba(249,115,22,0.2)] whitespace-nowrap ${
              scrollProgress.intent === 'next' ? 'bottom-16 sm:bottom-14' : 'top-16 sm:top-20'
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
