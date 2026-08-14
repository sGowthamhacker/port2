const fs = require('fs');
let file = fs.readFileSync('src/panels/CorePanels.tsx', 'utf-8');

file = file.replace(/Sec-Fetch-Site: same-origin\n/g, "Sec-Fetch-Site: same-origin`,\n");
// Wait, is there a newline after same-origin? Yes, line 105 goes to line 106.
file = file.replace(/Sec-Fetch-Site: same-origin\s+response/g, "Sec-Fetch-Site: same-origin`,\n          response");

fs.writeFileSync('src/panels/CorePanels.tsx', file);
