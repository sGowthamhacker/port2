const { JSDOM } = require('jsdom');
const dom = new JSDOM('', { url: 'http://localhost/' });
const window = dom.window;

// simulate mount
if (!window.location.hash) {
  window.history.replaceState(null, '', '#dashboard');
}

console.log("After mount:", window.location.href, window.history.length);

window.location.hash = 'proxy';
console.log("After proxy:", window.location.href, window.history.length);

window.history.back();
console.log("After back:", window.location.href, window.history.length);
