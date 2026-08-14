import fs from 'fs';
let code = fs.readFileSync('src/App.tsx', 'utf-8');

code = code.replace(
  "import { Education, Blog } from './panels/MiscPanels';",
  "import { Education, Blog } from './panels/MiscPanels';\nimport { AdminPanel } from './panels/AdminPanel';"
);

code = code.replace(
  "case 'contact': return <Contact />;",
  "case 'contact': return <Contact />;\n      case 'admin': return <AdminPanel />;"
);

fs.writeFileSync('src/App.tsx', code);
