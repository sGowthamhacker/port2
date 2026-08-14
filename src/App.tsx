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
    }
  };

  const [interceptOn, setInterceptOn] = useState(true);
  const [isCmdkOpen, setIsCmdkOpen] = useState(false);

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
      case 'proxy': return <ErrorBoundary fallbackTitle="HTTP 500: Proxy Intercept Interrupted"><Findings interceptOn={interceptOn} setInterceptOn={setInterceptOn} /></ErrorBoundary>;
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

      <CommandPalette 
        isOpen={isCmdkOpen} 
        onClose={() => setIsCmdkOpen(false)} 
        onSelect={handleTabChange} 
      />
      
      <StatusBar interceptOn={interceptOn} setInterceptOn={setInterceptOn} />
    </div>
  );
}
