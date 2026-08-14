import fs from 'fs';
let code = fs.readFileSync('src/components/Layout.tsx', 'utf-8');

code = code.replace(
  "{ id: 'contact', label: 'Contact' },",
  "{ id: 'contact', label: 'Contact' },\n    { id: 'admin', label: 'Admin Panel' },"
);

fs.writeFileSync('src/components/Layout.tsx', code);
