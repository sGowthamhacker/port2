import { useState, useEffect } from 'react';
import { TabId } from '../types';
import { motion, AnimatePresence } from 'motion/react';

const cmdItems: {label: string, id: TabId}[] = [
  {label:"Dashboard", id:"dashboard"},
  {label:"About", id:"target"},
  {label:"Education", id:"comparer"},
  {label:"Skill & Tech", id:"intruder"},
  {label:"Tech Stacks", id:"decoder"},
  {label:"Projects", id:"repeater"},
  {label:"Experience", id:"sequencer"},
  {label:"Findings", id:"proxy"},
  {label:"Blog", id:"extender"},
  {label:"Contact", id:"contact"},
  {label:"AskAI", id:"askai"}
];

export function CommandPalette({ 
  isOpen, 
  onClose, 
  onSelect 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSelect: (id: TabId) => void 
}) {
  const [query, setQuery] = useState('');
  const [selIndex, setSelIndex] = useState(0);

  const matches = cmdItems.filter(c => c.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    setSelIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
          e.preventDefault();
          onSelect(cmdItems[0].id); // Dummy init, handled by App
        }
        return;
      }
      
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelIndex(i => Math.min(i + 1, matches.length - 1));
      }
      else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelIndex(i => Math.max(i - 1, 0));
      }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (matches[selIndex]) {
          onSelect(matches[selIndex].id);
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, matches, selIndex, onClose, onSelect]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-[200]" 
            onClick={onClose}
          />
          <motion.div 
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className="fixed top-[90px] left-1/2 w-[90vw] max-w-[420px] bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl z-[201] overflow-hidden"
          >
            <input 
              autoFocus
              type="text" 
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Jump to a section... (About, Projects...)"
              className="w-full bg-zinc-800 border-none border-b border-zinc-700 px-4 py-3.5 text-zinc-100 font-mono text-sm outline-none"
            />
            <div className="max-h-[280px] overflow-y-auto">
              {matches.length > 0 ? (
                matches.map((item, i) => (
                  <div 
                    key={item.id}
                    onClick={() => { onSelect(item.id); onClose(); }}
                    className={`px-4 py-2.5 font-mono text-[13px] cursor-pointer flex justify-between items-center ${
                      i === selIndex ? 'bg-zinc-800 text-orange-400' : 'text-zinc-400 hover:bg-zinc-800 hover:text-orange-400'
                    }`}
                  >
                    {item.label}
                    <span className="text-zinc-400">/{item.id}</span>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 font-mono text-[13px] text-zinc-500">No matches</div>
              )}
            </div>
            <div className="px-4 py-2 font-mono text-[10px] text-zinc-500 border-t border-zinc-800 bg-zinc-900">
              ↑↓ to move · Enter to open · Esc to close
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
