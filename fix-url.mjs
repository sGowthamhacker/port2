import fs from 'fs';

let file = fs.readFileSync('src/App.tsx', 'utf-8');

file = file.replace(
  "import { useState } from 'react';",
  "import { useState, useEffect } from 'react';"
);

const oldState = "const [activeTab, setActiveTab] = useState<TabId>('dashboard');";
const newState = `const [activeTab, setActiveTab] = useState<TabId>(() => {
    const hash = window.location.hash.replace('#', '') as TabId;
    return hash || 'dashboard';
  });

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as TabId;
      if (hash) setActiveTab(hash);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    window.location.hash = tab;
  };`;

file = file.replace(oldState, newState);
file = file.replace(/setActiveTab={setActiveTab}/g, 'setActiveTab={handleTabChange}');
file = file.replace(/onSelect={setActiveTab}/g, 'onSelect={handleTabChange}');

fs.writeFileSync('src/App.tsx', file);
console.log("Updated App.tsx");
