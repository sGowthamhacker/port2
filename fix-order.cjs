const fs = require('fs');

let layout = fs.readFileSync('src/components/Layout.tsx', 'utf-8');

layout = layout.replace(
/const tabs: {id: TabId, label: string}\[\] = \[[^\]]+\];/,
`const tabs: {id: TabId, label: string}[] = [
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
  ];`
);

layout = layout.replace(
/const navItems: {id: TabId, label: string, count\?: number}\[\] = \[[^\]]+\];/,
`const navItems: {id: TabId, label: string, count?: number}[] = [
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
  ];`
);

fs.writeFileSync('src/components/Layout.tsx', layout);
console.log("Updated Layout.tsx order.");
