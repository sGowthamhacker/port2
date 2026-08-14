const fs = require('fs');
const path = 'src/supabase.ts';
let content = fs.readFileSync(path, 'utf8');

const targetUrl = "'https://hawbcxnovpycbvvvhqmc.supabase.co'";
const targetKey = "'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhhd2JjeG5vdnB5Y2J2dnZocW1jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY2MTUyNDMsImV4cCI6MjEwMjE5MTI0M30.QEaWOAFyTZBpzMpr1cK67Gmn8t4Q98VivXKbTfZjpB4'";

content = content.replace(targetUrl, "import.meta.env.VITE_SUPABASE_URL || ''");
content = content.replace(targetKey, "import.meta.env.VITE_SUPABASE_ANON_KEY || ''");

fs.writeFileSync(path, content, 'utf8');
console.log("Supabase hardcoded secrets removed");
