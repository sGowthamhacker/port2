import fs from 'fs';
let code = fs.readFileSync('src/panels/ToolPanels.tsx', 'utf-8');

code = code.replace("import { skillPositions, projects, certs, techStack, experiences } from '../data';", "import { useData } from '../context/DataContext';");

code = code.replace("export function Skills() {", 
`export function Skills() {
  const { data: { skillPositions } } = useData();`);

code = code.replace("export function Projects() {", 
`export function Projects() {
  const { data: { projects } } = useData();`);

code = code.replace("export function Certs() {", 
`export function Certs() {
  const { data: { certs, experiences } } = useData();`);

code = code.replace("export function Tech() {", 
`export function Tech() {
  const { data: { techStack } } = useData();`);

fs.writeFileSync('src/panels/ToolPanels.tsx', code);
