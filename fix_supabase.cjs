const fs = require('fs');
const path = 'src/supabase.ts';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  "import.meta.env.VITE_SUPABASE_URL || ''",
  "import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co'"
);
content = content.replace(
  "import.meta.env.VITE_SUPABASE_ANON_KEY || ''",
  "import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder'"
);

fs.writeFileSync(path, content, 'utf8');
console.log("Fixed supabase empty url crash");
