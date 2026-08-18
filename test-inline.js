const val = "re";
const TECH_SUGGESTIONS = ['react', 'nodejs'];
const suggestion = TECH_SUGGESTIONS.find(t => t.startsWith(String(val).toLowerCase())) || '';
console.log(suggestion, suggestion.slice(val.length));
