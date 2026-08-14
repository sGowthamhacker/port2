const fs = require('fs');

let file = fs.readFileSync('src/components/CommandPalette.tsx', 'utf-8');

file = file.replace(/const cmdItems: \{label: string, id: TabId\}\[\] = \[[^\]]+\];/, 
`const cmdItems: {label: string, id: TabId}[] = [
  {label:"Dashboard", id:"dashboard"},
  {label:"About", id:"target"},
  {label:"Education", id:"comparer"},
  {label:"Skill & Tech", id:"intruder"},
  {label:"Tech Stacks", id:"decoder"},
  {label:"Projects", id:"repeater"},
  {label:"Experience", id:"sequencer"},
  {label:"Findings", id:"proxy"},
  {label:"Blog", id:"extender"},
  {label:"Contact", id:"contact"}
];`);

fs.writeFileSync('src/components/CommandPalette.tsx', file);
console.log("Updated cmd palette");
