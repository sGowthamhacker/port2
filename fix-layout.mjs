import fs from 'fs';
let code = fs.readFileSync('src/components/Layout.tsx', 'utf-8');

code = code.replace("import { TabId } from '../types';", "import { TabId } from '../types';\nimport { useData } from '../context/DataContext';");

code = code.replace("export function Sidebar({ activeTab, setActiveTab }: { activeTab: TabId, setActiveTab: (id: TabId) => void }) {",
`export function Sidebar({ activeTab, setActiveTab }: { activeTab: TabId, setActiveTab: (id: TabId) => void }) {
  const { data: { contactInfo } } = useData();`);

code = code.replace("hackerone.com/[username]", "{contactInfo.hackerone}");
code = code.replace("github.com/[username]", "{contactInfo.github}");

fs.writeFileSync('src/components/Layout.tsx', code);
