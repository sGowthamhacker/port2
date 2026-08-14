import fs from 'fs';
let code = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

code = code.replace("import { findings, achievements } from '../data';", "import { useData } from '../context/DataContext';");

// Inside export function Findings
code = code.replace("export function Findings({ interceptOn, setInterceptOn }: { interceptOn: boolean, setInterceptOn: (v: boolean) => void }) {", 
`export function Findings({ interceptOn, setInterceptOn }: { interceptOn: boolean, setInterceptOn: (v: boolean) => void }) {
  const { data: { findings } } = useData();`);

// Inside export function About
code = code.replace("export function About() {", 
`export function About() {
  const { data: { achievements } } = useData();`);

fs.writeFileSync('src/panels/CorePanels.tsx', code);
