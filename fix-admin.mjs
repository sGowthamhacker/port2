import fs from 'fs';
let code = fs.readFileSync('src/panels/AdminPanel.tsx', 'utf-8');

code = code.replace(
  "const handleSave = () => {",
  "const handleSave = async () => {"
);

code = code.replace(
  "updateData(dataToSave);",
  "await updateData(dataToSave);"
);

fs.writeFileSync('src/panels/AdminPanel.tsx', code);
